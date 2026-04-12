# Pandas NaN Comparison Pitfall

**Extracted:** 2026-04-10
**Context:** Building gate/threshold signals where comparison operand may be NaN during warmup

## Problem
When comparing a Series against another Series that contains NaN, the comparison produces `False` (not `NaN`). This breaks warmup-default-to-bullish logic:

```python
close = pd.Series([100, 101, 102])
threshold = pd.Series([np.nan, np.nan, 95])  # NaN during warmup

signal = (close > threshold).astype(float)
# Result: [0.0, 0.0, 1.0]  ← First two are FALSE, not NaN!
# Expected: [1.0, 1.0, 1.0]  ← Warmup should default bullish
```

The `signal[signal.isna()] = 1.0` pattern does nothing because there ARE no NaN values — the comparison already resolved to False.

## Solution
Explicitly check the threshold for NaN BEFORE the comparison:

```python
raw = close > threshold
signal = raw.astype(float)
warmup = threshold.isna()  # Check the operand, not the result
signal[warmup] = 1.0       # Override warmup bars to bullish
```

## Anti-Pattern
```python
# BAD: This does nothing — comparison with NaN yields False, not NaN
signal = (close > threshold).astype(float)
signal[signal.isna()] = 1.0  # No NaN to replace!
```

## When to Use
- Any signal that compares price against a rolling/computed threshold
- Donchian channels, percentile thresholds, moving averages
- Any gate signal with a warmup period where the threshold isn't computed yet
