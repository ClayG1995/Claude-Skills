# Roadmap: SPY Trading Platform

## Overview

From a working single-user SPY put insurance bot to a multi-tenant trading platform with per-ticker CTM signal engine, user authentication, profit-share billing, and production-hardened security. Three milestones: stabilize the foundation, build multi-tenancy, and ship revenue + security.

## Current Milestone

**v3.1 AEGIS Remediation** (v3.1.0)
Status: In Progress
Phases: 0 of 7 complete
Driver: `.aegis/report/AEGIS-REPORT.md` (2026-04-11 audit)

## Milestones

| Version | Name | Phases | Status | Completed |
|---------|------|--------|--------|-----------|
| v1.0 | Foundation & Signal Engine | 1-3 | Complete | 2026-04-09 |
| v2.0 | Multi-Tenant Platform | 4-6 | Complete | 2026-04-10 |
| v3.0 | Revenue & Production | 7-10 | Complete | 2026-04-11 |
| v3.1 | AEGIS Remediation + Contract Testing Foundation | 11-17 (with 12.5) | In Progress | — |

## Phases

| Phase | Name | Plans | Status | Completed |
|-------|------|-------|--------|-----------|
| 1 | AEGIS Audit Remediation | 12 | Complete | 2026-04-09 |
| 2 | GSD Gap Fill | 3 | Complete | 2026-04-09 |
| 3 | CTM Per-Ticker Signal Engine | 5 | Complete | 2026-04-09 |
| 3.1 | CTM Signal Engine v7 Upgrade | 3 | Complete | 2026-04-10 |
| 3.2 | v7 Display Alignment | 1 | Complete | 2026-04-10 |
| 3.3 | CTM Signal Engine v9 Upgrade | 2 | Complete | 2026-04-11 |
| 3.4 | CTM Signal Engine v12 Upgrade | 5 | Complete | 2026-04-12 |
| 4 | User Database + Auth | 1 | Complete | 2026-04-10 |
| 5 | Onboarding Flow | 4 | Complete | 2026-04-10 |
| 6 | Multi-Tenant Isolation | 3 | Complete | 2026-04-10 |
| 7 | P&L Tracking + Profit-Share Billing | 3 | Complete | 2026-04-11 |
| 8 | Production GUI Hardening | 1 | Complete | 2026-04-11 |
| 9 | Security Audit | 2 | Complete | 2026-04-11 |
| 10 | Execution Engine & Allocation Correctness | 4 | Complete | 2026-04-10 |
| 11 | Cascade Resilience (P-002) | 4 planned | Planning | — |
| 12 | CI/Coverage Enforcement (P-001) | TBD | Pending | — |
| 12.5 | Contract Testing Foundation | 3 | Complete | 2026-04-11 |
| 13 | Security Hardening | TBD | Pending | — |
| 14 | Operator Continuity | TBD | Pending | — |
| 15 | Hygiene Batch | TBD | Pending | — |
| 16 | Investigation & Coverage Gaps | TBD | Pending | — |
| 17 | Long-Running Debt | TBD | Pending | — |

## Phase Details

### Phase 1: AEGIS Audit Remediation

**Goal:** Fix 2 CRITICALs and ~25 HIGHs so the foundation is stable and safe for live trading
**Depends on:** Nothing (first phase)
**Research:** Unlikely (fixes against known audit findings)

**Scope:**
- Fix P0 CRITICALs: NameError crash, CI branch configuration
- Fix HIGHs: safety state persistence, reconciliation halt, CI coverage expansion, OAuth CSRF, env policy
- Fix MEDIUM/LOW findings as time permits
- CI runs on master, kill switch survives restart, reconciliation mismatch halts trading

**Plans:**
- [ ] 01-01: TBD during /paul:plan

### Phase 2: GSD Gap Fill

**Goal:** Catalog and resolve technical debt from 32 phases of rapid AI-driven development
**Depends on:** Phase 1 (stable foundation needed first)
**Research:** Unlikely (audit of existing artifacts)

**Scope:**
- Audit phases 1-32 artifacts for missed/broken/misimplemented work
- Catalog what was superseded vs what needs fixing
- Each gap fix gets a regression test
- Gap report documents all findings and resolutions

**Plans:**
- [ ] 02-01: TBD during /paul:plan

