# SciPy DSP Filter NaN Safety

**Extracted:** 2026-04-10
**Context:** Applying scipy.signal IIR/FIR filters to financial time series with NaN warmup periods

## Problem
SciPy filters (`sosfiltfilt`, `convolve`) produce garbage output or crash when input contains NaN values. Financial time series commonly have NaN during warmup periods (first N bars of rolling calculations). Passing NaN-contaminated series to `butter`/`cheby1`/`bessel`/`firwin` filters corrupts the entire output.

## Solution
Three-step NaN-safe filtering pipeline:

```python
def _prepare_series(series: pd.Series) -> tuple[np.ndarray, np.ndarray]:
    """Forward-fill NaN for filtering, return (filled_values, nan_mask)."""
    values = series.values.astype(np.float64)
    nan_mask = np.isnan(values)
    filled = values.copy()
    for i in range(1, len(filled)):
        if np.isnan(filled[i]):
            filled[i] = filled[i - 1]
    # Backfill from first valid if leading NaN
    if np.isnan(filled[0]):
        first_valid = np.argmax(~nan_mask)
        if first_valid > 0:
            filled[:first_valid] = filled[first_valid]
    return filled, nan_mask

def _restore_nan(output: np.ndarray, nan_mask: np.ndarray) -> np.ndarray:
    """Restore NaN at original positions."""
    result = output.copy()
    result[nan_mask] = np.nan
    return result

# Usage:
filled, nan_mask = _prepare_series(series)
sos = butter(3, 0.05, 'low', output='sos')
filtered = sosfiltfilt(sos, filled)
result = _restore_nan(filtered, nan_mask)
```

Key: forward-fill → filter → restore NaN. Never use `fillna(0)` as it creates artificial step changes that the filter amplifies.

## When to Use
- Any time scipy.signal filters are applied to financial time series
- Especially with `sosfiltfilt` (IIR) or `np.convolve` (FIR)
- When input series has NaN from rolling window warmup
