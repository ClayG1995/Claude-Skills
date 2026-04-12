# TT-BTC-BOT V3 Memory

## V4.0 Canonical References
- Creator Source of Truth: `Reverse-engineering-files/docs/CREATOR_SOURCE_OF_TRUTH.md`
- User-Stated GT: `Reverse-engineering-files/docs/USER_STATED_GT.md`
- Plausible Theories: `Reverse-engineering-files/docs/PLAUSIBLE_THEORIES.md`
- 8 subsystem RE skills: `Reverse-engineering-files/skills/{tt-dev-lines,ktf,jv,st1,st2,ldc-ldcc,sdc-sdcc,stops}-re.md`

## Active Gotchas
- Pine Script `ta.cci(close, n)` uses CLOSE, NOT typical price
- Stop losses: TWO types -- Active Stop (ANY price touch) + ATR Stop (must CLOSE on other side)
- Differential exit (`use_differential_exit=True` default): exit window=1 (same bar) for JV, St1, St2 -- NOT TT CCI/TT BTC
- TT BTC "CCI 14" is actually CCI(close, 333) -- Pine label is wrong
- TastyTrade SDK v11: `Session(client_secret, refresh_token)` NOT `Session(login, password)`
- TastyTrade SDK v11: `get_event(EventClass)` returns single event, no symbol arg
- TastyTrade IBIT: HV 30/60/90 are `None` (ETF, no historical vol data)
- TastyTrade `implied_volatility_percentile` returns 0-1 fraction -- multiply by 100
- Polygon.io rebranded to Massive.com -- paid plans unlimited API requests
- Polygon SDK v1.16.3: `OptionsContract` has NO `.details` nesting
- `pd.Timestamp(dt, tz="UTC")` raises on tz-aware datetime -- use helper to strip/convert
- `exchange_calendars.date_to_session()` fails on UTC Timestamp -- pass date string instead

## Parity Testing
- Tolerance: 0.01 for CCI, 0.1 for deviation lines
- CCI: population divisor (N), not sample (N-1); NaN on zero mean deviation
- CSV TrendCCI exported with CCI(70), NOT default 68
- Trade parity script: `scripts/verify_trade_parity.py` -- 576 Pine trades, 100% match rate (excl exceptions)
- **IBIT scope:** Parity script should ONLY test trades after IBIT launch (Jan 2024)
- **Relative P&L:** P&L diffs must be relative (normalized by entry price), NOT absolute USD

## Dev Lines (ML Predictor)
- Dev lines are **trade blockers**, NOT just entry blockers
- Long position must EXIT when `dev_long < 0` (close crosses below long dev chart)
- Short position must EXIT when `dev_short >= 0` (close crosses above short dev chart)

## LWC Chart Rendering
- `splitByPosition()` in `stopLineSeries.ts` -- split stop data at gap markers into per-position segments
- `applyStopData()` in ChartContainer.tsx dynamically creates/removes LineSeries (stored in stopSeriesRef)
- Backend emits whitespace gap markers (`{time: N}` with no `value` key) as position boundary signals

## CCI Pullback Entry (ConquerTrades methodology)
- CCI3 = pullback entry ONLY (D-15 NON-NEGOTIABLE). No extreme state, no pending, no gating.
- Pullback threshold: +/-50 on clamped [-100, +100] scale
- True Trend signals track CCI3 ONLY -- NO CCI70 component (user correction)
- [CCI3 pullback only -- ENFORCED](re_cci3_only_pullback.md)
- [CCI3 not a directional gate](re_cci3_not_directional_gate.md) -- entries fire on BOTH sides of zero (D186)
- [CCI3 no Kalman](re_cci3_no_kalman.md) -- only 2 confirmed KFs (LDC, SDC) + 1 unknown KTF