### Phase 3: CTM Per-Ticker Signal Engine

**Goal:** 21-ticker basket with independent per-ticker regime detection using validated academic signals
**Depends on:** Phase 2 (gap fill ensures clean baseline)
**Research:** Likely (Kalman filter implementation, per-ticker signal validation, walk-forward methodology)
**Research topics:** Kalman Supertrend implementation, McGinley Dynamic, FRAMA, Amihud liquidity, Yang-Zhang volatility, Shannon Entropy, Cornish-Fisher VaR, Variance Ratio, Roll Spread, Skew — per ctm_basket_spec_v4.md

**Scope:**
- 16 exit-permitted tickers with per-ticker Kalman-filtered signal composites
- Daily cron execution with Slack alerts on signal changes
- Each ticker's backtest matches spec OOS Calmar within 10%
- Switching frequency within 0.5/yr of spec
- Walk-forward + shuffle validation passes

**Plans:**
- [ ] 03-01: TBD during /paul:plan

### Phase 3.1: CTM Signal Engine v7 Upgrade

**Goal:** Upgrade signal engine from v5 to v7 spec — DSP-filtered KST (5 filter types), asymmetric state machines, AND/OR logic trees, defensive asset switching, new academic indicators (CUSUM, Donchian, Momentum, Hull MA), and 2 new BTC tickers
**Depends on:** Phase 3 (v5 signal engine must exist as foundation)
**Research:** Unlikely (v7 spec is fully defined with exact parameters)
**Spec:** .planning/ctm_basket_spec_v7.md

**Scope:**
- Replace v5 signal components with v7 DSP-filtered variants (Butterworth, Chebyshev, Bessel, Hamming, Kalman)
- Add state machine component with asymmetric exit/entry multipliers
- Add new academic indicators: CUSUM, Donchian channel, Momentum, Hull MA
- Replace vote threshold with AND/OR logic tree combiner
- Add defensive asset switching layer (PSLV/composite/VIX regime/SHV per ticker)
- Update all 17 ticker specs to v7 recipes + add BTC daily and BTC 8hr (19 total)
- Update SPY regime to v7 (Hull MA + Bessel KST + VarRatio)
- Update backtester to support defense switching returns
- All existing 407 CTM tests updated or replaced

**Plans:**
- [ ] 3.1-01: TBD during /paul:plan

### Phase 3.2: v7 Display Alignment

**Goal:** Align the entire display layer (backend API, frontend UI) with v7 signal engine specs — replace v5 kurtosis/amihud/skew columns with v7 per-ticker signal component descriptions, AND/OR tree logic, and defense asset info
**Depends on:** Phase 3.1 (v7 signal engine must exist)
**Research:** Unlikely (v7 specs fully defined, this is a display update)

**Scope:**
- Update ticker_regime.py: remove legacy v5 fields, add v7 signal component descriptions
- Update API detail endpoint: replace "2-signal"/"3-signal" with v7 gate descriptions
- Update frontend CtmPage: replace Kurtosis/Amihud/Skew columns with per-ticker signal components
- Update frontend DashboardPage, LivePanel, BacktestPage, TacticalPage: remove hardcoded "/3" vote display
- Remove LOW_VOLUME_TICKERS v5 concept from ticker_config.py
- Update TypeScript types to match v7 API response

### Phase 3.3: CTM Signal Engine v9 Upgrade

**Goal:** Replace all v7 signal recipes with v9 spec (50M+ evaluations, 15 research rounds). Single source of truth for regime detection — `compute_signal()` is the ONLY regime function. Backtests must reproduce v9 spec metrics.
**Depends on:** Phase 3.1 (v7 signal engine foundation)
**Research:** No (v9 spec fully defined in .planning/ctm_basket_spec_v9.md)
**Spec:** .planning/ctm_basket_spec_v9.md

**Why:** v7 is too noisy and backtests don't match spec. v9 uses Butterworth-filtered Semivariance as dominant crash detector (9/17 tickers), asymmetric state machines (11/17), and OR-exit/AND-entry compound architectures for maximum crash sensitivity.

