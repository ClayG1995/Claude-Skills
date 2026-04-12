---
name: CTM basket spec is v5 — Phase 3 signal engine 80% built
description: Phase 3 uses ctm_basket_spec_v5.md. Signal library, composer, backtester, validator, and live integration all built (plans 01-04). Plan 05 (integration tests) remaining.
type: project
originSessionId: d39cea4d-a2c7-449e-9b47-0cabfb2fb178
---
CTM basket spec for Phase 3 is v5: `.planning/ctm_basket_spec_v5.md`

**Why:** User corrected that v5 is the current spec. v4 is outdated. v5 adds SPY regime layer (KST+Skew, OOS Calmar 11.41) and updated research rounds (11 total, 250K+ backtests).

**How to apply:** All CTM signal work references v5. The signal engine is built in `src/ctm/signals/` with:
- `kalman.py` — 1D Kalman filter
- `kalman_supertrend.py` — KST (primary signal for 14/16 tickers)
- `raw_supertrend.py` — Non-Kalman variant (CCJ, ASML, AMZN, CEG)
- `academic.py` — 12 academic indicators
- `ticker_specs.py` — All 17 recipes as frozen data
- `composer.py` — `compute_signal(ticker, ohlcv_df)` entry point
- `backtester.py` — Signal backtester with look-ahead avoidance
- `validator.py` — Walk-forward, rolling WF, shuffle, spec compliance
- `src/ctm/spy_regime.py` — SPY KST+Skew for retirement accounts
- `src/ctm/ticker_regime.py` — Rewired to use v5 composer

283 CTM tests passing. Plan 03-05 (integration tests) is the final plan.
