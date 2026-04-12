---
name: KTF Feature Analysis — AUC/MI findings
description: Per-feature AUC, mutual info, single-feature CV for KTF blocking labels. Explains why MA+CCI dominates despite many tested alternatives.
type: project
originSessionId: 2927b98f-eab1-4ee0-8ba9-aa62a3b3e4ad
---
**Date**: 2026-04-12
**Script**: `scripts/re/ktf_feature_analysis.py`
**Data**: Full feature set (1480 features) computed on GT CSVs, evaluated on Long (430 entries, 250 blocked) and Short (159 entries, 94 blocked).

## Top single-feature discriminators

### LONG (blocking)
| Feature | single-CV (DT2+entropy+mls5) | AUC | MI |
|---------|------------------------------|-----|-----|
| kf_spread_ema38_k0.20_0.10_pos | 0.7326 | 0.219 | 0.1329 |
| adapt_kf_k0.20_0.10_a10_sma38_diff | 0.7279 | 0.239 | 0.1383 |
| kf_cci130_k0.50_0.10_pos | 0.7256 | 0.242 | 0.1162 |
| smma30_ratio | 0.7209 | 0.235 | 0.0908 |
| ema100_ratio/slope | 0.7186 | 0.239 | 0.1417 |
| **ma_vote_short** (top AUC) | 0.6930 | **0.750** | 0.0972 |
| hyst_raw_cci70_on60_off90 | 0.7000 | 0.692 | 0.1011 |

### SHORT (blocking)
| Feature | single-CV | AUC | MI |
|---------|-----------|-----|-----|
| kf_sma38_k0.40_0.05_pos | 0.8302 | 0.873 | 0.2820 |
| kfdiff_sma38_k0.40_0.05 | 0.8302 | 0.871 | 0.2890 |
| **kfdiff_sma38_k0.40_0.05_lag1** (top MI) | 0.8050 | 0.866 | **0.2990** |
| kf_sma50_k0.30_0.05_pos | 0.7986 | 0.863 | 0.2662 |
| bb_pctb38 | 0.7800 | 0.845 | 0.2345 |
| ham50_ratio | 0.8117 | - | - |

## Family aggregate (LONG)
| Family | n | best_cv | mean_cv | best_mi |
|--------|---|---------|---------|---------|
| kf_spread | 4 | 0.7326 | 0.6547 | 0.1329 |
| adapt_kf | 8 | 0.7279 | 0.6549 | 0.1383 |
| kf_cci | 486 | 0.7256 | 0.5629 | 0.1518 |
| kfdiff | 22 | 0.7233 | 0.6556 | 0.1701 |
| smma30_ratio | 1 | 0.7209 | 0.7209 | 0.0908 |
| ema100 | 1 | 0.7186 | 0.7186 | 0.1417 |

## Family aggregate (SHORT)
| Family | n | best_cv | mean_cv | best_mi |
|--------|---|---------|---------|---------|
| kfdiff | 22 | 0.8302 | 0.7718 | 0.2990 |
| kf_sma | 180 | 0.8302 | 0.6564 | 0.2820 |
| ma_vote | 6 | 0.8113 | 0.6774 | 0.2472 |
| sma45_ratio | 1 | 0.8113 | 0.8113 | 0.1699 |
| cci70 | 27 | 0.8111 | 0.6603 | 0.2131 |
| adapt_kf | 8 | 0.7986 | 0.7147 | 0.2489 |
| bb_pctb | 4 | 0.7800 | 0.6951 | 0.2345 |

## Key insights

1. **MA+CCI dominance confirmed**: best single features are all MA-Kalman or kfdiff variants. Only `kf_spread_ema38` (a NEW ratio-Kalman) beats them for Long.

2. **AUC ≠ DT-CV discrepancy**: Many features (ma_vote_short AUC=0.750) have much higher AUC than depth-2 DT CV (0.6930) because they're monotonic but not easily thresholded on linear boundary.

3. **Top MI for Short is `kfdiff_sma38_k0.40_0.05_lag1`** (MI=0.2990) — higher than the current winner. Lag-1 captures a delayed signal.

4. **`bb_pctb38` is SHORT's best volatility-normalized feature** (CV=0.7800, AUC=0.845). Could enter ensemble with right partner.

5. **`ham50_ratio` (Hamming-windowed MA)** enters SHORT top-10 at CV=0.8117 — above `ma_vote` family. Supports the "KTF uses FIR/Hamming" hypothesis partially.

## Ruled-out families (tested but not in top-10)
- HMA (Hull), KAMA (Kaufman), ADX/DMI, Donchian, ROC, CMO, MACD, CCI-HLC, squeeze detector

## Weak-signal families (top-10 but not ensemble)
- Keltner (`kf_kc50` cv=0.7256), Hamming (`ham50_ratio` cv=0.8117 on Short)

## Files
- `data/cache/ktf_feat_analysis_long.csv` — 1480 features × {auc, abs_auc_gap, pearson, spearman, mi, cv_dt2}
- `data/cache/ktf_feat_analysis_short.csv` — same for short
