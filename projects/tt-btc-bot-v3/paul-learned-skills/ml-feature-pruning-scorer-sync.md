# ML Feature Pruning Must Sync Training ↔ Inference

**Extracted:** 2026-04-10
**Context:** When SHAP-pruning features from an ML training pipeline that shares a feature list with a live inference scorer

## Problem

Pruning features at training time (e.g., removing 15 of 38 SHAP-flagged low-importance features) creates a model with `scaler.n_features_in_ = 23`. But the inference scorer still references the full 38-feature `OPTIONS_ML_FEATURE_NAMES` list, causing:

1. `load_ml_models()` rejects the model: `Scaler feature mismatch: expected 38, got 23`
2. Model silently falls back to neutral probability (0.5)
3. No error visible in the UI — just "ML: 50" which looks like it's working

## Solution

Define `PRUNED_FEATURES` and `ACTIVE_ML_FEATURE_NAMES` in the scorer module (not just the training script):

```python
# In ml_scorer.py
PRUNED_FEATURES: set[str] = {"gamma", "spread_pct", ...}
ACTIVE_ML_FEATURE_NAMES = [f for f in OPTIONS_ML_FEATURE_NAMES if f not in PRUNED_FEATURES]
```

Then update THREE places:
1. **Feature count validation** in `load_ml_models()` — accept both full and pruned counts
2. **Feature vector construction** in `score_ml()` — use active features matching scaler's count
3. **Training script** — must use the same `PRUNED_FEATURES` set

## When to Use

- Adding SHAP-based feature pruning to any ML pipeline
- Changing feature count between training and deployed model
- Any time `PRUNED_FEATURES` or feature selection is modified
- After seeing "Scaler feature mismatch" or ML score stuck at 0.5/neutral
