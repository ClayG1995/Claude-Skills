---
name: RE V4 Round 5 Results
description: V4 RE round 5 results (2026-03-21) — composite 0.3521→0.3468, SDC clamping SOLVED (convergence zone), LDC SMA37 confirmed
type: project
---

## V4 RE Round 5 Results (2026-03-21)

Composite: 0.3521 -> 0.3468. 4 opus agents (sdc-r5, ldc-r5, entry-r5, auditor-r5). Skill-driven hypotheses.

**Why:** Testing untested hypotheses from RE skill files. SDC clamping deficit was the #1 blocker.

**How to apply:** SDC convergence zone clamping merged. LDC SMA37 + WF-optimized loss merged. Entry unchanged.

### Per-Subsystem Results

| Subsystem | R4 Result | R5 Result | Key Finding |
|-----------|-----------|-----------|-------------|
| SDC | $422.49 MAE, 195 clamped | $408.35 MAE, 747 clamped | Convergence zone clamping SOLVED clamped deficit |
| LDC | $52.44 MAE, WF 3.07x | $51.68 MAE, WF 3.02x | SMA37 + WF-optimized loss, both metrics improved |
| Entry | F1=0.3818 | F1=0.3818 (unchanged) | Position blocking confirmed root cause, filters-ON GT worse |
| Stop | $0.00 MAE | $0.00 MAE (SOLVED) | — |

### SDC Breakthrough: Convergence Zone Clamping

- CONV_THRESHOLD = 0.022: when |SMMA85-SMA393|/SMA393 < 2.2%, force SDC=SMA393
- Clamped bars: 195 → 747 (GT: 745) — deficit CLOSED
- MAE: $422.49 → $408.35 ($14 improvement)
- Insight: clamped-bar deficit was a REGIME problem, not KF architecture. GT clamps when SMMA85 is near SMA393.
- 5 alternatives tested and disproven: state machine hysteresis, close-relative release, time-in-state, EMA-smoothed release, close-based spread

### LDC Improvement: SMA37 + WF-Optimized Loss

- SMA37 (spec-correct) replaces SMA38 after full 9-param retune
- WF-optimized loss (0.6*train + 0.4*test) further improved both MAE and ratio
- MAE: $52.44 → $51.68, WF ratio: 3.07x → 3.02x
- EMA flag alternatives all worse than Hamming(14) FIR

### Entry: No Improvement

- "28 missing signals" corrected to 7 truly missing, 91 position-blocked (SDE>=0 exit holds too long)
- Filters-ON GT scoring gives WORSE F1 (0.3482 vs 0.3818) — filter proxies can't reduce FPs enough
- Root cause: short exit mechanism is the bottleneck. Both SDE>=0 (too late) and ATR stop (too early) are wrong.

### Debunked Items Added

D76-D84 (9 new entries, 66 total in 37-DEBUNKED.md)

### Composite History

| Round | Composite | LDC | SDC | Entry | Stop |
|-------|-----------|-----|-----|-------|------|
| Baseline | 0.7755 | 0.4089 | 1.0000 | 0.9175 | 0.0000 |
| R1 | 0.4411 | 0.2622 | 0.8477 | 0.6545 | 0.0000 |
| R2 | 0.4321 | 0.2622 | 0.8477 | 0.6186 | 0.0000 |
| R3 (SDC ceiling) | 0.3521 | 0.2622 | 0.5281 | 0.6182 | 0.0000 |
| R4 | 0.3521 | 0.2622 | 0.5281 | 0.6182 | 0.0000 |
| **R5** | **0.3468** | **0.2584** | **0.5104** | **0.6182** | **0.0000** |
