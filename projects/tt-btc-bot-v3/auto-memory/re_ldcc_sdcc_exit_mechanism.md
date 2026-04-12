---
name: re_ldcc_sdcc_exit_mechanism
description: User-confirmed LDC/LDCC and SDC/SDCC exit — rise-above-then-fall-back through close-chart line, re-entry lockout
type: project
---

User-confirmed exit mechanism for dev line charts (2026-03-21, CORRECTED 2026-03-22):

**Long Exit (LDCC rise-then-fall):**
1. Close crosses above LDC → entry allowed
2. LDCC = LDC + 3.7% * close (just above LDC)
3. close > LDCC → **arms** the exit (price rose above the close-chart line)
4. Once armed: close < LDCC → **EXIT** (price fell back below the close-chart line)
5. After exit: **cannot re-enter until close < LDC** (re-entry lockout)
6. Before arming: ONLY hard stop can exit. No dev-line exit fires.

**Short Exit (SDCC drop-then-rise):**
1. Close crosses below SDC → entry allowed
2. SDCC = SDC - 0.8% * close (just below SDC)
3. close < SDCC → **arms** the exit (price dropped below the close-chart line)
4. Once armed: close > SDCC → **EXIT** (price rose back above the close-chart line)
5. After exit: **cannot re-enter until close > SDC** (re-entry lockout)
6. Before arming: ONLY hard/ATR stop can exit. No dev-line exit fires.

**CRITICAL (2026-03-22 — THREE corrections needed to get this right):**
- LDCC is NOT a take-profit level. It sits just above LDC.
- The exit is a REVERSAL through LDCC: price crosses above, then falls back below.
- LDCC is both the arming line AND the exit trigger. LDC is NOT the exit trigger.
- arm = `close > LDCC`, exit = `close < LDCC` (same line, opposite direction)

**Why:** Detects price that rallied past the close-chart line and then reversed. Filters out trades that never rose above LDCC (stopped out by hard stop instead).

**How to apply:**
- `var bool ldccArmed = false`, reset on entry
- Arm: `close > longDevCloseChart` while in long
- Exit: `ldccArmed and close < longDevCloseChart`
- Same pattern for SDCC with inverted directions