## KNN Features
- BTC Strat.pine has ZERO KNN references -- KNN only feeds ML HD Bands
- **v3.0 Decision: 12 dynamic features** (was 11 with hardcoded lengths)
- Technical report: `.planning/technical-reports/KNN-11-FEATURE-EXPANSION-AND-LORENTZIAN.md`

## OctoBot Gotchas
- 8H timeframe: `TimeFrames.HEIGHT_HOURS` (OctoBot typo for "EIGHT")
- eval_note: -1 (buy) to +1 (sell), START_PENDING_EVAL_NOTE is STRING "0"
- DO NOT average eval_notes -- custom veto in BTCStrategyEvaluator

## Stop Loss Formulas (Verified 100% -- 1541/1541 bars, Phase 26)
- **Long Active Stop**: set=0 -> `entry_open * 0.96`; set=1 -> `from_long * 0.994`
- **Short Active Stop**: set=0 -> `from_short * 1.045`; set=1 -> `from_short * 1.013`
- **CAVEAT**: Long stops have ABCD states -- more complex than 2-phase. Full state machine in Pine scripts.
- Short stops ratchet down only -- no oscillation, larger jumps. Must RE separately.
- **Short ATR Stop**: entry=`min(C+1.6*ATR14, pC+1.6*pATR14, pC*1.045)`; cont=`min(ps, C+1.6*ATR14, pC+1.6*pATR14)`
- ATR = Wilder's RMA(14), NOT 25 or 99. ATR Stop Long does NOT exist.
- Fill clamping: stop fills clamped to [bar_low, bar_high]
- Stop MAE is DOWNSTREAM of entry accuracy -- fix entries first.
- Verified spec: `.planning/STOP_LOSS_FORMULAS_VERIFIED.md`

## Workflow
- ALWAYS commit after every set of changes -- never ask first
- ALWAYS commit ground truth CSVs and `Reverse-engineering-files/`
- PowerShell can't handle multi-line Python `-c` commands -- use temp scripts
- `.paul/` directory exempt from 6-docs-only rule
- PAUL is sole workflow framework (GSD retired 2026-04-12). `.planning/` is historical archive; no new work there. See `.paul/SPECIAL-FLOWS.md` for mandatory skills.
- **MANDATORY**: When user says orchestrate/team/agents/teammates/swarm -> read `~/.claude/skills/learned/team-orchestration-patterns.md` FIRST

## Plan Execution Workflow (per plan)
1. **Explorer** -- READ files, report RAW facts. NO analysis.
2. **Architect** -- receives explorer data, does analysis/design review.
3. **TDD** -- writes tests first, implements to pass, commits.
4. **Explorer** (post-impl) -- reads changed files, reports raw facts before audit
5. **5-Agent Audit** (parallel) -- code-reviewer, architect, quant, security-reviewer, paul:audit
6. **TDD Fix** -- fix audit issues until 0 CRITICAL/HIGH/MEDIUM

## Orchestrator Rule (NON-NEGOTIABLE)
- When running /orchestrate: NEVER do work directly -- ONLY spawn agents
- Even small fixes get delegated to a fixer agent

## Skills (Global, in `~/.claude/skills/`)
| Skill | Triggered By |
|-------|-------------|
| `sdk-contract-verification` | SDK upgrades, API response access, mock creation |
| `numeric-domain-validation` | Financial computations, cross-instrument params |
| `long-running-operation-safety` | Batch fetching, ML training, background tasks |
| `cross-layer-integration` | Features spanning backend+frontend |
| `data-pipeline-path-integrity` | Multi-step ETL/ML pipelines, file handoff |
| `feature-toggle-wiring` | New toggles, CLI flags, config options |

## RE CSV Time Offset (CORRECTED Wave 22)
- [CSV timezone details](re_csv_time_offset.md) -- RE is UTC, GT needs +8h. Chart data: unix (tz-agnostic). Session filter ALWAYS active.

