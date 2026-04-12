# Cross-Sectional ML in Per-Candidate Pipelines

**Extracted:** 2026-04-12
**Context:** Deploying an ML model that needs the WHOLE daily cohort to
compute features (cross-sectional ranks, distributional stats, temporal
rolling) into a live pipeline that iterates candidates one-at-a-time.
Common in options scoring, equity ranking, ad bidding, recommender systems.

## Problem

Training pipelines often use cross-sectional features that require the full
daily snapshot:
- `xsect_skewness_moneyness` — skewness of moneyness across today's chain
- `put_call_oi_ratio` — aggregate across all options on the date
- `temp_cusum_neg_30_gamma_mean` — rolling 30-day stat of daily aggregates

Production scoring code, however, is typically per-candidate:
```python
for candidate in filtered_chain:
    features = extract_features(candidate)  # single candidate in, row out
    prob = model.predict_proba(features)
```

You CAN'T compute `xsect_skewness_moneyness` from one candidate. And even
if you could, calling `model.predict_proba` 200 times per bar is slow.

## Solution — Batch-Once / Lookup-Per-Candidate

```python
def score_option_chain(candidates, underlying_price, config, ...):
    # 1. Run existing filters (liquidity, direction) to get final list
    filtered = apply_liquidity_filter(candidates)
    filtered = filter_direction(filtered, signal_direction)

    # 2. BATCH score the whole filtered chain in one shot.
    #    This function converts candidates → DataFrame, stitches in history
    #    for temporal features, extracts features, scores, returns dict.
    wave_probs: Dict[str, float] = {}
    if MODEL_ENABLED:
        try:
            wave_probs = batch_score(filtered, underlying_price=underlying_price)
        except Exception:
            logger.warning("batch score failed; falling back", exc_info=True)
            wave_probs = {}

    # 3. Per-candidate loop: LOOK UP the pre-computed score.
    #    Fall back to legacy scorer if lookup fails — never regress.
    for candidate in filtered:
        prob = wave_probs.get(candidate.symbol)
        if prob is not None:
            ml_result = MLLayerResult(probability=prob, ...)
        else:
            features = legacy_extract(candidate)
            ml_result = legacy_score(features, ...)
```

## Why This Shape

- **Batch-once** makes cross-sectional features correct (all candidates
  share one daily snapshot).
- **Lookup-per-candidate** keeps the outer loop untouched — all downstream
  layers (Greeks, IV, confidence) work exactly as before.
- **Fall back to legacy** means the flag can be flipped safely; if batch
  scoring fails for any reason, old path runs unchanged.

## Cold-Start: Temporal Features Need History

`temp_cusum_neg_30_gamma_mean` requires ~30 days of prior daily means.
At first deploy, you have ZERO history → feature defaults to 0.0 →
scores degrade silently.

**Fix: auto-bootstrap from the training cache** on first call.

```python
# src/options/chain_history.py
def load_recent_history(days=50) -> pd.DataFrame:
    if not HISTORY_PARQUET.exists():
        bootstrap_from_training_cache()  # seed from training parquet
    return _read_last_n_days(days)

def append_today_rows(candidates, underlying_price):
    # After each scoring call, append today's raw rows to history.
    # Dedup by (as_of_date, is_call, abs_delta, dte, moneyness).
    ...
```

Key insight: the training parquet already has months of history in the
exact columns the production extractor needs. Don't build a separate
history collection job — **seed from the training cache** and append
going forward.

## Calendar vs Trading Days Trap

Lookback of "30 days" is ambiguous:
- `timedelta(days=30)` — 30 calendar days → only ~22 trading days in US markets
- 30 trading days → ~42 calendar days

A 30-day cusum NEEDS 30 trading days to compute. Use `lookback=50` calendar
days to guarantee 30+ trading days after weekends/holidays.

## Feature Flag Pattern

Ship behind an env var with legacy path as default:

```python
import os
FEATURE_ENABLED: bool = os.environ.get("TT_ML_WAVE7", "0").lower() in {"1","true","yes"}
```

Benefits:
- Operators can flip it live without a redeploy
- Legacy path stays active during validation window
- Failure in new path doesn't block old orders (try/except fallback)

## Anti-patterns

- Computing cross-sectional features on a filtered subset (calls-only,
  ATM-only) — the stats change meaning. Always compute on the full daily
  chain that the model was trained on.
- Calling the ML model N times in the candidate loop when you could call
  it once on a batch. XGB `predict_proba` has per-call overhead.
- Not persisting today's rows after scoring — tomorrow's temporal features
  will regress back to zero.
- Trusting "today only" to populate temporal features. Always auto-seed
  from training cache on first call.
- Missing fallback to the legacy scorer — a single extraction bug
  silently drops all probabilities to NaN.

## When to Use

**Triggers:**
- Deploying a cross-sectional or temporal ML model (ranks, percentiles,
  rolling stats, distributional features) into a per-candidate scoring loop.
- Adapter layer between a research pipeline (DataFrame-in, DataFrame-out)
  and a production pipeline (Candidate-in, Result-out).
- Any time a model needs "context" from sibling records at scoring time
  — not just the record being scored.
- Building a `score_ranking(...) → {id: prob}` function that a per-item
  loop can query.
