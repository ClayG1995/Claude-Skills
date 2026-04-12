---
name: KTF and True Trend Are SEPARATE Mechanisms
description: User confirmed (2026-03-22 late): KTF and True Trend are TWO independent filters that must BOTH agree to enter. True Trend = CCI stack evaluated first. KTF = 2nd half that must agree. Not one combined gate — two separate evaluations with AND logic.
type: project
---

## KTF + True Trend = Two Separate Mechanisms (User Confirmed 2026-03-22)

**Fact**: The screenshot says KTF and True Trend must agree to enter a position.

**Architecture** (user clarified):
- **True Trend** = the CCI stack. Evaluates trend direction independently.
- **KTF** = the "2nd half" — a separate Kalman filter mechanism that must ALSO agree with True Trend's direction assessment.
- They are SEPARATE mechanisms, not one combined gate.
- BOTH must agree for entry to be allowed.

**Why Wave 12 OR-blocking failed**:
- We tested "block if KTF blocks OR CCI disagrees" — this is the correct AND-to-allow logic
- It HURT bal_acc by -0.088 because our True Trend PROXY (simple CCI > 0) is wrong
- The REAL True Trend mechanism is more nuanced than CCI(70) > 0
- We need to reverse-engineer the True Trend evaluation separately FIRST
- Then test KTF AND True Trend agreement with the CORRECT True Trend proxy

**How to apply**:
- Step 1: RE the True Trend mechanism independently (what does CCI stack evaluate to?)
- Step 2: RE the KTF mechanism independently (DevKF is best so far)
- Step 3: Combine with AND logic using CORRECT proxies for both
- The problem is our True Trend proxy, NOT the composition logic