## JV Filter 2-Parameter Overlap (User-Confirmed 2026-03-22)
- [JV has 2 user-adjustable params with overlap](re_jv_2param_overlap.md) -- 3-state system (bull/bear/both).

## RE V4 Wave Results (2026-03-21 to 2026-03-24)
- Rounds 1-5: 0.7755->0.3072 then MAINTENANCE MODE. See `re_v4_round_results.md`.
- Waves 22-31: See individual topic files `re_v4_wave{22-31}_results.md` for per-wave details.
- Best score: Wave 29 = 0.5898. Wave 31 regressed to 0.2034 (PB inverted discovery).

## Re-Entries Are Fundamental (Wave 29)
- [Re-entries are the mechanism](re_reentries_fundamental.md) -- 95% of entries are same-dir re-entries. Position gate DESTROYS F1 (-0.41).

## Asymmetric KTF (Waves 26-27)
- [KTF uses different inputs for longs vs shorts](re_asymmetric_ktf.md) -- Long: UNKNOWN (Wave 26 proxy used KF(LDE/close) vel but LDE is a dev line ratio, NOT KTF itself). Short: UNKNOWN (CCI3 DEBUNKED per D-15).
- [KTF is NOT dev lines](feedback_ktf_not_devlines.md) -- KTF = trade blocker ONLY. Dev lines = price-minus-MA deviations. Completely separate mechanisms. NEVER conflate.

## True Trend -- CCI Formulas Verified (Wave 27)
- [Complete identity map](re_true_trend_formula.md) -- CCI3=clamp(CCI(close,3),[-100,+100]), CCI70=CCI(close,70), CCI333=CCI(close,333). Signals track CCI3 ONLY.

## Short Set_1 = From-Price Ratchet (Wave 25, D184)
- [Short set_1 ratchet mechanism](re_short_set1_from_price_ratchet.md) -- from_price update event (25/25=100%). Trigger unknown.

## LDCC/SDCC Exit & Set Transitions (Waves 17-23)
- [LDCC arming debunked](re_ldcc_arming_debunked.md) -- "ma Xstop" = stop hit + close<LDCC. NOT an exit trigger.
- [LDCC and stop are SEPARATE](re_ldcc_vs_stop_separate.md) -- LDCC is a dev line, 0.994 is the stop formula.
- [Set transition DUAL-PATH](re_stop_set_transition.md) -- LDCC if armed (97.8%), LDC if never armed.

## GT Strategy Settings (RE-40 CORRECTED)
- [GT settings confirmed](re_pococ_false_confirmed.md) -- POCOC=false, bar_magnifier=true. Entries fill at next bar OPEN.

## Kalman Trend Filter Discovery (Wave 9)
- [KTF is a SEPARATE trade filter](re_kalman_trend_filter.md) -- blocks 54% of trades (470/862), toggleable per direction.
- [KTF alternative filter hypothesis](re_ktf_filter_hypothesis.md) -- may use BBW/Keltner/squeeze + IIR/FIR/Hamming, not just Kalman on dev lines

## RE Filters Are Closed-Source
- [JV/ST1/ST2 cannot be exported](feedback_re_filters.md)

## True Trend PDF Reference
- [1st-Pullback-Entries.pdf is authoritative](re_true_trend_pdf_reference.md) -- MUST read before any CCI3 or CCI70 RE.

## KTF Does NOT Use Dev Lines (2026-04-10)
- [No LDC/SDC/LDCC/SDCC/LDE/SDE](feedback_ktf_no_devline_variants.md) -- dev lines are MA-based, KTF uses something else. May use OTHER MAs directly.

## KTF + True Trend Architecture
- True Trend = base entry formula (CCI conditions), ALWAYS active, cannot be toggled off
- KTF = Kalman Trend Filter = TRADE BLOCKER ONLY. NOT dev lines. Completely separate from LDC/LDCC/SDC/SDCC.
- [KTF+TT separate mechanisms](re_ktf_tt_separate_mechanisms.md)
- [KTF is NOT dev lines](feedback_ktf_not_devlines.md)

