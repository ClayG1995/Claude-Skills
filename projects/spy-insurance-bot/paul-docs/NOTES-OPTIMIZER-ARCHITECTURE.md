# Future Architecture Note — Two-Stage Optimizer Pipeline (Toggleable)

**Status:** Forward-looking design note. Not scheduled for any current plan.
**Created:** 2026-04-12 (during Phase 3.4 v12 integration).
**Revised:** 2026-04-12 — Stage 3 removed per user decision; Stage 1 + Stage 2
made independently toggleable so either can run alone or both together.
**Context:** User requested during 3.4-04 after observing that the regime
backtester's put-overlay strategy significantly underperforms v12 spec because
signal params and put-overlay params are entangled in a single search space.

---

## Goal

Two composable optimizer stages, per-ticker. Stage 2 depends on Stage 1's output
when they run together, but each stage can also run in isolation. The operator
chooses via toggles which stage(s) to run for a given session.

```
                   ┌─── toggle: stage1_enabled ─────┐
                   │                                │
                   ▼                                │
  ┌────────────────────────────────┐                │
  │ Stage 1: Regime Signal Search  │   Per-ticker.  │
  │ Maximize: f(Calmar, DD, Exp)   │                │
  │ Param space: v12 recipe params │                │
  │ Eval: simple v12 portfolio     │                │
  │       model (no put overlay)   │                │
  └───────┬────────────────────────┘                │
          │                                         │
          │  (best TickerSpec — either this run's   │
          │   output OR a user-supplied existing    │
          │   spec when Stage 1 is disabled)        │
          │                                         │
          ▼                                         │
   ┌─── toggle: stage2_enabled ─────┐               │
   │                                │               │
   ▼                                │               │
  ┌────────────────────────────────┐                │
  │ Stage 2: Put Insurance Search  │   Per-ticker.  │
  │ Maximize: f(Calmar, tail P&L)  │   Signal HELD  │
  │ Param space: put params        │   FIXED.       │
  │ Eval: regime backtester WITH   │                │
  │       disable_put_overlay=False│                │
  │ A/B vs disable_put_overlay=True│                │
  │ to quantify overlay's margin   │                │
  └────────────────────────────────┘                │
                                                    │
          ┌─────────────────────────────────────────┘
          │ (per-ticker outputs: signal spec +/or put config)
          ▼
```

## Toggle semantics

Operator-controlled flags on the optimizer entry point (CLI or API):

| `stage1_enabled` | `stage2_enabled` | Behavior |
|------------------|------------------|----------|
| **True**  | **True**  | Full pipeline. Stage 1 runs first, produces best `TickerSpec`. Stage 2 runs with that spec frozen, finds best put-overlay config. Deliverable: both new spec + put config. |
| **True**  | **False** | Signal-only run. Stage 1 searches recipe params; no put-overlay optimization. Deliverable: new `TickerSpec` candidate. Matches the pure v12 spec research workflow. |
| **False** | **True**  | Put-overlay-only run. Reuse an existing frozen `TickerSpec` (current `TICKER_SPECS[ticker]` OR a user-supplied override). Stage 2 searches put-overlay params against that fixed signal. Deliverable: best put-overlay config for the given signal. |
| **False** | **False** | No-op. Error — at least one stage must be enabled. |

## Per-stage design

### Stage 1 — Regime Signal Optimizer

**Search space (per ticker):**
- Component A: `func ∈ {dsp_kst, sm, donchian, ohlc_vol, cf_var, amihud,
  vol_regime, kurtosis, shannon, skew, variance_ratio, roll_spread, hurst,
  vix_cross_asset, cusum_neg}` × each func's param grid
- Component B: same
- Optional Gate: same + `None`
- Architecture: `arch ∈ {pair, and_gate, triple, or_exit_2g, vote23}`
- Logic: `pair_logic ∈ {AND, OR}` × `gate_logic ∈ {AND, OR}`
- Defense: `defense ∈ {composite, vix_reg, shv}`

