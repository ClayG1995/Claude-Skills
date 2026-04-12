---
name: RE V4 Wave 30 Results
description: Wave 30 entry architecture research — 50% PB debunked, CCI3 toward zero best model, RE-43 written
type: project
---

Wave 30 (2026-03-26): 8 agents, RE-43 written from RE-42 base.

**RE-42 Baseline: 0.3392** (entry F1=0.4244, exit=24.2%, stop MAE=$677)

**Key Discoveries:**
- D200: 50% retrace PB DEBUNKED — only 33.9% recall. GT enters on CCI3 EXTENSION (69.1% clamped at ±100). 100% of GT entries have CCI3 >50 (long) or <-50 (short).
- D201: Dev cross as standalone entry DEBUNKED (8.4% precision). Dev line STATE (LDE>0/SDE<0) is a GATE (98% coverage), not a trigger.
- D202: KTF is not just a gate — 149 FO entries have no AKO counterpart (Kalman-created entries via devline transformation). Pure gate ceiling F1≈0.85.
- D203: KTF optimal thresholds: vel<0.014 (long), pos>-80 (short) → F1=0.8458. Gate on ENTRY bar, not pending.
- D205: Position gate confirmed counterproductive (kills 35 TPs, 62.4% of GT entries are re-entries).

**Best Entry Model (Agent 1, F1=0.385):**
- PENDING = close > LDC (longs) / close < SDC (shorts) — NOT CCI70
- TRIGGER = CCI3 > 0 AND falling bar-over-bar (longs) / CCI3 < 0 AND rising (shorts)
- Oracle ceiling F1 = 0.416

**RE-43:** 946 lines. Pending + CCI3 toward zero + KTF gate. 50% PB as toggle (default off). KTF thresholds updated. Legacy True Trend signals plot-only.

**Projected RE-43 composite: 0.31-0.37** (flat vs RE-42 — exit/stop regressions are binding constraint, not entry model)

**Wave 31 Priority:** Exit mechanism restoration (+0.11 composite), stop MAE restoration (+0.08). Entry refinement has diminishing returns until exits/stops are fixed.

**Why:** The entry model only contributes 0.4 weight. Exit (0.3w at 24.2%) and stop MAE (0.3w, $677) are the bottlenecks. Restoring ma_Xstop exit and stop formulas would lift composite to 0.49-0.55.

**How to apply:** Next wave should focus on exit mechanism (ma_Xstop) and stop formula accuracy, not further entry tuning.
