---
name: RE V4 Wave 29 Results (2026-03-26)
description: Wave 29 BREAKTHROUGH — RE-40 composite 0.5898 (+0.20). CCI3 extreme (>50/<-50) = 100% of GT entries (IS the pending state). Close>LDC is real gate (96.5%), not CCI70 (77.6%). 95% entries are re-entries — position gate DESTROYS F1. Stop score 0.8079. RE-41 written. SF103-SF109, D194-D199.
type: project
---

**Wave 29: PENDING STATE + POCOC=false ENTRY TIMING (10 agents)**

RE-40 composite: **0.5898** (+0.1968 vs RE-38's 0.3930)
- Entry F1: 0.4444 (Long 0.5173, Short 0.2857)
- Stop Score: 0.8079 (exit match 62.4%, price accuracy 99.2%)
- 178 TP, 231 FP, 214 FN

RE-41 written: 1038 lines, 53 plots.

**BREAKTHROUGH — CCI3 EXTREME = PENDING STATE (SF103/SF104):**
- 100% of GT entries have CCI3 > 50 (long) or CCI3 < -50 (short) on signal bar
- 72.4% of longs clamped at +100, 64.5% shorts at -100
- GT enters on CCI3 EXTENSION (in extreme zone), NOT pullback (drop from zone)
- "Pending" = CCI3 being at directional extreme. No separate state machine needed.
- Long Pullback = 0% on signal bar (PB fires AFTER entry when CCI3 drops)

**CLOSE > LDC IS THE REAL GATE (SF106):**
- Long: close > LDC = 96.5% (vs CCI70 > 0 = 77.6%)
- Short: close < SDC = 92.0% (vs CCI70 < 0 = 71.0%)
- CCI70 is NOT a hard gate — 22-29% of GT entries violate it
- CCI333 < 0 is a strong short-only gate (98.6%)

**RE-ENTRIES ARE FUNDAMENTAL (SF105):**
- 95% of entries are same-direction re-entries via strategy.entry()
- Position gate DESTROYS F1 (-0.41)
- GT itself has 13 same-dir replacements
- Re-entries reset entry price and stops (Pine behavior)

**59.4% NO-SIGNAL CONFIRMED (SF107):**
- Checking signal bar (T-1) instead of fill bar (T) doesn't help
- 42.9% State_only, 28.3% Entry column, 16.6% Unknown, 12.2% Cross, 0% PB
- 7% selectivity: only 7% of bars with CCI3 extreme + close>LDC become entries
- Hidden gate beyond these conditions exists

**STOP MECHANISM (SF108):**
- Gap-throughs fixed (max loss -4.73% vs GT -4.83%)
- Short exits weakest (30.6% match — ATR stop fires early)
- Long LDCC/set1 trails too loosely (31 longs exit late)

**RE-41 Changes:**
- Added CCI3 state entry (P7 catch-all) for 160 missing no-signal entries
- Relaxed CCI70 hard gate on DevPriceCross/Clamp paths
- Removed position gate (re-entries allowed)
- Kept CCI333 short gate, all stop logic, pre-placed stops

**Why:** Entry mechanism is fundamentally state-based (CCI3 extreme + close>devline). Selectivity is the #1 unsolved problem.
**How to apply:** RE-41 ready to export. Wave 30 focuses on selectivity, short accuracy, flip mechanism.
