---
name: RE V4 Round 2 Results
description: V4 RE round 2 results (2026-03-21) — composite 0.4411→0.4321, entry CCI3 findings, LDC/SDC structural ceilings
type: project
---

## V4 RE Round 2 Results (2026-03-21)

Composite: 0.4411 -> 0.4321. 9 agents (6 sonnet executors + 3 opus auditors). Walk-forward validated.

**Why:** Continued closing the performance gap. Entry Kalman gate hypothesis tested and debunked.

**How to apply:** Entry improvement merged into re_entry.py. LDC/SDC at structural ceilings without exact Pine Q/R params.

### Per-Subsystem Results

| Subsystem | R1 Result | R2 Result | Key Finding |
|-----------|-----------|-----------|-------------|
| Entry | F1=0.3453 | F1=0.3814 | Kalman CCI3 smoother + CCI3 short gate removal |
| LDC | $52.44 MAE | $52.44 MAE (unchanged) | At hard ceiling; 7-9x train/test overfit |
| SDC | $423.85 MAE | $423.85 MAE (unchanged) | All filtered targets failed; ratio-space KF next |
| Stop | $0.00 MAE | $0.00 MAE (SOLVED) | — |

### Entry Improvements (Merged)

1. **Kalman CCI3 smoother for longs** (k0=0.2, k1=0.01): smooths rapid CCI3 flickering, Long F1 0.4474→0.4908
2. **CCI3 gate removed for shorts**: 21% of GT shorts have CCI3>=0. Short F1 0.2432→0.2719
3. Combined: AVG F1 = 0.3814, WF train=0.3294, test=0.4290, ratio=1.30x (not overfit)

### Kalman Entry Gate Hypothesis: DEBUNKED

- DC2 "switching Kalman off activates a long 7 bars earlier" = LDC Kalman in GT CSV, NOT a separate CCI3 gate
- GT LDE vs RE LDE sign agreement: 95.7% — Kalman lift is minor precision effect
- Using GT LDE actually HURTS F1 (0.3305 vs 0.3453)
- Mean CCI3 delay from Kalman: 0.19 bars (not 7)

### CCI3 Gate Finding (USER CONFIRMED)

Entries CAN fire with CCI3 on the "wrong" side of zero:
- CCI3 < 0 for longs (Kalman smoother handles this better than removing gate)
- CCI3 > 0 for shorts (gate removed entirely — 21% of GT shorts violate it)

### LDC Structural Ceiling

- Both agents independently confirmed massive overfit: 7-9x train/test ratio
- Flag architecture (CCI333<0 AND close>SMA38) is CORRECT — not the problem
- D49: GT lift = ~0.86% of SMA37 (percentage-based, stable across time)
- D50: CCI333 does NOT correlate with lift magnitude
- 13+ experiments exhaustively prove coefficient tuning has hit a hard ceiling
- Next direction: nonlinear velocity damping (kfVel saturation) or exact Pine Q/R identification

### SDC Structural Findings

- EMA(85) as KF target achieves 781 clamped bars (GT=778!) but MAE=$1999
- Back-solving: GT implicit input is 7% below close during clamped phase
- Next direction: ratio-space constant-velocity KF (pos clamped, vel keeps accumulating)

### Entry Structural Ceiling

- 82% of short FNs from position blocking (in_short=True too long)
- GT exits shorts via ATR trail/hard stop, not dev line cross
- Signal density: 4297 long signals vs 254 GT entries (17:1 ratio)
- Ceiling ~0.40 without short exit tracking fix; ~0.45 with it; ~0.60+ with phase-2 filters