**Scope:**
- Replace all ticker specs with 17 v8 recipes (drop BTC_D, BTC_8H from signal basket)
- Add new indicator functions: OV (OHLC Vol with YZ/SV), VL (Vol Regime)
- Update existing indicators for v8 parameter conventions (percentile-based thresholds)
- Update composer for v8 dispatch and architectures (single, pair, triple, and_gate, or_exit_2g)
- Enforce single source of truth: ALL regime consumers call compute_signal()
- Update backtester, v7_adapter → v8, ticker_regime.py, spy_regime.py
- Update frontend types, CtmPage, BacktestPage to display v8 info
- Validate: run backtests with real data, compare metrics to v8 spec

**Plans:**
- [x] 3.3-01: v9 Signal Engine Core (specs, indicators, composer, config)
- [x] 3.3-02: Single Source of Truth + Backtester Alignment + Frontend/API + Backtest Validation

### Phase 3.4: CTM Signal Engine v12 Upgrade

**Goal:** Replace all v9 signal recipes with v12 spec (6 search rounds, ~60M+ evaluations, 15 indicator families, 8 architectures). Add `vote23` 2-of-3 majority-vote architecture. Validate 17 new ticker recipes (incl. PLTR/CEG/TSLA) reproduce v12 spec metrics: avg Calmar 6.9, avg DD -19.2%, avg Exp 74%, avg Sw 3.6/yr.
**Depends on:** Phase 3.3 (v9 signal engine foundation; CU/HU/XA/RL indicator functions already present in `academic.py`)
**Research:** No (v12 spec fully defined in `.planning/ctm_basket_spec_v12.md`)
**Spec:** `.planning/ctm_basket_spec_v12.md`
**Interrupts:** v3.1 AEGIS Remediation (Plan 11-06 parked for later resumption)

**Why:** v9 exhaustively searched, but 6 additional search rounds (v9ref → v12) found better signals. SPY flips from `or_exit_2g` to `vote23` (ripsaw-resistant). TSLA/PLTR/CEG added. TSM/LLY now `SHV`-defended. Avg Calmar rises from v9's ~5.5 to v12's 6.9.

**Scope:**
- Add `vote23` architecture dispatcher to `composer.py` (2-of-3 majority vote; ripsaw-resistant)
- Verify existing indicator functions (CU, HU, XA, RL) match v12 parameter shapes — all four exist in `academic.py` from prior work
- Rewrite all 17 `TICKER_SPECS` entries to v12 recipes (frozen dataclasses — data-not-code)
- Update `spy_regime.py` to dispatch vote23 path for SPY's new `VOTE2of3(B:K_80_19, DN:D200_50, SH:K_100_80)` signal
- Update `ticker_config.py` if ticker universe changes (unchanged at 17; no new additions/removals vs v9)
- Backtester validation: reproduce v12 OOS metrics within tolerance
- Frontend: CtmPage / BacktestPage / LivePanel / RegimeBacktestPanel show v12 recipes, vote tally for `vote23` tickers
- Contract-TDD MANDATORY for all regime-touching API responses: regenerate `types.generated.ts`, zod schemas, integration tests
- Universal-TDD MANDATORY for signal library additions

**Acceptance criteria:**
- [ ] `vote23` architecture produces binary signal via majority vote (2+ of 3 components = bullish)
- [ ] All 17 v12 ticker recipes dispatch correctly through `compute_signal()` on real yfinance OHLCV
- [ ] Backtest OOS metrics within 10% of v12 spec (Calmar, Max DD, Exposure, Sw/yr)
- [ ] `compute_signal()` remains the single source of truth for regime detection
- [ ] Frontend displays v12 signal recipes (component expansion, architecture label, defense asset)
- [ ] Contract-TDD gate green (`npm run codegen:types:check` + convention tests + integration tests)
- [ ] PAUL UNIFY skill audit logs `frontend-backend-contract-tdd` + `tdd-workflow` invocations per plan

**Plans (all complete 2026-04-12):**
- [x] 3.4-01: Signal Library — `vote23` arch dispatcher + `cusum_neg_signal` v12 variant + HU/XA/RL param verification + 11 new RED→GREEN tests
- [x] 3.4-02: End-to-end v12 integration — 17-ticker spec rewrite + `/ctm/ticker-specs` arch field (contract-TDD) + `format_signal_description` vote23/CUSUM + CtmPage arch-badge
- [x] 3.4-03: Data freshness + v12 spec-compliance harness + arch on Dashboard/LivePanel — proved **17/17 tickers match spec $ within 1-4%**
- [x] 3.4-04: `disable_put_overlay` toggle on /backtest/regime + GUI checkbox + architecture note for 2-stage optimizer
- [x] 3.4-05: Inline fixes surfaced during browser-verify — Dashboard Defense label, BLOX/BTCI/JEPQ removal from ACTIVATION_SCHEDULE, /tactical/signal 429 fix

