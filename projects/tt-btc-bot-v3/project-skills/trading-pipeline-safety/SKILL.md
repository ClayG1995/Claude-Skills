# Trading Pipeline Safety (Project-Specific)

## Problem

This trading system has domain-specific failure modes that general coding skills don't catch: instrument price confusion (BTC vs IBIT), train-inference distribution mismatches in ML models, silent fallbacks that mask broken predictions, and calibration constants that drift from their instrument's actual characteristics.

## When to Read

- Modifying the ML training pipeline (Options KNN or Dev Lines GB/RF)
- Changing Black-Scholes or Greeks calculations
- Modifying stop loss logic or formulas
- Adding/removing ML features
- Changing indicator parameters or thresholds
- Wiring data between different instruments (BTC, IBIT)

## Invariants

### Instrument Price Domains

1. **BTC spot price**: ~$20K-$200K (Bitstamp/TastyTrade)
2. **IBIT ETF price**: ~$30-$80 (NYSE)
3. **IBIT option strike prices**: ~$30-$80
4. **NEVER pass BTC price where IBIT price is expected** (or vice versa)
5. Add magnitude guards: `assert 10 < ibit_price < 500`

### ML Feature Integrity

6. **Options KNN: 12 features** (`src/options/ml_scorer.py:53-66`)
   - 2 features are DEAD during training: `iv_hv_spread` (always 0.0), `knn_containment` (always 0.5)
   - 2 features use ESTIMATES: `open_interest_log`, `spread_pct` (volume-based proxies, not real data)
   - **4 of 12 features (33%) have train-inference mismatch**

7. **Dev Lines GB/RF: 20 features** (`src/strategy/indicators/dev_lines_ml_predictor.py:41-68`)
   - `KF_Acceleration` at indices 2 AND 15 intentionally (matches training pipeline)
   - Feature order is sacred — reordering breaks predictions
   - No automated retraining pipeline exists

8. **Both systems define `ML_FEATURE_NAMES`** — naming collision. Always qualify:
   - `from src.options.ml_scorer import ML_FEATURE_NAMES as OPTIONS_ML_FEATURES`
   - `from src.strategy.indicators.dev_lines_ml_predictor import ML_FEATURE_NAMES as DEVLINES_ML_FEATURES`

### ML Silent Fallback Prevention

9. **NaN→0 replacement corrupts predictions** (`dev_lines_ml_predictor.py:372`)
   - Zero is a meaningful value for momentum features (KF_Velocity=0 = no momentum)
   - If >50% of features are NaN, skip prediction and use explicit fallback
   - Log NaN count per bar: never silently replace

10. **Model disabled/missing → score=0.5** (`ml_scorer.py:24-26`)
    - Neutral score means ALL options pass the ML gate
    - This should be a WARNING, not silent

11. **ML failure → Hull MA fallback** (`indicator_step.py:90-93`)
    - Correct fallback, but must log clearly: "ML prediction failed, using Hull MA"
    - Count consecutive fallbacks — alert if >5 in a row

### Stop Loss Architecture (Non-Negotiable)

12. **Active Stop**: ANY price touching stop = instant exit (intrabar via Quote events)
13. **ATR Stop**: Bar must CLOSE on the other side (bar-level check only)
14. **Stop formulas verified 1541/1541 bars** — do NOT change without full re-verification
15. **Long Active Stop**: set=0 → `entry_open * 0.96`; set=1 → `from_long * 0.994`
16. **Short Active Stop**: set=0 → `from_short * 1.045`; set=1 → `from_short * 1.013`
17. **Short ATR Stop**: `min(C+1.6*ATR25, pC+1.6*pATR25, pC*1.045)` entry; ratchet on continuation
18. **Intrabar stop exits NEVER blocked by circuit breaker**

### Calibration Constants

19. **IV Gaussian peak**: `0.55` with sigma `0.30` (IBIT median IV, Nov 2024-Feb 2026)
20. **CCI pullback threshold**: `0.3` (30% retracement per ConquerTrades PDF)
21. **ATR period**: 25 (Wilder's RMA, NOT SMA)
22. **TT BTC CCI length**: 332 (NOT 14 despite Pine Script comment saying "CCI14")
23. **Warmup**: 342 bars (333-period CCI + 9-bar buffer) — NON-NEGOTIABLE

### Parity Rules

24. **CCI source**: CLOSE (not typical price `(H+L+C)/3`)
25. **Mean deviation**: population divisor (N), not sample (N-1)
26. **ATR**: Wilder's RMA, not SMA
27. **Hull MA**: `math.round()` for halfLen/sqrtLen
28. **Tolerance**: 0.01 for CCI, 0.1 for deviation lines

## Anti-Patterns

```python
# BAD: BTC price passed as IBIT underlying
evaluate_at_bar(underlying_price=btc_bar.close)  # $90,000 → nonsensical Greeks

# GOOD: Explicit IBIT price lookup
ibit_price = ibit_cache.get_close(bar_date)
assert 10 < ibit_price < 500, f"IBIT price out of range: {ibit_price}"
evaluate_at_bar(underlying_price=ibit_price)
```

```python
# BAD: Silent NaN replacement
feature_matrix = np.nan_to_num(feature_matrix, nan=0.0)

# GOOD: NaN-aware prediction
nan_count = np.isnan(feature_matrix).sum()
if nan_count > len(ML_FEATURE_NAMES) * 0.5:
    logger.warning("Bar %s: %d/%d features NaN, skipping ML", bar_time, nan_count, len(ML_FEATURE_NAMES))
    return hull_ma_fallback(close_series)
feature_matrix = np.nan_to_num(feature_matrix, nan=0.0)
logger.debug("Bar %s: replaced %d NaN features with 0", bar_time, nan_count)
```

```python
# BAD: Two ML_FEATURE_NAMES in scope
from src.options.ml_scorer import ML_FEATURE_NAMES          # 12 options features
from src.strategy.indicators.dev_lines_ml_predictor import ML_FEATURE_NAMES  # Shadows!

# GOOD: Qualified imports
from src.options.ml_scorer import ML_FEATURE_NAMES as OPTIONS_ML_FEATURES
from src.strategy.indicators.dev_lines_ml_predictor import ML_FEATURE_NAMES as DEVLINES_ML_FEATURES
```

## Quality Gate Requirements

| Metric | Threshold | Action on Failure |
|--------|-----------|------------------|
| ROC-AUC | >= 0.60 | Do NOT deploy. Retrain with more/better data. |
| Precision | >= 0.50 | Do NOT deploy. Review feature quality. |
| `force_deploy` | Should be `False` in production | Audit trail required if overridden. |
| Training data date range | After IBIT inception (2024-11-19) | Reject pre-IBIT data entirely. |
| Feature NaN rate | < 50% per bar | Skip prediction, use fallback. |

## Checklist

- [ ] Instrument price domain verified (BTC vs IBIT) with magnitude guards
- [ ] ML features match exact order in `ML_FEATURE_NAMES` (don't reorder)
- [ ] Train-inference feature distribution validated (no dead/estimated features without documentation)
- [ ] NaN handling logged, not silent; threshold check before prediction
- [ ] Model quality gates enforced (no `force_deploy` without audit trail)
- [ ] Stop loss formulas unchanged (or re-verified against 1541-bar reference)
- [ ] Calibration constants cite source and instrument
- [ ] Parity rules maintained (CCI source=CLOSE, population divisor, Wilder RMA)
- [ ] 342-bar warmup maintained in any new pipeline
