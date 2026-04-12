---
name: LDCC and stop loss are SEPARATE mechanisms
description: User corrected agent conflation of LDCC (deviation line) with stop loss (0.994 multiplier). They are independent — LDCC may TRIGGER stop transition but is NOT the stop level.
type: feedback
---

LDCC (Long Deviation Close Chart) and the active stop loss are TWO DIFFERENT MECHANISMS. Never set active_stop = LDCC.

- LDCC = deviation indicator line (support/resistance level)
- Active stop = stop loss formula: set_0 = entry*0.96, set_1 = from_price*0.994

**Why:** Agent incorrectly proposed `active_stop_long := math.max(active_stop_long, longDevCloseChart)` in RE-31. User corrected: "LDCC is the dev lines, the 0.994 tightening is the stop loss. they're 2 different mechanisms."

**How to apply:** The stop tightening multipliers (0.994/1.013) ARE correct and verified. The open question is what TRIGGERS the set_0→set_1 transition — close < LDCC is one hypothesis but may not be correct. Never conflate the trigger condition with the stop level formula.
