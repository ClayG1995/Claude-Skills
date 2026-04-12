---
name: Stop MAE is downstream of entry accuracy
description: Stop MAE is a red herring — stops are computed from entry prices, so wrong entries cause wrong stops. Fix entries first, stops fix themselves.
type: feedback
---

Stop formula accuracy is NOT a separate problem to solve. Stops are computed from entry prices (e.g., `entry_price * 0.96`), so if entries are at different prices/times than GT, stops will differ by the same amount.

**Why:** User corrected Wave 17 audit-synth which prioritized "stop formula accuracy" (MAE=$1950) as #1. The stop formulas ARE correct — the MAE comes from entry divergence. Verified stop formulas: Long set=0 → `entry * 0.96`, Short set=0 → `from * 1.045`.

**How to apply:** Never prioritize stop formula debugging when entry matching is poor. Fix entry accuracy first — stop MAE will decrease as a consequence. Only investigate stops independently if entry prices match GT within $1 but stop prices still diverge.
