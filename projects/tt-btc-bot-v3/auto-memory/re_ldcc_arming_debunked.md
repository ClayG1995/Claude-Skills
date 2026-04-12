---
name: LDCC arming state machine DEBUNKED (D168) — "ma" is just a label
description: Wave 17 proved LDCC arming/crossunder doesn't exist. "ma Xstop" = active stop hit while close < LDCC. The "ma" is a label, not a trigger.
type: project
---

The LDCC/SDCC arming state machine was DEBUNKED in Wave 17 (D168, D169).

- **"long ma Xstop"** = active stop was hit (low <= active_stop_at_price_long) while close < LDCC
- **"ma"** is a LABEL describing price state at exit time, NOT an exit trigger
- ta.crossunder(close, LDCC): 0% match rate on GT chart data
- State machine (arm when close > LDCC, fire when close < LDCC): 0% match rate
- Close < LDCC on 56.6% of bars during long positions — it's a base rate condition
- 100% of "Xstop" exits have low <= active_stop_at_price_long within $0.05

**Why:** Wave 17 ldcc-arming-re agent tested both models against GT. Neither matched. The active stop is the sole exit trigger for longs.

**How to apply:** Never re-implement LDCC arming or crossunder exits. LDCC may influence stop TRANSITIONS (set_0→set_1) but does NOT trigger exits directly. Focus entry accuracy improvements, not exit mechanisms.

**Supersedes:** re_ldcc_sdcc_exit_mechanism.md (which described the arming mechanism as confirmed — it was wrong)
