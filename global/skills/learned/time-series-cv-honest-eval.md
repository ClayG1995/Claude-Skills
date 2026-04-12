# Time-Series CV — Honest Evaluation Protocols

**Extracted:** 2026-04-12
**Context:** Any ML eval where rows have a `date` / `timestamp` field and the
production use-case is forecasting (options chains, equities, crypto, sensor
data, etc.). Catches a silent AUC-inflating leak that StratifiedKFold
introduces by default.

## Problem

`StratifiedKFold(shuffle=False)` is NOT temporal. It stratifies by class
first, which re-orders rows WITHIN each class while preserving inter-class
balance. The effect: train and val folds can overlap by weeks or months.

Diagnostic signal (from a real wave 7 run):
- Fold 1 val dates: 2024-11-20 .. 2025-03-10
- Fold 1 train dates: 2025-02-26 .. 2026-03-03
- Model is trained on FUTURE data predicting the PAST.
- And same-day options appear in both train and val → chain-level leakage.

Reported leaky AUC: **0.979**. Honest GroupKFold AUC: **0.984**. Pattern
distribution across folds revealed the leak (0.96 / 0.96 / 0.99 / 0.998 / 0.98
— fold 4 suspiciously > fold 1 because fold 4 had maximum train/val overlap).

## Solution — Three Honest Splits

Each matches a different production scenario. Always run at least two.

| Split | When it matches production | Leak risk |
|---|---|---|
| `TimeSeriesSplit(n=5)` expanding | Cold-start / growing history deploy | None (strict forward) |
| `GroupKFold(n=5, groups=date)` | Retrain-daily (no same-day leak) | None (except look-ahead) |
| Chronological 80/20 holdout | Single-deploy final verification | None |

```python
from sklearn.model_selection import TimeSeriesSplit, GroupKFold

# Cold-start: training set grows each fold, val is always future
tscv = TimeSeriesSplit(n_splits=5)
for tr, va in tscv.split(X):
    ...  # val dates strictly after train dates

# Retrain-daily: val holds out whole dates, train sees other dates
groups = df["as_of_date"].astype(str).values
gkf = GroupKFold(n_splits=5)
for tr, va in gkf.split(X, y, groups):
    ...  # no date appears in both tr and va
```

## Verification Heuristic

If `leaky_KFold_AUC - GroupKFold_AUC > 0.01`, the leaky eval is inflated.
Treat the GroupKFold number as the honest OOS estimate.

If `TimeSeriesSplit_fold_1_AUC << later_folds_AUC`, you have a cold-start
problem — model needs N months of data before it works. Quote fold 5 as the
steady-state AUC, fold 1 as the worst-case deployment AUC.

## Gotchas

- `GroupKFold` doesn't guarantee balanced val sizes — first/last folds can be
  uneven. Don't compare fold-to-fold variance as a quality signal.
- `TimeSeriesSplit` train size grows; fold 1 often under-trained. Pattern of
  AUC-increasing-with-fold is expected, not a bug.
- Using `shuffle=True` on `StratifiedKFold` for time-series data is STRICTLY
  WORSE — now you're training on random future samples. Never.

## When to Use

**Triggers:**
- Writing `KFold` / `StratifiedKFold` on data with a date/timestamp column.
- Any ML evaluation reporting AUC > 0.95 on financial / time-series data —
  almost always worth sanity-checking with GroupKFold by date.
- Before committing a model artifact to production — always re-eval under
  a honest protocol and record BOTH numbers in metadata.
- Audit: diagnosing why a model looked great in training but underperforms
  in production.

## Auto-Activation

If the task involves ML CV on data with a `date` / `as_of_date` / `timestamp`
column, read this skill before writing the eval loop.