### Phase 4: User Database + Auth

**Goal:** Multi-tenant identity layer with secure credential storage
**Depends on:** Phase 3 (signal engine operational before adding users)
**Research:** Likely (SQLite vs Postgres decision, Google Auth integration)
**Research topics:** SQLite vs Postgres for single-VPS concurrent multi-tenant reads, Google OAuth2 flow with JWT sessions

**Scope:**
- User store with encrypted credential fields
- Google Auth integration (OAuth2 with CSRF state parameter)
- JWT session management
- User model: id, email, google_id, tastytrade_oauth_token, slack_user_id

**Plans:**
- [ ] 04-01: TBD during /paul:plan

### Phase 5: Onboarding Flow

**Goal:** Self-service user onboarding without operator intervention
**Depends on:** Phase 4 (user database and auth required)
**Research:** Likely (TastyTrade OAuth flow specifics)

**Scope:**
- TastyTrade OAuth flow per user
- Slack user ID/webhook setup
- Account creation wizard
- Onboarding state tracking
- End-to-end: Google login -> TastyTrade OAuth -> Slack setup -> dashboard access
- Admin role auto-assignment for first user (operator)
- Account page with TastyTrade balance and CTM deployable amount
- Per-user account data pulled from TastyTrade API

**Plans:**
- [x] 05-01: Google OAuth login + /users/me profile endpoint
- [x] 05-02: TastyTrade credential linking + onboarding page + account page
- [ ] 05-03: Slack user ID/webhook setup
- [ ] 05-04: Admin role, account balance, CTM deployable amount

### Phase 6: Multi-Tenant Isolation

**Goal:** Multiple users running the same strategy independently on their own accounts
**Depends on:** Phase 5 (onboarding creates the users to isolate)
**Research:** Unlikely (standard tenant isolation patterns)

**Scope:**
- Per-user position tracking
- Alert routing to correct user's Slack
- Tenant-scoped data queries
- Shared strategy with per-user execution state
- Verified: two users see only their own positions, no data leakage

**Plans:**
- [ ] 06-01: TBD during /paul:plan

### Phase 7: P&L Tracking + Profit-Share Billing

**Goal:** Operator can invoice users based on tracked quarterly profits
**Depends on:** Phase 6 (multi-tenant positions needed for per-user P&L)
**Research:** Likely (profit-share calculation formula, billing integration)
**Research topics:** Net realized P&L formula (include unrealized? after fees?), billing automation (Stripe/PayPal vs manual)

**Scope:**
- Per-user return tracking from TastyTrade realized P&L
- Quarterly profit calculation
- Billing records generation
- Admin billing dashboard
- Quarterly P&L report matches manual TastyTrade account review

**Plans:**
- [ ] 07-01: TBD during /paul:plan

### Phase 8: Production GUI Hardening

**Goal:** Platform ready for external users to access via the web
**Depends on:** Phase 7 (billing in place before exposing to users)
**Research:** Unlikely (standard auth-gating patterns)

**Scope:**
- Auth-gate app through barracudaproductions.io
- Per-user read-only dashboard (positions, regime, alerts)
- Admin view (all users, system health, billing)
- Unauthenticated access redirects to login
- User sees only their data, admin sees all

**Plans:**
- [ ] 08-01: TBD during /paul:plan

### Phase 9: Security Audit

**Goal:** Platform is safe for users to connect their brokerage accounts
**Depends on:** Phase 8 (full platform must exist before final audit)
**Research:** Unlikely (checklist-driven security review)

**Scope:**
- OAuth token encryption verification
- Tenant isolation testing under adversarial conditions
- OWASP Top 10 pass
- Secrets scanning (no credential leakage in logs/URLs)
- Penetration testing of auth flows
- Security review checklist passes

**Plans:**
- [ ] 09-01: TBD during /paul:plan

