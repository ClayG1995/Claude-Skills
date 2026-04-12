# Side-Channel Contract Verification

**Extracted:** 2026-02-13
**Context:** OctoBot evaluators that communicate via side-channel attributes (getattr)

## Problem
When evaluator B reads attributes from evaluator A via `getattr(eval_a, "last_foo", None)`, there's no compile-time or import-time check that evaluator A actually sets those attributes. The `getattr` with `None` default silently returns `None`, and the evaluator permanently returns `START_PENDING_EVAL_NOTE` with no error — it just looks like "no data yet" forever.

In this session: GammaAsymptoteEvaluator read `last_hybrid_center`, `last_atr_values`, `last_direction` from MLHDBandsEvaluator — but MLHDBandsEvaluator never set them. Same for KNNContainmentEvaluator reading 5 attributes. Both evaluators were silently dead.

## Solution
For any evaluator pair with side-channel communication:

1. **Document the contract explicitly** in both producer and consumer docstrings
2. **Declare all side-channel attributes in `__init__`** of the producer
3. **Set them in the computation method** after computing the values
4. **Reset them in `_reset_side_channel()`** on failure
5. **Verify the contract in code review**: grep consumer's `getattr` calls and confirm producer sets each one

```python
# Producer (__init__)
self.last_hybrid_center: pd.Series | None = None  # For GammaAsymptoteEvaluator
self.last_atr_values: pd.Series | None = None      # For GammaAsymptoteEvaluator
self.last_direction: np.ndarray | None = None       # For GammaAsymptoteEvaluator

# Producer (compute method)
self.last_hybrid_center = hybrid_center
self.last_atr_values = atr_values
self.last_direction = direction_arr

# Producer (reset)
self.last_hybrid_center = None
self.last_atr_values = None
self.last_direction = None
```

**Verification grep:**
```bash
# Find what consumer reads
grep "getattr.*mlhd_eval" gamma_asymptote_evaluator.py
# -> last_hybrid_center, last_atr_values, last_direction

# Verify producer sets them
grep "self.last_hybrid_center\|self.last_atr_values\|self.last_direction" ml_hd_bands_evaluator.py
# Should show __init__, compute, AND reset
```

## When to Use
- Any OctoBot evaluator that reads data from a sibling evaluator
- Any pattern using `getattr(obj, "attr", None)` for inter-component communication
- During code review of new evaluators that depend on side-channel data
