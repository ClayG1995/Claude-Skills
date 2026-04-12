---
name: KTF Pine-writable RE progress
description: KTF reverse engineering via Pine-writable features -- best scores, winning features, and key architectural findings across 3 autoresearch sessions
type: project
originSessionId: bd1747ca-21b0-49fa-a59f-ebedd30324f9
---
## Best Scores (2026-04-11)
- **COMBINED_ACC: 0.8115** (Long=0.7860, Short=0.8804) — seed=42
- **Robust mean (10 seeds): ~0.785** (Long~0.766, Short~0.854)
- Script: `scripts/re/ktf_pine_verify.py`
- Commit: 4b9c5e2

## Winning Feature Triples

**Long KTF (depth-3, CV=0.7860):**
- `sma393_ratio` (close/SMA393 -- SDC bull anchor)
- `ma_vote_long` (count of 8 MAs price is above)
- `kf_ema30_k0.30_0.10_pos` (Kalman-filtered EMA30 ratio)

**Short KTF (depth-3, CV=0.8742):**
- `kf_sma38_k0.13_0.03_pos` (slow Kalman on close/SMA38 -- LDC-like)
- `kf_sma38_k0.40_0.05_pos` (fast Kalman on close/SMA38)
- `cci333_lag1` (lagged CCI333)

## Key Architectural Findings

1. **KTF is MA-trend + CCI-momentum**, NOT exotic indicators. Cross-family search (15 families, 11k+ triples per direction) found NOTHING better than within-family MA+CCI combos.
2. **Dev-line-analogous features are the breakthrough**: SMA38 (LDC base), SMA393 (SDC bull), SMMA85 (SDC bear input) -- these known GT formulas, used as KTF features, gave the biggest improvements.
3. **Multi-MA voting** (`ma_vote_long`) improved Long from 0.7814 to 0.7860.
4. **Exotic indicators are irrelevant**: Yang-Zhang vol, Garman-Klass, Hurst exponent, Break of Structure, Tsallis q, permutation entropy, Lempel-Ziv -- all tested, none improved the model.
5. **Short KTF 0.9119** (from combined_verify with actual dev lines) used: `kf_lde_ratio(0.40, 0.05)` + `kf_cci70(0.15, 0.02)` + `cci333_lag1`. Our Pine analogue achieves 0.8742 with `kf_sma38` as proxy for `kf_lde_ratio`.

## How to apply
- Future KTF iterations should focus on MA-family features: different MA types, periods, and Kalman gain combinations
- SMA38, SMA393, SMMA85 are the anchor periods from known dev line formulas
- CCI70, CCI130, CCI333 are the relevant CCI periods
- Don't waste time on exotic/academic indicators for KTF