**Objective function candidates:**
- Calmar ratio (CAGR / |Max DD|)
- Sortino ratio (downside-deviation-adjusted CAGR)
- Custom: `0.5 * Calmar + 0.3 * Exposure + 0.2 * (1 - Sw/yr / 5.0)`

**Evaluation harness (MANDATORY):**
- Simple v12 portfolio model from spec §3.7 — `where(signal > 0, equity_ret,
  defense_ret)` with `portfolio_value=1000`
- Same backtester path as the spec-compliance test (`tests/ctm/test_v12_spec_compliance.py`
  has the model wired; lift into `src/ctm/optimizers/stage1_eval.py`)
- Do **NOT** use the complex put-overlay regime backtester for Stage 1 — that
  would contaminate the signal score with put-overlay effects

**Output schema (per-ticker):**
```json
{
  "ticker": "NVDA",
  "stage": 1,
  "best_spec": { "pair": [...], "gate": {...}, "arch": "...", "defense": "..." },
  "metrics": { "calmar": 8.1, "max_dd": -0.22, "exposure": 0.70, "sw_yr": 3.7, "oos_dollar_from_1k": 45585 },
  "trials_evaluated": 1000,
  "timestamp": "..."
}
```

Stored to `.planning/optimizer-runs/stage1_<ticker>_<timestamp>.json`.

### Stage 2 — Put Insurance Optimizer

**Search space (per ticker, given a fixed signal):**
- `target_buy_dte ∈ [21, 90]` — days to expiration when opening
- `target_sell_dte ∈ [1, 30]` — close/roll trigger
- `otm_pct_target ∈ [0.02, 0.25]` — strike OTM fraction
- `put_allocation_pct ∈ [0.002, 0.02]` — % of portfolio per put
- `alloc_multiplier_during_bearish ∈ [1x, 20x]` — scale-up during NON_BULLISH
- `vol_floor ∈ [0.15, 0.40]` — min realized vol for BSM pricing
- Reprice cadence / roll strategy variants

