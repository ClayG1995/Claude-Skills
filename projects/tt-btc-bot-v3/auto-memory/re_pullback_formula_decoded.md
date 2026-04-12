---
name: GT Pullback Formula Decoded
description: CCI3 crosses +/-50 toward zero = pullback event (99.7% match, 1575/1580). V3 only 13% overlap — wrong threshold, missing bearish reversion.
type: project
---

GT Long Pullback = (CCI3[i-1] > 50 AND CCI3[i] <= 50) OR (CCI3[i-1] < -50 AND CCI3[i] >= -50)
Short Pullback = mirrored (95.8% match)

**Why:** V3 pullback implementation (`src/strategy/indicators/tt_cci.py` ~line 172) only matches 13% of GT pullbacks due to:
1. `entry_float >= 0.0` guard — GT fires at CCI3 as low as -100
2. `h.is_bullish` requirement — GT fires regardless of CCI70
3. 70% retracement threshold — GT uses 50% (+/-50 crossing)
4. One-shot per trend — GT fires on EVERY +/-50 crossing
5. Missing bearish-extreme reversion (CCI3 crosses above -50 from below)

**How to apply:** Pullback is a CCI EVENT (fires 1580 times), not an entry trigger by itself. Only 111/1580 (7%) become actual entries. An unknown additional filter gates pullback→entry conversion. Fix V3 pullback formula first, then discover the filter.

Discovered 2026-04-04 by R5 opus agent during entry RE sprint.
