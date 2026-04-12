# yfinance >=0.2.40 Returns MultiIndex Columns

**Extracted:** 2026-04-08
**Context:** Any code using yfinance `yf.download()` or `yf.Ticker().history()`

## Problem
yfinance versions >=0.2.40 return DataFrames with MultiIndex columns like `('Close', 'SPY')` instead of flat `'Close'`. Code that does `df["Close"]` gets a DataFrame back (not a Series), causing downstream errors like "the first argument must be callable" when the DataFrame is passed where a Series is expected.

## Solution
Always squeeze after column access:
```python
raw = yf.download("TLT", start=start, end=end, auto_adjust=True, progress=False)
close_raw = raw["Close"]
# Squeeze DataFrame to Series if MultiIndex
close_series = close_raw.squeeze() if isinstance(close_raw, pd.DataFrame) else close_raw
```

For multi-ticker downloads, use the MultiIndex properly:
```python
raw = yf.download(tickers, ...)
if isinstance(raw.columns, pd.MultiIndex):
    closes = raw["Close"]  # DataFrame with ticker columns
    spy_close = closes["SPY"]  # Series
```

## When to Use
- Any `yf.download()` call where you expect a Series back
- Upgrading yfinance versions
- "first argument must be callable" errors from pandas operations on yfinance data
- Code that does `df["Close"].pct_change()` and gets unexpected results