### Phase 10: Execution Engine & Allocation Correctness

**Goal:** Single source of truth for regime formulas (v7), multi-ticker insurance buying, correct allocation math, and rebalancing execution logic for all CTM basket tickers
**Depends on:** Phase 6 (multi-tenant isolation — needs per-user execution state). Should run BEFORE Phase 7 (P&L tracking requires correct execution first).
**Research:** Unlikely (v7 spec defined, execution rules specified by operator)

**Scope:**

**10a — Regime Backtest v7 Alignment:**
- Regime backtester (`src/regime/backtester.py`) still uses old formulas divergent from v7 spec
- Create single source of truth: regime computation must derive from v7.md signal definitions
- All backtest paths must call the same regime functions the live engine uses

**10b — Multi-Ticker Insurance Buying:**
- Insurance buying currently only works for SPY; other CTM tickers fail to buy puts
- Extend `InsuranceStrategy` to accept any optionable ticker (using proxy chains where needed)
- Validate put buying works for all 19 CTM tickers with options chains (direct or proxy)

**10c — Ticker Dropdown UI Cleanup:**
- Remove "Ticker Settings" panel (Underlying Price Feed, Options Chain Ticker, Presets load/save/delete)
- Replace with single dropdown containing ONLY: SPY + 19 CTM basket tickers (from `ticker_config.py`)
- Selected ticker sets context for ALL processes (backtest, live, optimizer, etc.)

**10d — Allocation Strategy by Ticker Type:**
- **Hold-only tickers** (BLOX, BTCI, JEPQ, IAU, PSLV): buy insurance at base allocation %
- **Exit-allowed tickers** (remaining 14): during bearish periods, allocate 10x base % to puts (e.g., 0.5% → 5%)
  - Rationale: bearish periods are more likely to continue producing profitable puts
  - Gamma-modified stop losses on options capture profit automatically
  - During bullish periods: 100% of exit-allowed ticker allocation goes to spot (no puts)

**10e — Execution & Rebalancing Logic:**
- Use 97% of account value as investable capital (3% reserved for fees/slippage)
- Per-ticker allocation % from CTM basket config splits between spot and options:
  - Hold-only tickers: spot + puts at base allocation %
  - Exit-allowed tickers (non-bullish): spot + puts at 10x allocation %
  - Exit-allowed tickers (bullish): 100% spot, 0% puts
- On any trade event (exit or entry): rebalance available funds across tickers
  - Example: if IAU defensive puts profit, redirect gains into IAU spot and rebuy puts at ticker's allocation %
  - Rebalance may allow more contracts at same allocation % if account grew

**Plans:**
- [ ] 10-01: TBD during /paul:plan

### Phase 11: Cascade Resilience (P-002)

**Goal:** Eliminate the CRITICAL systemic cascade failure during API degradation. When Polygon or TastyTrade slows/hangs, the system must degrade gracefully rather than enter an unrecoverable retry loop.
**Depends on:** Nothing (highest priority)
**Research:** No (root causes identified in audit)
**Driver:** AEGIS finding P-002 (composed of F-01-001, F-02-003, F-02-006, F-07-002, F-08-001)

**Scope:**
- Add explicit HTTP timeouts on all outbound calls (Polygon, TastyTrade, yfinance): 5s connect, 30s read (60s for chains)
- Replace silent zero-returns in data fetches with explicit `None`/raise (scheduler.py:1173, tastytrade_executor.get_account_value)
- Extend circuit breaker to count timeouts as failures (not just 429/500/503 responses)
- Add executor-level rate limiter (max 10 orders/minute per account)
- Chaos test: hung connection trips circuit breaker within 5 consecutive timeouts
- Chaos test: 20 order submissions in 60s → exactly 10 accepted, 10 rejected

**Estimated effort:** 1-2 days (execute as one atomic change set)

