---
name: CCI3 Has No Kalman Filter — is entry TIMING mechanism (pullback detector)
description: User confirmed CCI3 does NOT have a KF. CCI3 marks pullbacks (good local buy/sell prices). 100% aligned on signal bar. KTF is NOT a KF on CCI3.
type: project
---

## CCI3 Role (Wave 24 Updated)

**Fact**: CCI3 does NOT have a Kalman filter applied to it (user-confirmed 2026-03-22).
**CCI3 is the entry TIMING mechanism** — marks pullbacks, i.e., good local buy/sell prices (user-confirmed 2026-03-23).

**Wave 24 findings:**
- CCI3 > 0 for longs = 100% on SIGNAL BAR (bar before fill, POCOC=false)
- CCI3 < 0 for shorts = 100% on SIGNAL BAR
- But only ~79% on FILL bar (CCI3 can flip between signal close and entry open)
- CCI3 entries NEVER fire on CCI3 flip bar in AFO (0%) but DO in AKO (10-17%)
- KTF is NOT a KF on CCI3 (user-confirmed 2026-03-23). CCI3 alignment is downstream effect.
- KTF blocks entries where the pullback goes against the Kalman trend direction

**How to apply**:
- CCI3 is a hard gate on the SIGNAL BAR — RE must check CCI3[1] (prior bar) not CCI3[0]
- Do NOT implement KTF as Kalman(CCI3) despite statistical correlation
- The 3 known KFs: LDC KF, SDC KF, and KTF (unknown input, possibly close-LDC per Wave 24 DT analysis)
