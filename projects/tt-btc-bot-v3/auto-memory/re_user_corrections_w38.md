---
name: User corrections during Phase 38 synthesis review
description: Critical corrections to RE assumptions from user review of PRE_SYNTHESIS_ASSUMPTIONS.md (2026-03-26)
type: project
---

Key corrections applied during Phase 38 pre-synthesis assumptions review:

**True Trend signals**: Track CCI3 ONLY — there is NO CCI70 component in pullback or cross signals. The Long Pullback/Short Pullback/Bullish Cross/Bearish Cross formulas that included CCI70 conditions were wrong.
**Why:** Agent fabricated CCI70 involvement in True Trend signals. True Trend just tracks CCI3.
**How to apply:** Never include CCI70 in True Trend signal formulas. Re-investigate actual signal definitions.

**ATR = RMA(14)** not RMA(25). Previous MEMORY.md entry was wrong.
**Why:** User direct correction.
**How to apply:** All ATR stop formulas use ATR14, not ATR25.

**Long stops have ABCD states** — more complex than the 2-phase model (entry*0.96 then from*0.994). Full state machine is in the Pine scripts.
**Why:** User says "there's the ABCD states for longs. there's more to it. its written out in the pines."
**How to apply:** Read Pine scripts for full long stop state machine. Don't assume simple 2-phase model.

**Short stops ratchet down only** — shorts don't oscillate between states like longs. They ratchet in larger jumps. Must RE short stops separately from longs.
**Why:** User direct correction.
**How to apply:** Model short stops as monotonic ratchet, not oscillating state machine.

**Dev line crossing zero IS an entry mechanism** — Hey_you said to expect entries NEAR dev line zero-cross. D201 "dev cross debunked" meant long/short dev lines crossing EACH OTHER (that's debunked). Dev line crossing zero is valid.
**Why:** User clarified D201 was about dev-dev cross, not dev-zero cross.
**How to apply:** close crossing dev line zero = valid entry signal. Dev lines crossing each other = debunked.

**KTF short model using CCI3 debunked** — CCI3 is PB mechanism ONLY, not a KTF short blocking input.
**Why:** User says CCI3 is never a formula component outside pullback detection.
**How to apply:** Don't use CCI3 as input to any KTF model.

**KTF is BOTH** dev-line Kalman + separate entry blocker — two distinct mechanisms sharing the Kalman concept. KTF may also affect exits (needs investigation).

**ST1**: None of the ST1 claims (StochRSI params, shared K/D with ST2, always-active) are confirmed. All derived from spec analysis only.

**ST2 "internalized"**: Red herring. V4 still has a toggle. Users manually toggled in V2, that hurt V4 performance so they stopped. Nothing was internalized.

**SDC IIR input**: Likely SMMA85 (not CLOSE as spec says).

**LDC base**: SMA(38) confirmed, not SMA(37). CCI333 unlikely as LDC input.
