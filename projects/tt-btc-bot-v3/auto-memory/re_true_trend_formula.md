---
name: True Trend Entry Formula — FULLY REVERSE-ENGINEERED (Wave 27)
description: Complete True Trend indicator identity map. CCI3=clamp(CCI(close,3),-100,+100). Pullback=±50 cross. All signals F1>=0.979. CCI3 formula was CORRECT (0.12 corr was TZ bug).
type: project
---

**True Trend Indicator — Complete Identity Map (Wave 27, ALL verified F1>=0.979)**

| Signal | Formula | F1 |
|--------|---------|-----|
| Entry CCI | clamp(CCI(close, 3), -100, +100) | 1.000 |
| Trend CCI | CCI(close, 70) | 1.000 |
| Regime CCI | CCI(close, 333) — mislabeled "CCI 14" | 1.000 |
| Long Pullback | CCI3[1] > 50 AND CCI3 <= 50 AND CCI70 > 0 | 0.985 |
| Short Pullback | CCI3[1] < -50 AND CCI3 >= -50 AND CCI70 < 0 | 0.979 |
| Bullish Cross | CCI70[1] <= 0 AND CCI70 > 0 | 1.000 |
| Bearish Cross | CCI70[1] >= 0 AND CCI70 < 0 | 1.000 |
| Pullback levels | FIXED at ±50 (NOT dynamic) | — |

**CCI formula:** (src - SMA(src, N)) / (0.015 * MeanDev_pop(src, N)), source=close, population divisor.
**Clamping:** 18.6% of raw CCI(close,3) exceed |100|. 40.5% sit at ±100 boundary.

**Pullback state machine:**
1. ARMED when CCI3 hits clamp (±100)
2. FIRES when CCI3 crosses ±50 toward zero AND trend CCI confirms direction
3. Pullback is a READINESS FLAG — 96% of fires are NOT entries
4. CCI3 is NOT a directional gate — entries on both sides of zero (D186)

**D188: SF85 OVERTURNED** — CCI3 formula was CORRECT. The 0.12 correlation was a timezone offset artifact.

**D189:** PDF said "±80%" pullback threshold. Actual is ±50 on the clamped [-100,+100] scale.

**Entry taxonomy:** Most GT entries (~80%) occur on bars with NO active pullback or cross signal. Pullback is necessary-but-not-sufficient.

**How to apply:** Use verified formulas in RE-39+. Pullback levels are fixed constants, not dynamic.
