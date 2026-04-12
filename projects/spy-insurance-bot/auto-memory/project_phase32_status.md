---
name: Phase 32 status and remaining issues
description: Phase 32 (CTM per-ticker settings) executed with 30+ hotfixes during verification — key remaining issues tracked here
type: project
---

Phase 32 (unified backtester/optimizer + per-ticker settings) was executed 2026-04-08. Initial 5-plan execution completed, then 30+ hotfixes during user verification.

**Completed:**
- Unified backtester with Insurance/DCA/Regime mode checkboxes
- Per-ticker settings (SettingsStore, batch endpoint, auto-load, Apply to Live Bot)
- Regime signal params exposed (kurtosis/amihud/skew controls)
- Contract sizing capped at coverage ratio (spy_shares/100)
- Cache deletion removed (never unlink cached chains)
- Pydantic v2 + future annotations incompatibility fixed
- yfinance MultiIndex columns handled
- Regime equity curve runs from 2008 with insurance overlay only during backtest window
- On-chart regime histogram indicator (LWC HistogramSeries)
- DCA lump-sum benchmark curve added
- All 3 modes run in parallel when all checked

**Known remaining issues (for next session):**
- Regime chart may not show full 2008+ curve on frontend (needs verification after restart)
- DualCache (data_feeds/dual_cache.py) not wired into ChainFetcher — cache integrity at risk
- Frontend TS types have `[key: string]: unknown` index signatures masking missing fields
- Per-ticker backtesting for non-SPY tickers needs chain cache population (slow first run)

**Why:** Phase 32 scope was per-ticker settings + unified UI. Many bugs surfaced during live testing that weren't caught by agent verification checks.

**How to apply:** When resuming Phase 32 work or starting Phase 33, check these remaining issues first. Wire DualCache into ChainFetcher as priority.
