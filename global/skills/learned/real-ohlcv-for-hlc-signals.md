# Real OHLCV Required for HLC-Dependent Signals

**Extracted:** 2026-04-11
**Context:** Signal/regime computation where indicators use high, low, or open prices

## Problem
When computing regime signals (KST, HullMA, VarRatio, ATR-based indicators), approximating OHLCV with `high=low=open=close` produces degenerate results. VarRatio returns 0 (all NON_BULLISH), KST bands collapse, and the entire signal chain fails silently.

## Solution
Always fetch real OHLCV data with distinct open/high/low/close columns. Use `yfinance` or a cached data loader that preserves real HLC:

```python
# WRONG — fake OHLCV breaks HLC-dependent signals
ohlcv_df = pd.DataFrame({
    "close": close, "high": close, "low": close, "open": close, "volume": volume,
})

# RIGHT — fetch real OHLCV
from src.ctm.data_loader import load_ticker_ohlcv
ohlcv_df = load_ticker_ohlcv("SPY")  # has real open/high/low/close/volume
```

## When to Use
- Any time you're building OHLCV DataFrames for signal computation
- When wiring a new endpoint to the signal engine (e.g. tactical signal endpoint)
- When backtesting with signals that use ATR, Supertrend, VarRatio, or any HLC indicator
- **Red flag**: if a signal returns all-0 or all-1 for the entire period, check if OHLCV is fake
