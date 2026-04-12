---
name: CCI3 is NOT a directional gate — pullback timing only (User confirmed 2026-03-24)
description: User corrected Wave 25's CCI3>0 long gate. CCI3 has entries on BOTH sides of zero. CCI3 is strictly a pullback/entry-point mechanism (buy low sell high). NOT a directional hard gate.
type: feedback
---

**CCI3 > 0 long gate is WRONG** (user corrected 2026-03-24).

Wave 25 agents found "CCI3 > 0 = 100% on GT FO long signal bars (254/254)" and added `entryCci > 0` to RE-37 longEntrySignal. **User says this is incorrect** — there ARE entries with CCI3 on the opposite side of zero for entries.

**CCI3 role (user-confirmed):** Strictly an entry-point mechanism. It looks for pullbacks — the "buy low" part of "buy low, sell high." It marks good local prices to enter, NOT directional confirmation.

**Why:** The 100% finding was likely because GT FO entries in our dataset happened to all have correct CCI3 sign, but this is correlation not causation. CCI3 pullbacks can fire with CCI3 on either side of zero — what matters is the pullback pattern (returning toward zero from an extreme), not the sign.

**How to apply:**
- REMOVE `entryCci > 0` from longEntrySignal in RE-38
- REMOVE `entryCci < 0` from shortEntrySignal in RE-38 (same logic)
- CCI3 is about TIMING (when to enter), not DIRECTION (which direction to enter)
- Focus on CCI3 pullback pattern detection, not sign-based gating
- D186: CCI3 > 0 long gate debunked by user
