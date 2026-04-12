---
name: KTF alternative filter hypothesis
description: KTF may use non-Kalman filters (IIR/FIR/Hamming) on volatility compression inputs (BBW, Keltner, squeeze ratio), not just dev line ratios
type: project
---

User suggested (2026-04-01) that KTF may NOT be a Kalman filter on dev lines. Alternative hypotheses:
- Volatility compression: BBW (Bollinger Band Width), Keltner Channel width, BB/KC squeeze ratio
- Momentum/delta of vol compression indicators
- IIR/FIR/Hamming/Butterworth filters instead of Kalman
- Filters may be instantiated in different order than Kalman (non-causal or different init)
- Previous RE iterations tried vol compression, band ratios, momentum of those

**Why:** The name "Kalman Trend Filter" may be misleading. The autoresearch found Kalman-filtered LDE/close position dominates at 42.8% importance, but CV accuracy plateaus at ~75-82%, suggesting the true mechanism uses different inputs or filter types.

**How to apply:** When testing KTF hypotheses, always include BBW, Keltner width, squeeze ratios, and their filtered derivatives alongside Kalman features. Test multiple filter types on each input.
