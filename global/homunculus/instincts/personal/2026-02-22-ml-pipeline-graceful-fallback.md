---
trigger: "when integrating optional ML subpipelines into core processing"
confidence: 0.85
domain: "code-style"
created: "2026-02-22T22:37:00Z"
source: "observation"
---

# ML Subpipelines Should Degrade Gracefully Without Blocking Core

## Action
Structure optional ML subpipelines (HD Bands, KNN, etc.) to:

1. **Wrap imports in try/except**
   - ImportError on missing deps → log warning, return None
   - Pipeline continues with default/fallback values

2. **Encapsulate in private _compute_* method**
   - Called from __init__, not per-bar
   - Logs result summary (bar count, KNN status, regime)

3. **Return per-bar dict or None**
   - dict[bar_index] -> BandLevels/KNNPrediction/scalars
   - None means skip ML entirely

4. **Merge into bundles with optional chaining**
   - `if hd_dict: hd_bands = BandLevels(...)`
   - `bundle.hd_bands` can be None safely

Pattern ensures backtest/live works with or without ML; no cascading failures.

## Evidence
- `src/pipeline/precomputed.py:174-370` (_compute_hd_bands)
- Import guard: tries KNN, ML HD DSP, features extraction
  - Returns None on ImportError (model files missing)
  - Returns None on Exception during computation
- Per-bar loop builds result dict only for valid bars (skips NaN)
- Returns logged summary ("ML HD Bands computed for X bars (KNN=Y, regime=Z)")
- Bundle integration at line 337-356: stores BandLevels + KNNPrediction + scalars
- Live chart builder: checks `if bundle.hd_bands is not None` before drawing bands