**Fixed inputs:**
- Ticker
- Signal recipe (from Stage 1 output OR from current `TICKER_SPECS` when Stage 1 disabled)
- Defense asset (inherited from signal's `TickerSpec.defense`)

**Objective function candidates:**
- Tail-weighted Calmar: `CAGR / |MaxDD|^1.5` — penalizes drawdowns harder
- Put-P&L-over-premium-paid (insurance efficiency)
- CVaR improvement vs Stage-1-only baseline
- Explicit: "max Calmar subject to `MaxDD ≤ X%`, `Sw/yr ≤ Y`"

**Evaluation harness:**
- `src/regime/backtester.py` with `disable_put_overlay=False` (full put model, Plan 3.4-04)
- Signal held fixed via `signal_overrides={...Stage 1 TickerSpec...}`
- A/B baseline: same signal with `disable_put_overlay=True`. Report the
  put-overlay's marginal Calmar contribution. If negative, **DO NOT deploy
  put insurance for this ticker** — store `best_put_config: null` with
  rationale.

**Output schema (per-ticker):**
```json
{
  "ticker": "NVDA",
  "stage": 2,
  "signal_input": { "source": "stage1_run_2026-04-12T..." | "TICKER_SPECS", "spec": {...} },
  "best_put_config": {
    "target_buy_dte": 45, "target_sell_dte": 14,
    "otm_pct_target": 0.10, "put_allocation_pct": 0.005,
    "alloc_multiplier_bearish": 10.0, "vol_floor": 0.20
  } | null,
  "marginal_calmar_vs_no_overlay": 0.42,
  "ab_test_summary": { "with_overlay": {...}, "without_overlay": {...} },
  "trials_evaluated": 500,
  "timestamp": "..."
}
```

Stored to `.planning/optimizer-runs/stage2_<ticker>_<timestamp>.json`.

## Cross-stage discipline

- **Walk-forward validation within each stage** — each stage's OOS window must
  be disjoint from Stage 1 training. No peeking across stages.
- **Deflated Sharpe correction** — N-trial Sharpe inflates; deflate per López
  de Prado.
- **Held-out live data** — reserve last 1-2 years as truly unseen, used only
  for final production validation before deployment.
- **Spec freeze between stages (when both run together)** — once Stage 1 ships
  a `TickerSpec`, freeze it before Stage 2 runs. Don't re-tune the signal to
  fit the put overlay; that's circular and inflates backtest performance.
- **Stage 2 honest baseline** — always run the A/B against `disable_put_overlay=True`
  on the same signal. If the overlay doesn't beat the baseline with statistical
  significance, don't deploy it.

## Infrastructure reuse from current codebase

- **Backtesters:**
  - Stage 1: lift `tests/ctm/test_v12_spec_compliance.py`'s portfolio-model
    code into `src/ctm/optimizers/stage1_eval.py`. Simple `where(signal>0,
    equity_ret, defense_ret)`.
  - Stage 2: `src/regime/backtester.py` with `disable_put_overlay` toggle
    (Plan 3.4-04).
- **Bayesian optimizer:** `scripts/run_optimizer_cli.py` + `src/optimization/`
  — refactor to accept a pluggable `evaluate(params) → objective` callable
  and a stage-config enum.
- **Data loading:** `load_ticker_ohlcv(..., min_start=..., refresh_if_stale=True)`
  from Plan 3.4-03 gives fresh historical data.
- **Parallel execution:** existing `ProcessPoolExecutor` infrastructure with
  BLAS-thread-limiting env vars (see CLAUDE.md — trap documented there).

## CLI / API surface sketch

```bash
# Stage 1 only — find best signal
python scripts/run_optimizer_cli.py \
  --ticker NVDA --stage1 \
  --start 2017-01-03 --end 2026-04-10 \
  --objective calmar --trials 1000

# Stage 2 only — optimize put overlay on current TICKER_SPECS[NVDA] signal
python scripts/run_optimizer_cli.py \
  --ticker NVDA --stage2 \
  --start 2017-01-03 --end 2026-04-10 \
  --objective tail_weighted_calmar --trials 500

# Stage 1 + Stage 2 pipeline
python scripts/run_optimizer_cli.py \
  --ticker NVDA --stage1 --stage2 \
  --start 2017-01-03 --end 2026-04-10 \
  --trials 1000,500

# Stage 2 with a custom signal file (not current TICKER_SPECS)
python scripts/run_optimizer_cli.py \
  --ticker NVDA --stage2 \
  --signal-file .planning/optimizer-runs/stage1_NVDA_2026-04-13.json
```

## Sequencing

Ship Stage 1 standalone first. Don't build both simultaneously — the toggles
are designed so each stage is independently useful. A Stage 1 run alone
produces publishable results (new `TickerSpec` candidates); Stage 2 becomes
meaningful only once Stage 1 produces signals to anchor it.

## Not in scope

- Portfolio composition across tickers (removed per user decision 2026-04-12 —
  per-ticker signal + put-overlay is the trading unit; cross-ticker weighting
  handled elsewhere, likely in the allocation engine)
- Fee / slippage / market-impact calibration
- Live-trading alert configuration
- Tax-aware rebalancing
- Multi-account allocation

## References

- v12 spec: `.planning/ctm_basket_spec_v12.md` (Stage 1 precedent — 6 search rounds)
- Current single-stage optimizer: `scripts/run_optimizer_cli.py`
- Stage 1 evaluation harness (simple v12 model): `tests/ctm/test_v12_spec_compliance.py`
  + `src/ctm/signals/backtester.py`
- Stage 2 evaluation harness (put overlay): `src/regime/backtester.py` with
  `disable_put_overlay` flag from Plan 3.4-04
