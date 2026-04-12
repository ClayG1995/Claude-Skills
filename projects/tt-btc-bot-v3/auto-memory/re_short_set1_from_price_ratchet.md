---
name: Short set_1 = from_price ratchet event (NOT profit-based)
description: Wave 25 DEBUNKED profit-based ~13% trigger (D184). 10/23 trades have NEGATIVE profit at set_1 activation. Real mechanism is from_price update = set_1 (25/25=100%). Trigger for from_price update unknown.
type: project
---

**SHORT SET_1 MECHANISM CORRECTED (Wave 25, D184):**

Wave 24 hypothesis: profit-based ~13% trigger → **DEBUNKED**
- 10/23 trades with set_1 have NEGATIVE profit at first activation
- Profit range at activation: -2.82% to +19.09%
- No profit threshold achieves F1 > 0.13

**Real mechanism: from_price ratchet event**
- from_price = close on every 0→1 transition: 25/25 = 100%
- from_price CHANGE correlates with set_1: 90.9% (60/66 bars)
- Stop formula from*1.013 matches ALL set_1 bars: 44/44 = 100%
- Set_1 lasts 2-3 bars typically, then reverts or exits
- from_price goes NaN on last set_1 bar in every trade

**Unknown: what triggers from_price to UPDATE?**
- from_price stays constant for long stretches, then suddenly updates to close
- Could be SDCC-related, ATR-related, or another devline cross
- This is the remaining mystery for future waves

**How to apply:** Do NOT implement profit-based set_1. Track from_price updates in RE Pine — set_1 follows automatically when from_price changes. The trigger for from_price update is Wave 26+ priority.
