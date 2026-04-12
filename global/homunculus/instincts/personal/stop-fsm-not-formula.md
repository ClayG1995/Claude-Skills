---
id: stop-fsm-not-formula
trigger: "when working on stop loss or risk management code"
confidence: 0.9
domain: "trading"
source: "reverse-engineering"
created: "2026-02-10"
---

# Stop Losses Are State Machines, Not Formulas

## Action
Stop loss levels use a 3-state FSM (TIGHT/NORMAL/WIDE) where prices are calculated ONCE at state entry then LOCKED between transitions. Do not create continuous formulas. The sole exception is Active Short Tight (dynamic, 25% flat). ATR length is 99, NOT 25. ATR Stop Long does NOT exist.

## Evidence
- Reverse-engineered from 3,764 bars of CSV ground truth (R-squared > 0.9996)
- Decision tree analysis: 85-94% transition accuracy
- Old percentage-based constants (0.96, 1.045, 1.6) were WRONG and deleted
- Spec: `.planning/STOP_STATE_MACHINE_COMPLETE_SPECIFICATION.md`
