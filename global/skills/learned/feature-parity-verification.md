# Training-to-Production Feature Parity Verification

**Extracted:** 2026-04-12
**Context:** Porting a training feature pipeline into a production inference
module. Tiny arithmetic / ordering differences silently degrade AUC from
0.98 → 0.70 with no error raised.

## Problem

Production code is written "to match the training pipeline". Without bit-level
verification, common silent bugs include:

- `np.log` vs `np.log2` (5x difference in Renyi / Shannon entropy values)
- `np.histogram(bins=10)` vs `np.histogram(bins=10, range=(vmin, vmax))`
  (automatic range picks min/max of THIS call, not the training call)
- Filter-before-broadcast vs filter-after-broadcast (see below — the big one)
- `fillna(0.0)` before vs after a transform (changes downstream stats)
- Column ordering drift when the trained model expects `feature_list.json`
  ordering but production produces alphabetical ordering
- Same filter cutoff applied to different sample rates → completely different
  smoothing behavior

These all pass unit tests ("function returns a float") but destroy model
calibration at inference.

## Solution — Two-Stage Verification

### Stage 1: Column-by-column diff against the training parquet

```python
training_bank = pd.read_parquet("path/to/training_bank.parquet")
raw_inputs = training_bank[REQUIRED_INPUT_COLS]
reextracted = my_production_extractor(raw_inputs)

for col in CHAMPION_FEATURES:
    a = reextracted[col].fillna(0.0).values
    b = training_bank[col].fillna(0.0).values
    max_diff = float(np.max(np.abs(a - b)))
    p99_diff = float(np.percentile(np.abs(a - b), 99))
    # OK: max_diff < 0.01 AND p99 == 0
    # CLOSE: p99 < 0.01 (numerical noise)
    # MISMATCH: anything larger → investigate
```

Mismatches tell you WHICH function to debug. Features with `raw` filter
matching but `bessel`/`butter` mismatching points to filter bugs, not stats.

### Stage 2: End-to-end AUC sanity

```python
scores = my_scorer(raw_inputs)
auc = roc_auc_score(y, scores)
# On training data, AUC should be ~1.0 (model has memorized samples).
# If AUC is 0.93 on training data, extraction is off.
# If AUC is 0.70, extraction is SEVERELY off (often filter or column order).
```

This is a sanity check, not a generalization test. Sub-1.0 AUC on training
data means the re-extracted features don't match what the model was fit on.

## The Big Subtle Gotcha: Filter-Before vs Filter-After Broadcast

For cross-sectional features that are COMPUTED per-date then BROADCAST to
per-row values, applying a 1D signal filter (Butterworth/Bessel/Kaiser/Kalman)
gives fundamentally different results depending on WHEN you filter:

| Path | Sample count | Butterworth c=0.10 behavior |
|---|---|---|
| Filter BEFORE broadcast | ~300 (one per date) | Heavy smoothing over months |
| Filter AFTER broadcast | ~33000 (one per row) | Near-passthrough on step function |

Both paths are "valid" but produce different features. The wave5b training
pipeline used path 2 (filter after broadcast). Switching paths silently
changes every value the model was trained on.

**Always read the exact order in the training code**, not just the function
signatures. Look for the sequence `groupby → apply → map → filter` vs
`groupby → apply → filter → map`.

## Example — The real wave7 debug trace

```
Round 1: naive extractor, no filters      → 10/14 mismatches, AUC 0.70
Round 2: added filters, applied per-date  → 10/14 mismatches, AUC 0.70
Round 3: applied filters after broadcast  → 2/14 mismatches, AUC 0.93
Round 4: fixed np.log → np.log2 in Renyi  → 0/14 mismatches, AUC 1.00
```

Each round was a 10-minute fix. Skipping stage 1 verification would have
shipped AUC 0.70 to production with no warning.

## When to Use

**Triggers:**
- Implementing a production feature extractor that shadows a research pipeline.
- SDK / library upgrades that might change numerical behavior (scipy, pandas,
  numpy, scikit-learn version bumps).
- Whenever an ML model is deployed and you want to know "does this actually
  match training" before shipping.
- Porting / rewriting feature code in another language (Python→Rust, etc).
- When training AUC looks great but early production AUC is noticeably worse.

## Anti-patterns

- Shipping a production extractor without the column-by-column diff.
- Treating "function returns a number" as verification.
- Asserting "it's the same code, should be fine" without running the test.
- Using `@approximately_equal(tol=0.1)` — too loose, hides real bugs.
  Require `max_diff < 0.01` for derived features.
