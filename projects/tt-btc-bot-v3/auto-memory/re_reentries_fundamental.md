---
name: Re-entries are FUNDAMENTAL — 95% of entries are same-direction re-entries (Wave 29 SF105)
description: Both GT and RE-40 use Pine strategy.entry() re-entries to reset entry price and stops. 95% of entries fire while already in same-direction position. Position gate DESTROYS F1 (-0.41). GT itself has 13 same-dir replacements. Wave 28's "#1 recommendation" (position gate) was WRONG.
type: project
---

**RE-ENTRIES ARE THE MECHANISM (Wave 29, confirmed by agents #5 and #7):**

- 388/409 RE-40 entries (95%) fire while already in same-direction position
- 244/392 GT FO entries (62%) are consecutive same-direction entries
- GT itself has 13 same-direction replacements in FO data
- Pine `strategy.entry()` while in position resets entry price and stops

**POSITION GATE DESTROYS F1:**
- Blocking re-entries: F1 drops from 0.44 to 0.03 (-0.41)
- This was Wave 28's "#1 expected improvement" — it was WRONG

**Why GT uses re-entries:**
- strategy.entry("Long") while already long = close old, open new at current price
- Resets stop levels (from_price updates)
- Locks in profits on profitable positions
- Refreshes position at better/worse levels

**Why:** Position gate seemed logical but re-entries are core strategy mechanics.
**How to apply:** NEVER add position gating. Allow strategy.entry() to fire on eligible bars regardless of current position. Focus on entry SIGNAL accuracy, not position state.
