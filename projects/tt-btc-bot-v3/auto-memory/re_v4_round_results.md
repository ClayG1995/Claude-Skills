---
name: RE V4 Round Results
description: V4 reverse-engineering round results (2026-03-21) — composite 0.7755→0.4411, key findings per subsystem
type: project
---

## V4 RE Round Results (2026-03-21)

Composite: 0.7755 → 0.4411 (43% improvement). 20 bounded iterations (5 per executor).

**Why:** Closing the +155k% vs +234k% overall performance gap by reverse-engineering the closed-source GT v4 Pine strategy.

**How to apply:** These findings define the current best formulas in `Reverse-engineering-files/re_*.py`. Future iterations should build on these, not restart. SDC is the dominant bottleneck.

### Per-Subsystem Results

| Subsystem | Baseline | Final | Key Finding |
|-----------|----------|-------|-------------|
| LDC | $81.77 MAE | $52.44 MAE | SMA38×1.004 scale, ATR(200), EMA18 spread, negative A_FV |
| SDC | $511.23 MAE | $423.85 MAE | KF on SMMA85, dual-regime, 10× vel at transitions |
| Entry | F1=0.2608 | F1=0.3453 | Pending mechanism + CCI333 gate + session filter |
| Stop | $476.93 MAE | $0.00 MAE | SOLVED — verified to machine precision |

### Unsolved Bottlenecks (Priority Order)

1. **SDC clamped phase**: GT has 778 clamped bars, we get 220. Next hypothesis: seed KF from SMMA85 (not SMA393) at bull→bear transition.
2. **Entry Kalman gate**: Discord DC2 confirms Kalman acts as independent entry GATE (delays entries by ~7 bars). This is a SEPARATE Kalman not on charts or in CSVs. Entry stack = CCI + dev lines + filters + hidden Kalman gate.
3. **LDC bull-run regime**: Worst errors ($2k-4k) occur in flag=1 regime (CCI333<0 AND close>SMA38). GT likely uses different mechanism here.

### Entry Kalman Gate Hypothesis (NEW — from user)

- Kalman filter is NOT just smoothing the dev line MAs
- It acts as an independent ENTRY GATE that delays/prevents entries
- "Switching Kalman off activates a long 7 bars earlier" (DC2)
- This hidden Kalman gate could explain the 4-10 bar timing offset between our signals and GT entries
- May also explain why GT has 254 longs vs our 269-305 predictions (Kalman suppresses rapid-fire entries)
- NOT in any CSV or drawn on any chart — purely internal to the closed-source strategy

### CSV Timezone Convention

- GT trades CSVs: TV-UTC (entries at h8, h16; blocked at h0)
- RE trades CSVs: UTC-8 (entries at h0, h8; blocked at h16)
- Chart data: Unix timestamps (timezone-agnostic)
- Session filter: always active, even in "all-filters-off" mode
- 37-DEBUNKED.md has 30 items — MUST be checked before any new hypothesis
