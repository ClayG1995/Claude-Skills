---
name: RE Agents Must Do Exhaustive Grid Searches
description: User expects agents to run extensive grid/parameter searches per iteration, not single variations. Every permutation should be tested.
type: feedback
---

RE agents must do EXHAUSTIVE parameter sweeps, not test 1 single variation per hypothesis.

**Why:** The user expects comprehensive coverage per iteration. Testing a single config wastes an iteration when grid search could find the answer definitively. The user specifically asked: "are the RE agents using grid searches, DT searches, etc.?"

**How to apply:**
- Every RE agent prompt should mandate: "sweep ALL permutations in a grid"
- Parameter sweeps: test full grid (e.g., 20x20 k0 x k1 sweep, not just 5 values)
- Thresholds: sweep with fine granularity (step 1-5 for CCI, step 0.01 for ratios)
- Decision tree / random forest classifiers: use when grid search is too large
- Bayesian optimization: use for high-dimensional parameter spaces
- Report top-N results from sweep, not just the best single result
- "Exhaustive" means: if there are 100 possible configs, test all 100
