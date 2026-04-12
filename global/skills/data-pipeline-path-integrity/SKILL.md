# Data Pipeline Path Integrity

## Problem

Multi-step pipelines (FETCH→LABEL→TRAIN, ETL, import→transform→export) use file paths to pass data between steps. When paths are defined as string literals in different modules, they silently diverge: FETCH writes to `historical_snapshots.parquet`, TRAIN reads from `snapshots.parquet`. Each step works in isolation. The pipeline is completely broken at the seams.

## When to Read

- Building multi-step data pipelines (ETL, ML training, batch processing)
- Connecting output of one module to input of another
- Adding a new step to an existing pipeline
- Debugging "file not found" or "empty data" errors in pipelines
- Refactoring file storage locations

## Invariants

1. **Single source of truth for all pipeline paths**
   - Define ALL pipeline file paths in ONE config class or constants module
   - Every step imports from the same source — never define paths inline
   - Path constants live next to each other so divergence is visually obvious

   ```python
   # config/paths.py — THE source of truth
   TRAINING_DATA_DIR = Path("data/options_training")
   HISTORICAL_SNAPSHOTS = TRAINING_DATA_DIR / "historical_snapshots.parquet"
   LABELED_SNAPSHOTS = TRAINING_DATA_DIR / "labeled_snapshots.parquet"
   ```

2. **Output→Input validation at pipeline startup**
   - Before running step N, assert that step N-1's output file exists and is non-empty
   - Fail fast with a clear message: "Step TRAIN requires {path} from step FETCH, but file not found"
   - Never silently fall back to a different file

3. **File existence check after every write**
   - After writing a file, assert it exists and has expected minimum size
   - Log the path and row count: `"Wrote 161,842 rows to {path} (18.2 MB)"`
   - This catches permission errors, wrong paths, and empty writes

4. **No implicit file path inheritance across modules**
   - If module A writes a file and module B reads it, both must import the same path constant
   - NEVER have module B infer the path from a different constant or convention
   - NEVER have two constants that should be the same path but are defined separately

5. **Cache files must have freshness metadata**
   - Every cache file should have a companion `.meta.json` with creation timestamp
   - Check cache age before using: stale cache (>24h) should trigger re-fetch or warning
   - Never use `if file.exists(): return cached` without age check

6. **Pipeline dry-run mode**
   - Every pipeline should support `--dry-run` that validates all paths exist and are readable
   - Catches path divergence before spending hours on actual processing

## Anti-Patterns

```python
# BAD: Path defined in two places — silently diverges
# historical_pipeline.py
OUTPUT_PATH = "data/options_training/historical_snapshots.parquet"

# train_options_ml.py (different module)
SNAPSHOTS_PATH = "data/options_training/snapshots.parquet"  # WRONG FILE!

# GOOD: Single source of truth
# config/paths.py
HISTORICAL_SNAPSHOTS = Path("data/options_training/historical_snapshots.parquet")

# historical_pipeline.py
from config.paths import HISTORICAL_SNAPSHOTS
df.to_parquet(HISTORICAL_SNAPSHOTS)

# train_options_ml.py
from config.paths import HISTORICAL_SNAPSHOTS
df = pd.read_parquet(HISTORICAL_SNAPSHOTS)
```

```python
# BAD: No validation between steps
run_pipeline(config)        # Writes to file A
train_model(config)         # Reads from file B — silently uses stale/missing data

# GOOD: Explicit validation
run_pipeline(config)
assert HISTORICAL_SNAPSHOTS.exists(), f"FETCH output missing: {HISTORICAL_SNAPSHOTS}"
assert HISTORICAL_SNAPSHOTS.stat().st_size > 0, "FETCH output is empty"
train_model(config)  # Now guaranteed to have data
```

```python
# BAD: Cache never invalidated
if cache_path.exists():
    return pd.read_parquet(cache_path)  # Could be months old

# GOOD: Cache with age check
if cache_path.exists():
    age_hours = (time.time() - cache_path.stat().st_mtime) / 3600
    if age_hours < MAX_CACHE_AGE_HOURS:
        return pd.read_parquet(cache_path)
    logger.warning("Cache stale (%.1fh old), re-fetching", age_hours)
```

```python
# BAD: Infinite re-fetch on systematic failures
if rows_added > 0 or len(contracts) == 0:
    processed_dates.add(date)
# If contracts exist but ALL fail → date never marked → re-fetched forever

# GOOD: Mark date as processed regardless, track failures separately
processed_dates.add(date)
if rows_added == 0 and len(contracts) > 0:
    failed_dates.add(date)
    logger.warning("Date %s: %d contracts discovered, 0 rows added", date, len(contracts))
```

## Checklist

- [ ] All pipeline file paths defined in a single config module
- [ ] Every step imports paths from the same source (no inline path strings)
- [ ] Pre-step validation: assert previous step's output exists and is non-empty
- [ ] Post-write validation: assert file exists, log path + size + row count
- [ ] Cache files have age check (not just existence check)
- [ ] Pipeline supports `--dry-run` to validate all paths before execution
- [ ] No "infinite re-process" edge cases (failed items get marked as processed with failure flag)
- [ ] File path constants are co-located (not scattered across unrelated modules)

## Real-World Failures (from this project)

1. **FETCH→TRAIN file disconnect**: FETCH wrote 161K rows to `historical_snapshots.parquet`. TRAIN read from `snapshots.parquet` (different file, didn't exist). 26 hours of fetching wasted. Model trained on pre-IBIT dummy data instead.

2. **IBIT daily cache never invalidated**: `ibit_daily.parquet` created Feb 28, used for all subsequent training runs. No staleness check, no TTL. All HV calculations based on month-old data.

3. **BTC daily cache same issue**: `btc_daily.parquet` — same no-invalidation pattern. Two caches, same bug.

4. **Processed dates infinite re-fetch**: If all contracts for a date failed feature computation, date was never marked as processed. Next pipeline run re-fetched everything for that date. Systematic failures created infinite loops.

5. **`data/options_cache/` never created**: Options backtest pointed at non-existent directory. `get_chain_or_empty()` always returned empty DataFrame. Zero error message.
