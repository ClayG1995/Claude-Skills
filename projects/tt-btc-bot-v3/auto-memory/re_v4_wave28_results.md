---
name: RE V4 Wave 28 Results (2026-03-24)
description: Wave 28 DEBUNKED pending+PB hypothesis. GT is state-based. 59.2% entries no signal. PB recall=32%. DevCrossUp=2% (not 42.9%). LDCC set_1 works (10.68% stale). CCI333 confirmed removed. RE-40 written (947 lines, 49 plots). SF95-SF102, D190-D193.
type: project
---

**Wave 28: Two-Stage Pending Entry Investigation (10 agents)**

RE-40 written. Projected composite: **0.30-0.35** (may regress from RE-38's 0.393 due to more FPs).

**DEBUNKED — Two-stage pending+PB (SF95):**
- No primer+PB combo F1 > 0.15 (9 clearing rules, 504+ configs)
- PB recall ceiling = 32% (SF97)
- Best all-paths union: 68.6% recall but 4.0% precision (catastrophic FP)
- Pending+PB F1=0.076 WORSE than direct CCI70+PB F1=0.082

**STATE-BASED ENTRY DISCOVERED (SF100):**
- 59.2% of GT entries have no True Trend signal on entry bar (SF98)
- GT enters when: close on correct side of dev line + trend favorable + not in position
- 84.6% long entries have close > LDC; 93.5% shorts close < SDC
- Filters (KTF, ST1, JV) are the real gatekeepers, not entry signals

**CCI3 ±100 CLAMP Universal (SF96):**
- 100% of GT entries within 7 bars of clamp (72% within 0-1 bars)
- Necessary condition, not trigger

**DevCrossUp CORRECTED (SF99):**
- Only 2% recall (5 longs) — the 42.9% was close>LDC STATE, not cross EVENT
- Dev line STATE matters, not dev line CROSS

**CCI333 Confirmed Bull/Bear REMOVED (SF101):**
- 4% coincidence with GT entries — they're primers at best, not triggers
- CCI333 < 0 short gate: 97.8% (3 exceptions near zero, keep gate)

**LDCC Set_1 CONFIRMED WORKING (SF102):**
- 77.8% of RE-38 long exits use set_1
- Max loss RE-38 = -4.19% (same as GT)
- 10.68% was stale Wave 22 data
- LDCC correlation: 0.999916

**New Discoveries:**
- D190: 34% "no signal" entries = state-based continuation
- D191: PB entries WORST WR (27.6%); "OTHER" best (45.3%)
- D192: CCI70 cross rare (6.6%) but 80% WR
- D193: KTF blocks flips disproportionately, enriches PB share

**RE-40 Changes:**
- Added: DevPriceCross, CCI3 Clamp Drop entry paths
- Removed: CCI333 Confirmed Bull/Bear as direct triggers
- Added: Differentiated stop labels (set0/set1)
- 947 lines, 49 plots (budget: 55)

**Wave 29 Proposal: "State Machine, Not Signal Machine"**
1. Position state machine (no re-entry while in position) — CRITICAL
2. Dev line STATE as entry gate (close>LDC for longs)
3. Filter accuracy (KTF, ST1)
4. Multi-path deduplication
5. Investigate 34% "no signal" entries

**Why:** Entry mechanism is state-based. Adding more trigger signals hurts (more FPs). Fix position tracking + filters.
**How to apply:** Load RE-40 in TV, export CSVs, run Wave 29 focused on state machine.