**Plans:**
- [x] **11-01: Network boundary hardening** — HTTP timeouts (connect/read split), `DataUnavailable` error replacing silent zeros at `get_account_value()` + `_fetch_ctm_spot_prices()`, `_API_CIRCUIT_BREAKER` record_success/failure wiring + timeout exceptions count as failures. Chaos test: 5 consecutive timeouts trip breaker. **Complete 2026-04-11.**
- [x] **11-02: Per-operation rate limiter** — TokenBucket + @_rate_limited decorator on 12 TastyTradeExecutor methods (7 order + 2 chain + 3 account). Kill switch wins over rate limit. Chaos test: 20 orders in burst → 10 accepted / 10 rejected. **Complete 2026-04-11.**
- [x] **11-03: Failure-mode enumeration + mock chaos + CI coverage gate** — `FAILURE-MODES.md` (30 modes: 25 covered locally, 5 deferred to 11-05), 10 new chaos tests, coverage-gate test enforces ≥90% local coverage (actual: 100%). No new deps. **Complete 2026-04-12.**
- [x] **11-04: Backend degraded-mode visibility** — Probe-lock upgrade (try_probe_acquire, one in-flight per HALF_OPEN), `LiveStatusResponse.system_state: Literal["normal","degraded","recovering"]` (contract-TDD through regenerated types), Slack trip/recovery alerts via CircuitBreakerStateObserver with dedup, structured log on all 4 state transitions. 28 new tests; 238-test regression suite all green. **Complete 2026-04-12.**
- [x] **11-05 (split from 11-03): Toxiproxy + nightly sandbox E2E** — Docker Compose for Toxiproxy (`docker-compose.chaos.yml`), TCP-layer tests for FM-26 (slow-drip) + FM-27 (partial response), socket-level tests for FM-28 (DNS hang) + FM-29 (TLS stall), sandbox E2E test for FM-30 (broker 429 cascade), `.github/workflows/nightly-sandbox.yml` with `github.repository` fork-guard and `timeout-minutes: 20`, FAILURE-MODES.md ratcheted from 29/34 to 34/34 covered. **Complete 2026-04-12.**
- [x] **11-06 (split from 11-04): Observer production wiring + Frontend degraded-mode UI banner** — Module-level `_state_observer` in `src/api/routes/live.py` + fire-and-forget Slack send guard (`add_done_callback`); `DegradedModeBanner.tsx` with a11y (role=alert/assertive, status/polite); `useLiveStatusPolling` hook; AppShell integration above DisconnectBanner; dev-only `POST /live/dev/{trip,reset}-breaker` endpoints for browser-verify. FM-35 added. Browser-verified via `curl.exe -X POST /live/dev/trip-breaker` showing red "SYSTEM DEGRADED" banner. **Complete 2026-04-12.**

**✅ Phase 11 COMPLETE — AEGIS P-002 cascade-resilience fully shipped (6/6 plans).**

### Phase 12: CI/Coverage Enforcement (P-001)

**Goal:** Make the documented quality gates real. CI workflow exists; verify and activate so coverage, linting, type checking, and secrets scanning actually enforce.
**Depends on:** Phase 11 (stabilize before locking gates)
**Research:** No
**Driver:** AEGIS finding P-001 (composed of F-06-001, F-06-004, F-11-001, F-RG-001, F-RG-003)

**Scope:**
- Run `gh run list --workflow=ci.yml` to confirm current CI state
- If not running: diagnose (permissions, branch protection, action versions)
- Activate CI on master branch with required status check
- Review per-module coverage (execution, signals, api) — fill gaps below 80%
- Verify Gitleaks action runs in CI pipeline

**Estimated effort:** 1-4 hours for activation; additional time for coverage gap filling

**Plans:**
- [ ] 12-01: TBD during /paul:plan

### Phase 12.5: Contract Testing Foundation

**Goal:** Install the mechanical enforcement that makes consumer-driven contract TDD the default for every subsequent phase. Eliminate the frontend-backend contract drift class entirely via OpenAPI codegen + integration test harness + convention-enforcement tests.
**Depends on:** Phase 12 (CI must be running for the enforcement to have teeth)
**Research:** Light — `openapi-typescript` configuration, FastAPI `/openapi.json` customization for TS-friendly output
**Driver:** User-committed architectural decision (2026-04-11), AEGIS F-01-004, persistent pattern missed in prior phases

**Why this phase exists:**
The user has repeatedly requested frontend-first TDD for GUI/API changes, and it has been repeatedly missed. AEGIS audit confirmed the drift empirically (F-01-004, S-GH-003). Without mechanical enforcement, the pattern continues to slip. This phase installs the infrastructure that makes the pattern impossible to skip.

**Scope:**

