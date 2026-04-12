# Quant / Domain Correctness Checklist

Used by the `quant` auditor in `/audit` sessions.
**Update this file after every session with new patterns found.**

## DTE Calculations
- [ ] Any DTE calculation NOT using `calculate_dte()` from `dte_utils.py` — CRITICAL
- [ ] Timezone-naive datetimes in DTE calculations (must use UTC)
- [ ] String dates passed to DTE functions instead of datetime objects
- [ ] Off-by-one in calendar vs trading day conversions

## Safe Math
- [ ] Bare `/` division in strategy core (use `safe_divide()`)
- [ ] Bare `*` multiplication without overflow guard (use `safe_multiply()`)
- [ ] `safe_percent()` not used for percentage calculations
- [ ] Operations on `None` or `NaN` values without guards

## Option Pricing
- [ ] Black-Scholes inputs out of valid range (negative vol, negative time)
- [ ] IV used where realized vol should be (or vice versa)
- [ ] Greeks computed but sign conventions inconsistent (delta for puts is negative)
- [ ] Dividend yield hardcoded instead of using configured value (~1.3% for SPY)

## Financial Parameters
- [ ] Strike OTM percentage outside config bounds (0.1% – 20%)
- [ ] DTE targets violating constraints: `min_dte >= 10`, `buy_dte > sell_dte`
- [ ] Portfolio allocation outside bounds (0.1% – 5%)
- [ ] Risk-free rate hardcoded instead of fetched from T-bill data

## VRP / Signal Correctness
- [ ] VRP signal direction confused (contrarian vs traditional mode)
- [ ] VRP computed as realized - IV instead of IV - realized
- [ ] Regime classification thresholds not matching documented bounds

## Backtester
- [ ] Backtest date range includes non-trading days without filtering
- [ ] `fetch_bars=True` used in iterative optimization (should be False)
- [ ] Results not reproducible (missing config metadata in `BacktestResult`)
- [ ] Performance metrics computed on non-annualized basis when annualized expected

## Bayesian Optimizer
- [ ] Fewer than 1000 iterations for final parameter selection
- [ ] Dynamic bounds narrowing disabled when it should be active
- [ ] BLAS thread environment variables not set before numpy import
- [ ] Parallel workers > CPU core count

---
*Last updated: 2026-04-08 — initial checklist*