## KTF Pine-Writable RE (2026-04-11)
- [Best 0.8098, MA-trend+CCI architecture](re_ktf_pine_writable_progress.md) -- exotic indicators irrelevant, SMA38/393/SMMA85+CCI70/130/333 dominate

## Feedback
- [Creator codes everything custom](feedback_creator_codes_custom.md) -- never dismiss RE hypothesis based on implementation complexity
- [KTF features must match direction](feedback_ktf_direction_matching.md) -- Long KTF = long-side only (LDE/LDC/LDCC), Short KTF = short-side only. SDC is NOT Long KTF input.
- [CCI3 is ONLY pullback — no other function](feedback_cci3_pullback_only.md) -- no direction, gating, events, timing
- [Pine scripts are RE attempts, NOT GT](feedback_pine_scripts_not_gt.md) -- never treat as source code
- [Grid search mandate](feedback_exhaustive_grid_search.md) -- agents must sweep ALL permutations
- [Multi-hypothesis RE](feedback_multi_hypothesis_re.md) -- test multiple formulas in parallel, not sequentially
- [JV proxy imprecise, not JV itself](feedback_jv_not_redundant.md) -- never say "JV replaced by KTF"
- [Pine plot limit](feedback_pine_plot_limit.md) -- keep under 64 plots, target <55
- [Stop MAE red herring](feedback_stop_mae_red_herring.md) -- fix entries first
- [Team orchestration](feedback_re_team_orchestration.md) -- use TeamCreate with DM

## Wave 14 Results (2026-03-22)
- DevKF wired (F1=0.8206). CCI70 is NOT a long gate (D166). Position blocking = 64% of entry FNs.

## Optimizer Architecture (Backend)
- Status field: `"complete"` (not "completed"). Progress callback after EACH trial.
- Trial numbering: CUMULATIVE across walk-forward windows. Error field ABSENT when no error.

## v3.0 Milestone Init
- [v3.0 milestone initialization state](project_v3_milestone_init.md)

## GT Pullback Formula Decoded (2026-04-04)
- [GT pullback = CCI3 crosses +/-50 toward zero](re_pullback_formula_decoded.md) -- 99.7% match. V3 only 13% overlap. Pullback is CCI EVENT (1580 fires), not entry signal (only 111 become entries). Unknown additional filter gates pullback→entry.

## Entry RE Sprint Results (2026-04-04)
- Entry F1: 0.8386 → 0.8717 (+0.0331) across 52 iterations
- Post-same-bar injection: GT entries persist 6 bars after exit+entry (DISCOVERY)
- CCI3 zero-cross useless: period-3 oscillates too fast (77% of bars have crossing within 3 bars)
- No hidden entry flag in GT CSV columns
- Ceiling at 0.8717: 89 FP and 89 FN overlap in feature space
- Verify script: `scripts/measure_entry_f1.py` (7s after ML skip optimization)

## RE V3 Round Findings (2026-03-21)
- [V3 investigation results](re_v3_round_findings.md) -- source hierarchy: Spec > Discord > CSVs > Pine scripts (RE attempts, NOT GT)

## KTF Feature Analysis (2026-04-12)
- [Full AUC/MI/CV per feature](re_ktf_feature_analysis_findings.md) — BB%B, Hamming, Keltner have weak signal; ma_vote_short has top AUC=0.75 for Long; MA+CCI dominates
- Adaptive-N ensemble (N=4 Long, N=5 Short, thr=0.45 Short) broke through to 0.8285 (from 0.8251)
- Ruled out: HMA, KAMA, ADX/DMI, Donchian, ROC, CMO, MACD, CCI-HLC, squeeze, BB-Keltner squeeze, stacked meta-DT
- Session ceiling: 0.8285 combined (L=0.8023, S=0.8994)