1. **OpenAPI codegen pipeline**
   - Add `openapi-typescript` (or equivalent) to frontend dev dependencies
   - Script `npm run codegen:types` that fetches `/openapi.json` from a local backend and generates `frontend/src/api/types.generated.ts`
   - Refactor existing `frontend/src/api/types.ts` to re-export from `.generated.ts` (incremental; full migration deferred to Phase 17)
   - Document in `frontend/README.md` how to regenerate types

2. **Integration test harness**
   - Pytest fixture that starts FastAPI in-process on a random port with dependencies mocked (no Polygon/TastyTrade)
   - Test helper for making requests and asserting against real responses
   - Vitest fixture (Level 2) that uses the Python harness for frontend integration tests — either via subprocess or via a separate fixture runner
   - First concrete contract test: pick one existing endpoint (e.g., `/live/status`) and write a passing contract test as the template

3. **Convention-enforcement tests**
   - Pytest test: every FastAPI route function has `response_model` or explicit return type annotation (fails build otherwise)
   - Pytest test: the generated `types.generated.ts` does not contain TODO/FIXME/hand-edits (checksum or structural inspection)
   - Pytest test: no route returns `dict` without a typed response (AST inspection of `src/api/routes/*.py`)

4. **CI wiring**
   - Add `npm run codegen:types` to CI pipeline, fail if regeneration produces a diff
   - Add the convention tests to the existing pytest run
   - Nightly job validates contracts against dev backend

5. **Skill integration**
   - `.paul/SPECIAL-FLOWS.md` already declares `frontend-backend-contract-tdd` required for GUI/API work
   - Verify PAUL UNIFY picks up skill invocations correctly — write a test case in Phase 12.5 itself (meta: use the contract-tdd skill to build the contract-tdd foundation)

**Acceptance criteria:**
- [ ] `npm run codegen:types` produces valid TypeScript from FastAPI `/openapi.json`
- [ ] At least one endpoint has a passing Level-2 integration contract test
- [ ] Convention tests fail the build when a route lacks `response_model`
- [ ] CI runs the codegen check and convention tests on every push
- [ ] Existing frontend still compiles after codegen migration (no regressions)
- [ ] Skill invocation of `frontend-backend-contract-tdd` is logged in Phase 12.5's own STATE.md deviations (meta-verification)
- [ ] Short README section added to project CLAUDE.md documenting the pattern for future Claude sessions

**Out of scope (deferred to Phase 17):**
- Full migration of all existing hand-written TypeScript types to codegen
- Pre-commit hook that regenerates types on every commit
- Pact broker (not adopted — we use codegen + integration tests instead)

**Estimated effort:** 2-3 days. Meta-use of the skill being built gives the pattern its first real-world test.

**Plans:**
- [x] 12.5-01: OpenAPI codegen pipeline (using /live/status as proof-of-concept) — **complete 2026-04-11**
- [x] 12.5-02: In-process integration test harness + first multi-endpoint contracts — **complete 2026-04-11**
- [x] 12.5-03: Convention-enforcement tests + CI wiring + skill meta-verification — **complete 2026-04-11**

### Phase 13: Security Hardening

**Goal:** Close the identified auth/security findings that fell below P-002/P-001 threshold but still matter.
**Depends on:** Phase 11 (no concurrent execution-layer changes)
**Research:** No
**Driver:** AEGIS findings F-04-003, F-04-001, F-04-002, F-07-001

**Scope:**
- F-04-003: Fail-closed email allowlist (`if not allowed or email not in allowed`)
- F-04-001: JWT storage — stop moving token from HttpOnly cookie into sessionStorage; use cookie + CSRF token for mutations
- F-07-001: Add `coalesce=True, max_instances=1` to all APScheduler jobs
- F-04-002: Add unique partial index on admin role to prevent first-user race
- Optional: require `JWT_SECRET` explicitly (remove SPY_API_KEY fallback)

**Estimated effort:** 1-2 days (JWT storage change requires careful frontend coordination)

**Plans:**
- [ ] 13-01: TBD during /paul:plan

### Phase 14: Operator Continuity

**Goal:** Create a handoff protocol and emergency procedures so a trusted second party can activate the kill switch and liquidate positions if the operator is unavailable.
**Depends on:** Nothing (can run in parallel with code work)
**Research:** No
**Driver:** AEGIS finding F-12-001 (HIGH after D-004 resolution)

