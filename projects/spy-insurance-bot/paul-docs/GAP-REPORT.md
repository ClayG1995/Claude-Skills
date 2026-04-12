# Gap Report: Promised vs Implemented

Generated: 2026-04-11
Source: Documentation audit + code inspection across ROADMAP, STATE, PROJECT, CLAUDE.md

## Classification

- **BREAKING**: Code fails or produces wrong results now
- **UNWIRED**: Backend module exists but not connected to live execution
- **UNTESTED**: Feature claimed as shipped but no automated verification
- **DEAD CODE**: Unused files/paths that create confusion

---

## BREAKING

### GAP-01: HOLD_ONLY_TICKERS empty — allocation engine broken
**Severity:** CRITICAL
**Files:** `src/ctm/ticker_config.py:17`, `src/allocation/engine.py`, `tests/allocation/test_engine.py`
**Evidence:** 5 tests fail with `AssertionError: BLOX should be hold_only`

`HOLD_ONLY_TICKERS = frozenset()` was emptied when v8/v9 removed BLOX/BTCI/JEPQ from CTM_TICKERS. But these tickers ARE hold-only — they're covered-call ETFs that should always buy puts at base allocation.

**Fix:** Restore `HOLD_ONLY_TICKERS = frozenset({"BLOX", "BTCI", "JEPQ"})` in ticker_config.py. These are hold-only even though they're not in the signal-tracked CTM_TICKERS list. Also define defensive tickers: IAU, PSLV, TLT, SHV are the assets that exit-allowed tickers redirect to during bearish periods.

**Impact:** Without this, every ticker is classified as `exit_allowed` — hold-only covered-call ETFs get 0% puts during bullish periods instead of their base allocation.

### GAP-02: v7_adapter.py returns regime_source "v8" not "v9"
**Severity:** MEDIUM
**Files:** `src/regime/v7_adapter.py:87,98,110`
**Evidence:** `get_current_regime()` returns `"regime_source": "v8"` in all code paths

The adapter module is named `v7_adapter.py`, has docstrings saying "V8 regime adapter", and returns `regime_source: "v8"` — but the actual specs in `ticker_specs.py` are v9. The naming is three versions behind reality.

**Fix:** Rename return value to `"v9"`. Consider renaming the file to `regime_adapter.py` (keep backward-compat aliases). Update docstrings to say v9.

### GAP-03: TICKER_LIST in settings/store.py includes removed tickers
**Severity:** LOW
**Files:** `src/settings/store.py:30-38`
**Evidence:** `TICKER_LIST` has 22 entries including BLOX, BTCI, JEPQ, IAU, PSLV

