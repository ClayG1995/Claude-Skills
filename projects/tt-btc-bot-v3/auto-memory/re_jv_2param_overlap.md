---
name: JV Filter 2-Parameter Overlap Intel
description: JV has exactly 2 user-adjustable params (bull/bear thresholds) with overlap zone where both directions allowed
type: project
---

JV filter has exactly 2 user-adjustable parameters inside the closed-source script (confirmed by developer).

**Why:** The 2 params are likely bull threshold and bear threshold. There's overlap — both bullish and bearish can be allowed simultaneously. This rules out simple binary state models and requires asymmetric thresholds.

**How to apply:**
- JV is a 3-state system: bull-only, bear-only, both-allowed (overlap zone)
- Any JV proxy must support this overlap behavior
- CCI(58) delta(6) with +25/-30 naturally creates overlap (-30 to +25 = both allowed)
- ATR ratio with 2 thresholds (e.g., >0.9 = bull, <0.85 = bear, 0.85-0.9 = both) also works
- Test all JV hypotheses for overlap capability
- D9 partially applies: if a CCI-based approach can't produce overlap, it's wrong