**Scope (documentation deliverable, sealed storage):**
- VPS access credentials (SSH key location, sudo password)
- Kill switch activation URL + authentication steps
- Emergency position liquidation runbook (manual via TastyTrade GUI)
- Key operational contacts (broker support, infra)
- Trigger: "If operator unavailable >48h during market hours, designated party activates kill switch"
- One dry-run with the designated party

**Estimated effort:** 2-4 hours

**Plans:**
- [ ] 14-01: TBD during /paul:plan

### Phase 15: Hygiene Batch

**Goal:** Close 10 small findings in a single session. None individually urgent but collectively they tighten the system's defensive posture.
**Depends on:** Phase 11 (post-cascade stabilization)
**Research:** No
**Driver:** AEGIS Remediation Roadmap Sprint 5

**Scope (~4 hours total batch):**
- F-01-002: Settings bounds validation on file load (centralize at loader)
- F-02-005: Enable SQLite WAL mode (pragma on connection init)
- F-RG-004: Move API key length check to app startup (not request time)
- F-03-003: Filter NaN in `safe_sum()`
- F-03-001: Explicit `and_gate` architecture dispatch (fail-loud on unknown arch)
- F-03-002: Document NaN→1.0 bullish default in v9 spec
- F-09-002: Fix duplicate-window state update ordering (mark pending only on success)
- F-10-001 + F-04-008: Suppress Semgrep false positives with documented `nosem` comments
- F-RG-006: Verify kill switch uses same atomic-write + fail-closed pattern as circuit breaker; apply if not

**Estimated effort:** ~4 hours

**Plans:**
- [ ] 15-01: TBD during /paul:plan

### Phase 16: Investigation & Coverage Gaps

**Goal:** Close the blind spots surfaced by Devil's Advocate adversarial review with targeted investigations and test-writing.
**Depends on:** Phases 11, 13 (stable foundation)
**Research:** Light (sandbox API behavior, DST edge cases)
**Driver:** AEGIS disagreement D-005 (5 coverage gaps)

**Scope:**
- P-004: Scheduler DST/holiday verification — simulate DST transition, verify no duplicate/missed jobs; add market holiday awareness if absent (2-4 hours)
- P-005: Black-Scholes reference test — 10 known inputs, compare output against py_vollib or QuantLib (1 hour)
- P-006: Chaos test coverage for execution — parametrized tests for zero account value, timeout, non-retryable error, duplicate window, hung API (4-8 hours)
- F-06-002: Weekly canary job against Polygon + TastyTrade sandbox with alerting (4 hours)
- Deferred (separate mini-audit): WebSocket authentication review — track as future-audit item, not this phase

**Estimated effort:** 1-2 days

**Plans:**
- [ ] 16-01: TBD during /paul:plan

### Phase 17: Long-Running Debt

**Goal:** Address the structural long-term risks (LTR-1 through LTR-10) that compound over 12-18 months.
**Depends on:** All prior v3.1 phases (this is the "when time permits" phase)
**Research:** Some (persistence ADR, OpenAPI codegen setup)
**Driver:** AEGIS Long-Term Structural Risks (Section 6 of audit report)

**Scope (select subset based on priority):**
- F-11-003: Dependency bumps (aiohttp → 3.13.4, cryptography, urllib3) + regression suite
- F-02-001: Serve-stale cache policy for chain_fetcher (improve market-hours resilience)
- F-02-004 + F-01-003: Persistence policy ADR; migrate safety state (circuit breaker, kill switch) to SQLite with ACID
- F-01-004: OpenAPI codegen for frontend TypeScript types (eliminate manual drift)
- F-08-003: Parquet cache retention job (90-day or 10GB cap)
- F-05-001: Trade ledger CSV export + daily SQLite backup (compliance)
- F-05-002: Audit log coverage for configuration changes
- LTR-10: Add review triggers to all `accept_risk` findings

**Estimated effort:** 1-2 weeks over several sessions (scope-bound by available time)

**Plans:**
- [ ] 17-01: TBD during /paul:plan

---
*Roadmap created: 2026-04-09*
*Last updated: 2026-04-11 — Milestone v3.1 (AEGIS Remediation) added*