The settings ticker list still includes tickers removed from CTM_TICKERS in v8/v9. The frontend dropdown shows all 22. BLOX/BTCI/JEPQ should remain (they're hold-only with insurance). IAU/PSLV/TLT/SHV are defensive assets (no signal tracking, no insurance).

**Fix:** Keep BLOX/BTCI/JEPQ in TICKER_LIST (they need insurance settings). Remove IAU/PSLV from TICKER_LIST (defensive assets, no user-configurable insurance). Or add a `DEFENSIVE_TICKERS` constant and filter them from the UI dropdown.

---

## UNWIRED (module exists, not connected to live execution)

### GAP-04: Live scheduler doesn't use allocation engine
**Severity:** HIGH
**Files:** `src/api/scheduler.py` (no import of `src.allocation`)
**Promised in:** ROADMAP Phase 10 scope 10e

The allocation engine (`src/allocation/engine.py`) with `compute_ticker_allocation()` is only wired into `src/regime/backtester.py`. The live scheduler (`scheduler.py`) uses hardcoded `put_allocation_pct` from config for position sizing. The 10x bearish multiplier, hold-only logic, and 97% investable capital rule do NOT apply to live trading.

**Fix:** In scheduler.py's live CTM basket loop, import and call `compute_ticker_allocation(ticker, regime, base_allocation)` for each ticker before sizing puts. Apply `INVESTABLE_FRACTION` (0.97) to account value.

### GAP-05: No rebalancing loop on trade events
**Severity:** HIGH
**Files:** `src/api/scheduler.py` (no rebalance callback)
**Promised in:** ROADMAP Phase 10 scope 10e ("On any trade event: rebalance available funds across tickers")

The daily CTM loop runs once per night. When a position exits or enters, there is no callback that triggers reallocation of freed capital across other tickers. Each ticker is sized independently with no awareness of portfolio-wide capital changes.

**Fix:** Add a post-trade rebalance step in the scheduler: after any put close/open, recalculate per-ticker capital using `compute_per_ticker_capital()` and adjust pending orders.

### GAP-06: Multi-ticker insurance validation incomplete
**Severity:** MEDIUM
**Files:** `src/spy_put_insurance/insurance_strategy.py`, `src/spy_put_insurance/chain_fetcher.py`
**Promised in:** ROADMAP Phase 10 scope 10b ("Validate put buying works for all 19 CTM tickers with options chains")

ChainFetcher SPY hardcodes were removed (uses `self._ticker` everywhere). But no integration test covers a non-SPY put purchase end-to-end. InsuranceStrategy is still documented as "SPY Put Protection" with no ticker parameter. Thinly-traded tickers (KTOS, BLOX) may fail to find options chains.

**Fix:** Add integration tests for at least 3 representative tickers (e.g., NVDA, KTOS, JEPQ) verifying chain fetch + put selection works. Update InsuranceStrategy docstring.

---

## UNTESTED (feature claimed shipped, no automated test)

### GAP-07: Multi-tenant isolation has zero test coverage
**Severity:** HIGH
**Files:** `tests/` (no isolation test exists)
**Promised in:** ROADMAP Phase 6 ("Verified: two users see only their own positions, no data leakage")

The code pattern exists (per-user UserTradingState, JWT-scoped /live/status). But no test creates two users and asserts User A cannot see User B's data. The ROADMAP claim "Verified" is not backed by automation.

**Fix:** Add `tests/test_tenant_isolation.py` with scenarios: two users with different positions, verify each /live/status returns only their own data. Test admin can see all.

### GAP-08: 271 test failures (up from 34 at Phase 2)
**Severity:** HIGH
**Files:** `tests/` (2994 collected, 271 fail, 2713 pass)
**Promised in:** STATE.md Deferred Issues ("34 pre-existing test failures — revisit before Phase 4")

Test debt grew 8x from Phase 2 to now. Many failures are likely from v7→v8→v9 spec changes, ticker config changes (21→17), and import path changes. The failing tests may include stale v5/v7 assertions, missing fixtures, or genuine regressions.

**Fix:** Triage the 271 failures: categorize as (a) stale v5/v7 assertions to delete, (b) import/config changes to fix, (c) genuine regressions to investigate. Target: get to <10 failures.

### GAP-09: Polygon API validation for 17 tickers never done
**Severity:** LOW
**Files:** None (no validation script exists)
**Promised in:** STATE.md Deferred Issues ("Real data validation (Polygon API) for 17 tickers — Post-v1.0")

All backtest validation used yfinance data. Polygon API is the production data source but has never been validated for all 17 signal-tracked tickers (options chain availability, data quality, OHLCV completeness).

**Fix:** Create `scripts/validate_polygon_tickers.py` that fetches OHLCV + options chain for each of the 17 CTM tickers and reports gaps. Run manually before production deployment.

---

## DEAD CODE (creates confusion, should be cleaned up)

### GAP-10: TacticalPage.tsx is dead (not routed)
**Severity:** LOW
**Files:** `frontend/src/pages/TacticalPage.tsx`
**Evidence:** Not imported in App.tsx, no route to `/tactical`

The page was removed from navigation during GUI reorganization but the file still exists. Contains stale H8 signal display code. The RegimeBacktestPanel inside it was duplicated effort (Backtest page already has regime backtest).

**Fix:** Delete `TacticalPage.tsx`. Move any unique components (if any) to shared location first.

### GAP-11: TacticalEngine still called by /tactical/backtest and /tactical/crisis-audit
**Severity:** MEDIUM
**Files:** `src/api/routes/tactical.py:141-175` (imports TacticalEngine)
**Evidence:** `/tactical/backtest` and `/tactical/crisis-audit` use old H8 signals

These endpoints return results from the H8 formula (kurtosis + amihud + skew vote-of-3), completely inconsistent with the v9 live regime. Any user running a tactical backtest gets H8 results while the live system uses v9.

**Fix:** Rewrite `/tactical/backtest` to use `compute_signal("SPY", ...)` instead of TacticalEngine. Or deprecate/remove these endpoints entirely if no frontend consumes them.

### GAP-12: Empty frozenset constants in ticker_config.py
**Severity:** LOW
**Files:** `src/ctm/ticker_config.py:15-17,20,23`
**Evidence:** `NO_TRACKER_TICKERS = frozenset()`, `MUST_HOLD_TICKERS = frozenset()`, `PROXY_MAP = {}`, `LOW_VOLUME_TICKERS = frozenset()`, `ROC_TICKERS = frozenset()`

Five constants that were meaningful in v5-v7 are now empty. Code that branches on them (orchestrator, gt_controls) silently takes the else path every time. The branching logic is dead but maintained.

**Fix:** After GAP-01 restores HOLD_ONLY_TICKERS: audit each constant. Remove `LOW_VOLUME_TICKERS` and `PROXY_MAP` (confirmed deprecated). `MUST_HOLD_TICKERS` should equal `HOLD_ONLY_TICKERS`. `NO_TRACKER_TICKERS` can be removed (all 17 + hold-only are tracked). `ROC_TICKERS` should either be repopulated or the ROC tracking path in gt_controls should be removed.

### GAP-13: spy_regime.py docstring references v8
**Severity:** LOW
**Files:** `src/ctm/spy_regime.py:3`
**Evidence:** Docstring says "Reference: ctm_basket_spec_v8.md" but uses v9 specs via compute_signal

Functionally correct (compute_signal uses v9 ticker_specs). Only the docstring is stale.

**Fix:** Update docstring to reference v9.

---

## Excluded from this report

- **Billing auto-sync** (GAP excluded per user request — manual-only is intentional)
- **INFO-level findings** (health endpoints public, JWT no blocklist, etc.)

---

## Recommended Priority Order

1. **GAP-01** (BREAKING) — Restore HOLD_ONLY_TICKERS, define DEFENSIVE_TICKERS
2. **GAP-08** (271 test failures) — Triage and fix test suite
3. **GAP-04 + GAP-05** (allocation engine + rebalancing not wired to live) — Core execution gap
4. **GAP-07** (tenant isolation untested) — Security claim without proof
5. **GAP-11** (TacticalEngine inconsistency) — Remove or rewrite stale endpoints
6. **GAP-02, GAP-10, GAP-12, GAP-13** (naming, dead code, docstrings) — Cleanup pass
7. **GAP-06, GAP-09** (validation) — Pre-production verification
