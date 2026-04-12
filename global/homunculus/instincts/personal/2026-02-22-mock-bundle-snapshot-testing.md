---
trigger: "when unit testing indicator snapshot builders with in-memory bundles"
confidence: 0.8
domain: "testing"
created: "2026-02-22T22:37:00Z"
source: "observation"
---

# Create Mock Bundles for Snapshot Testing Without I/O

## Action
When testing indicator snapshot builders that read Parquet cache, create helper functions to:
1. Build mock `IndicatorBundle` objects with all nested indicator states
2. Patch cache read via `unittest.mock` or fixture injection
3. Bypass I/O entirely; test logic in isolation

Pattern from `tests/api/test_chart_builder_snapshot.py`:

```python
def _make_tt_cci(...) -> TTCCIState: ...
def _make_consensus(...) -> ConsensusResult: ...
def _make_bundle(**overrides) -> IndicatorBundle: ...
def _make_snapshot_with_bundles(bundle) -> dict:
    """Inject bundle into snapshot builder without I/O."""
    # Mock cache, mock PrecomputedPipeline._bundles
    # Call build_indicator_snapshot()
    # Assert snapshot dict fields
```

Test all state branches: None bundles, empty cache, post-warmup bundles, cross-pane field mappings.

## Evidence
- `tests/api/test_chart_builder_snapshot.py:25-200` (helper functions)
- 9 helper functions for building TTCCIState, TTBTCState, ConsensusResult, IndicatorBundle
- ~50 test cases covering:
  - Individual indicator field conversions (trust type conversions)
  - None bundle guards
  - _safe_float() edge cases (NaN, Inf, None)
  - Cross-pane mappings (consensus→jv_pane, St1→jv_pane)
  - Signal derivation from windowed booleans (4 cases)
- Faster than I/O-based tests; safe to add new cases
