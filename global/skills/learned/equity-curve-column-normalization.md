# Equity Curve Column Normalization — Consumer-Side Pattern

**Extracted:** 2026-04-09
**Context:** Multi-engine systems where different backends produce equity curve data with different column names

## Problem
When multiple backtester engines produce equity curve data consumed by a shared API endpoint, each engine may use different column names for the same concept:
- Regime backtester: `{"date": ..., "value": ...}`
- Insurance backtester: `{"date": ..., "equity": ...}`
- Pipeline: `{"date": ..., "portfolio_value": ...}`

A consumer that hardcodes `df["equity"]` silently fails (blank charts, "data too short" errors) when fed data from a different producer.

## Solution
Normalize at the consumer, not the producer. Create a single normalization function:

```python
def _normalize_equity_column(df: pd.DataFrame) -> pd.DataFrame:
    if "equity" not in df.columns:
        if "value" in df.columns:
            df = df.rename(columns={"value": "equity"})
        elif "portfolio_value" in df.columns:
            df = df.rename(columns={"portfolio_value": "equity"})
        else:
            logger.warning("No recognized equity column: %s", list(df.columns))
    return df
```

Why consumer-side: changing producer output would ripple to all other consumers of that producer. The consumer is the single point of integration.

## When to Use
- API endpoints that consume data from multiple backtester engines
- Any shared data pipeline where column naming conventions differ across producers
- "Blank chart" or "no data" bugs where the data exists but has unexpected column names
