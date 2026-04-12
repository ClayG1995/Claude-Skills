# Dispatch Table Signature Mismatch

**Extracted:** 2026-02-13
**Context:** When a dispatch table maps strings to functions with different signatures

## Problem
A dispatch table (dict mapping names to functions) registers functions with incompatible signatures. The call site assumes a uniform signature, but some functions require extra arguments. The crash only occurs when a user selects the incompatible option — it passes all tests for the default option.

In this session: `_METRICS` dict mapped 7 distance metric names to functions. 5 take `(a, b)`, but `mahalanobis` takes `(a, b, cov_inv)` and `minkowski` takes `(a, b, p=3.0)`. The call site always passes 2 args. Selecting "mahalanobis" from OctoBot UI caused `TypeError` on every bar, permanently disabling the evaluator.

## Solution
1. **Only register functions with compatible signatures** in the dispatch table
2. **If extra-arg functions are needed**, wrap them with `functools.partial` or a lambda
3. **Add a test that calls every registered function** through the dispatch mechanism with the standard args

```python
# BAD: Incompatible signatures in dispatch table
_METRICS = {
    "euclidean": euclidean,      # (a, b) -> float
    "mahalanobis": mahalanobis,  # (a, b, cov_inv) -> float  CRASH!
}

# GOOD: Only compatible signatures, or wrap with partial
_METRICS = {
    "euclidean": euclidean,
    "canberra": canberra,
}
# Keep mahalanobis as a standalone function but don't register it
# until a proper covariance matrix computation path exists

# GOOD: Test all registered functions through dispatch
def test_all_metrics_callable_with_two_args():
    a, b = np.array([1.0, 2.0]), np.array([3.0, 4.0])
    for name in _METRICS:
        fn = get_distance_fn(name)
        result = fn(a, b)  # Must not raise
        assert isinstance(result, float)
```

## When to Use
- Any dispatch table / strategy pattern mapping strings to callables
- UI dropdowns that select algorithm variants
- Plugin systems where registered handlers must conform to an interface
