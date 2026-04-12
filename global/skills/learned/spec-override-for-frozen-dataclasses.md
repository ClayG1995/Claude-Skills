# spec_override Pattern for Tunable Frozen Dataclasses

**Extracted:** 2026-04-11
**Context:** Making frozen signal/config specs editable for backtesting without mutating the source

## Problem
Frozen dataclass specs (e.g., v8 TickerSpec with signal parameters) are immutable by design — they define the production configuration. But backtesting and optimization need to vary these parameters. You can't mutate frozen dataclasses, and creating parallel mutable copies leads to divergence.

## Solution
Add `spec_override: TickerSpec | None = None` parameter through the entire call chain:

```python
# 1. Compute function accepts optional override
def compute_signal(ticker, ohlcv_df, spec_override=None):
    spec = spec_override if spec_override is not None else get_ticker_spec(ticker)
    # ... use spec normally

# 2. Adapter forwards it
def compute_regime_series(ohlcv_df, ticker, spec_override=None):
    raw = compute_signal(ticker, ohlcv_df, spec_override=spec_override)

# 3. Config holds the raw dict overrides
@dataclass(frozen=True)
class BacktestConfig:
    signal_overrides: dict | None = None  # {components: [...], gate: {...}}

# 4. Helper builds a custom spec from frozen base + user edits
def _build_custom_spec(ticker, overrides):
    if not overrides:
        return None
    base = get_ticker_spec(ticker)
    # Deep-merge component params from overrides onto base
    pair = list(base.pair)
    for i, comp_override in enumerate(overrides.get("components", [])):
        if i < len(pair):
            merged = dict(pair[i].params)
            merged.update(comp_override.get("params", {}))
            pair[i] = SignalComponent(func=comp_override.get("func", pair[i].func), params=merged)
    return TickerSpec(ticker=ticker, pair=tuple(pair), ...)
```

Frontend: deep-clone the spec for editing, send as `signal_overrides` in the API request.

## When to Use
- Any frozen dataclass config that needs to be tunable for backtesting/optimization
- Signal parameter exploration (varying periods, thresholds, multipliers)
- A/B testing different configurations without modifying production specs
- **Key principle**: the frozen spec is the default; overrides are ephemeral and per-request
