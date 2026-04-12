# OctoBot Producer-Side Indicator Computation

**Extracted:** 2026-02-10
**Context:** OctoBot trading mode needing raw indicator values beyond what eval_notes provide

## Problem

OctoBot's matrix stores only `eval_note` values (normalized -1.0 to +1.0 floats) from evaluators. When the trading mode producer needs **raw indicator values** (e.g., actual ATR dollar amount, raw CCI values, exact stop prices), they are NOT available through the matrix.

**First discovered (Phase 4):** ATREvaluator sets eval_note=0.0 always. Producer tried to access evaluator's `last_atr_result` via matrix — impossible, matrix only stores eval_notes.

**Extended (Phase 5):** Stop state machine transitions need raw CCI(68) and CCI(332) values with specific thresholds (e.g., `cci_btc > 13.42`). Normalized eval_notes (-1/+1) lose this precision.

## Solution

Compute indicators **directly from candle data** in the producer. The exchange manager provides raw OHLCV data that's already available to the producer.

```python
async def _compute_atr_from_candles(self, symbol: str, time_frame):
    """Compute ATR directly from exchange candle data."""
    try:
        import pandas as pd
        symbol_data = self.exchange_manager.exchange.get_exchange_symbol_data(symbol)
        tf_value = time_frame.value if hasattr(time_frame, "value") else time_frame

        high_data = trading_api.get_symbol_high_candles(symbol_data, tf_value)
        low_data = trading_api.get_symbol_low_candles(symbol_data, tf_value)
        close_data = trading_api.get_symbol_close_candles(symbol_data, tf_value)

        if all(d is not None for d in [high_data, low_data, close_data]) and len(close_data) > REQUIRED_LENGTH:
            config = ATRConfig(length=99, method="rma")
            results = compute_atr(pd.Series(high_data), pd.Series(low_data), pd.Series(close_data), config)
            if results:
                self._last_atr_value = results[-1].atr
    except Exception as e:
        self.logger.debug(f"Could not compute ATR from candles: {e}")


async def _compute_cci_from_candles(self, symbol: str, time_frame):
    """Compute raw CCI values for state machine transitions."""
    try:
        import pandas as pd
        symbol_data = self.exchange_manager.exchange.get_exchange_symbol_data(symbol)
        tf_value = time_frame.value if hasattr(time_frame, "value") else time_frame
        close_data = trading_api.get_symbol_close_candles(symbol_data, tf_value)

        if close_data is not None and len(close_data) > 332:
            close_series = pd.Series(close_data)
            cci68 = compute_cci(close_series, 68)
            if cci68:
                self._last_cci_trend = cci68[-1]
            cci332 = compute_cci(close_series, 332)
            if cci332:
                self._last_cci_btc = cci332[-1]
    except Exception as e:
        self.logger.debug(f"Could not compute CCI from candles: {e}")
```

## Key Architecture Rules

1. **Evaluators** own the eval_note scale (-1 to +1) — matrix stores ONLY this
2. **Producer** computes raw values from candles when precision matters
3. **NEVER try to access evaluator instance attributes through matrix** — `evaluators_api.get_value()` returns only eval_note
4. **Import compute functions from src/strategy/indicators/** — reuse existing pure functions
5. **Wrap in try/except** — candle data may be unavailable during startup
6. **Call in set_final_eval** — execute once per bar evaluation cycle

## When to Use

- Trading mode needs dollar-denominated values (ATR, stop prices, deviation levels)
- State machine transitions need raw thresholds (CCI > 13.42, ATR change > 1.54%)
- Backtesting needs exact values for signal comparison
- Any time eval_note's -1/+1 normalization loses information the producer needs

## Anti-Patterns to Avoid

```python
# BAD: Trying to access evaluator instance through matrix
evaluator = get_evaluator_instance_from_matrix(matrix_id, "ATREvaluator")
atr = evaluator.last_atr_result  # IMPOSSIBLE — matrix stores notes, not instances

# BAD: Trying to decode raw values from eval_notes
raw_cci = eval_note * some_scale_factor  # LOSSY — direction info only

# BAD: Side-channel through evaluator attributes
# Even if you could get the instance, it's architecturally wrong
```

## OctoBot Data Access API

```python
# Available in any producer (via self.exchange_manager):
symbol_data = self.exchange_manager.exchange.get_exchange_symbol_data(symbol)
trading_api.get_symbol_close_candles(symbol_data, time_frame)
trading_api.get_symbol_high_candles(symbol_data, time_frame)
trading_api.get_symbol_low_candles(symbol_data, time_frame)
trading_api.get_symbol_open_candles(symbol_data, time_frame)
trading_api.get_symbol_volume_candles(symbol_data, time_frame)
# Returns numpy arrays or None
```
