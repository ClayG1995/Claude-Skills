# Backtest Stop-Loss Slippage Simulation

**Extracted:** 2026-04-11
**Context:** Options backtesting with premium-based stops

## Problem
When backtesting stop-loss exits using daily/periodic price checks, the market price at check time can be far below the stop level (gap-through). Using the actual market price as the exit produces unrealistic losses (15-20%+) that wouldn't happen with real-time stop monitoring.

## Solution
When a stop is breached, exit at the **stop price minus a slippage percentage**, not at the market price. This simulates real-time stop execution where the order fills near the stop level.

```python
# BAD: exits at wherever the market ended up
if current_price <= stop_price:
    exit_price = current_price  # Could be 20% below stop!

# GOOD: simulates real-time fill at stop level + slippage
SLIPPAGE_PCT = 0.02  # 2% slippage
if current_price <= stop_price:
    exit_price = max(stop_price * (1.0 - SLIPPAGE_PCT), 0.01)
```

## When to Use
- Backtesting any stop-loss mechanism with periodic (not tick-by-tick) price checks
- Options premium stops, trailing stops, gamma-adjusted stops
- Any instrument with high intraday volatility where gap-through is common
