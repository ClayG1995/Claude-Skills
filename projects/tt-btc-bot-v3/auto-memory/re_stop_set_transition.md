---
name: Stop set_0↔set_1 is a 4-state machine tied to LDCC arming (dev lines are NOT exits)
description: Wave 23 corrected. 4 states based on LDCC history. Dev lines trigger stop tightening, NOT direct exits. "ma Xstop" = MA crossed + stop moved + stop hit same bar.
type: project
---

**CORRECTED Wave 23 (2026-03-23):** Dev lines are entry mechanisms and triggers for stop set transitions, NOT exit mechanisms.

**4-STATE MACHINE (long, user-confirmed):**

| State | LDCC History | Close Position | Stop Set | Dev-Line Exit |
|-------|-------------|----------------|----------|---------------|
| A | Never above LDCC | close >= LDC | set_0 | OFF |
| B | Never above LDCC | close < LDC | set_1 | OFF |
| C | Was above LDCC | close >= LDCC | set_0 | OFF |
| D | Was above LDCC | close < LDCC | set_1 | OFF |

All states: dev-line exits OFF. Dev lines only move stops.

**"ma Xstop" decoded:** close < LDCC (MA crossed) → state D → stop tightened to 0.994*from_price → tighter stop got hit on same bar. The "ma" is a label for the co-condition, not a separate exit.

**"close long ma" (10 GT trades):** Mechanism TBD — NOT a simple LDCC exit. May involve a different trigger.

**Transitions:**
- A→B: close drops below LDC (never touched LDCC)
- B→A: close recovers above LDC
- A→C: close rises above LDCC (arming event)
- C→D: close drops below LDCC (primary path, 97.8%)
- D→C: close >= LDCC * 1.025 (overshoot revert, empirically validated)
- Initial state: close < LDC → set_1 (state B), else set_0 (state A)

**Arming:** CLOSE-based (close >= LDCC), NOT high-based. Once armed, stays armed until position ends.

**Short mechanism (W23 validated):**
- SDCC dual-role: close > SDCC → set_1, close <= SDCC → set_0
- Bal_acc 0.0000 → 0.6840 — KEEP

**Why:** User corrected: LDCC direct exit was wrong (fires every bar close<LDCC, instantly exits entries between LDC/LDCC). The set machine and exits are the same mechanism — dev lines move stops.

**How to apply:** RE-35 implements 4-state machine. No strategy.close() for dev lines. 52 plots (removed LDCC exit plot).
