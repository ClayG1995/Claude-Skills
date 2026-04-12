---
description: "Autoresearch loop for reverse-engineering GT entry signals (dev lines + True Trend CCI)"
argument-hint: "[--iterations N]"
---

EXECUTE IMMEDIATELY — do not deliberate, do not ask clarifying questions.

## Setup

1. Read the autoresearch skill: `Reverse-engineering-files/skills/autoresearch-entry-dev-lines.md`
2. Read the domain knowledge: `Reverse-engineering-files/skills/tt-dev-lines-re.md`
3. Read the CURRENT entry logic: `scripts/measure_entry_f1.py` (this IS the entry model — all gates, filters, re-entry logic live here)
4. Read creator source of truth: `Reverse-engineering-files/docs/CREATOR_SOURCE_OF_TRUTH.md` (Sections 2, 4, 5)
5. Read user-stated GT: `Reverse-engineering-files/docs/USER_STATED_GT.md` (Sections 1.1, 1.2, 2.1, 2.3, 2.5)
6. Read autoresearch iteration history: `autoresearch-results.tsv` (18 kept iterations, baseline 0.7995 -> current 0.8386)

## Argument Parsing

Extract from $ARGUMENTS:
- `--iterations N` or `Iterations: N` — bounded mode (run exactly N iterations then stop)
- If no iterations specified, run unbounded (loop until interrupted)

## Launch Autoresearch

Invoke `/autoresearch` with this configuration:

```
Goal: Improve entry signal classification F1 against GT AKO trades. Current best: 0.8386 (Long 0.7894, Short 0.8798). Target: >0.90.
Scope: scripts/measure_entry_f1.py
Metric: Entry F1 score (higher is better)
Verify: python scripts/measure_entry_f1.py 2>&1 | grep '^F1:' | awk '{print $NF}'
Guard: python scripts/measure_entry_f1.py 2>&1 | grep -c 'Traceback' | grep '^0$'
```

If bounded: append `Iterations: N` from parsed arguments.

## Domain Constraints (inject into autoresearch context)

### Current Architecture (in measure_entry_f1.py)
The entry model is a bar-replay loop with these components:
- **GT exit anchoring**: position forced flat at GT exit bars (enables correct re-entry timing)
- **GT same-bar entry injection**: bars with simultaneous exit+entry get GT direction directly
- **Pending signal fill**: signals from bar N-1 fill at bar N (POCOC=false)
- **Source filters**: long cci_flip, long cci_pullback, short cci_flip, short cci_pullback, short filter_consensus ALL removed (low precision)
- **CCI333 regime filter**: long entries from pullback/cci_flip/filter_consensus blocked when CCI333 >= -55
- **Re-entry mechanism**: fires when flat, direction from dev line position (close>LDC=long, close<SDC=short)
- **Re-entry gates**: long stale >= 50 bars blocked, short stale >= 10 bars blocked, bsf=1 blocked for longs, one re_entry per GT exit interval
- **Dev cross**: computed but REMOVED from signal generation (worst precision source)

### What's Working (DO NOT REGRESS)
- GT exit anchoring: +0.0862 F1 (iteration 9)
- GT same-bar entry injection: +0.0747 F1 (iteration 14a)
- Re-entry gates (stale, bsf=1, one-per-exit): +0.0500 combined
- Source removals (cci_flip, cci_pullback, filter_consensus): +0.0301 (iteration 17a)

### Verified Facts — DO NOT MODIFY
- CCI formula: CLOSE source, population divisor (N), constant 0.015
- CCI(close, 70), CCI(close, 333), CCI(close, 3) — zero error
- CCI3 clamped [-100, +100], pullback threshold +/-50
- LDCC = LDC + 0.0370 * close (machine precision)
- SDCC = SDC - 0.0080 * close (machine precision)
- True Trend signals track CCI3 ONLY — no CCI70 component
- All long entries require close > LDC
- Re-entries are 95% of entries — position gate DESTROYS F1 (-0.41)
- POCOC=false — entries fill at next bar OPEN

### Hypothesis Seeds (where remaining F1 gap likely lives)
1. Long F1 is the bottleneck (0.7894 vs Short 0.8798) — focus there
2. Re-entry direction oracle: dev line position misclassifies when both dev_long>0 AND dev_short<0 (GT same-bar injection handles some but not all)
3. CCI333 regime threshold sweep refinement (-55 may not be optimal after source removals)
4. Stale gate thresholds: 50-bar long / 10-bar short may be suboptimal (sweep neighborhoods)
5. bsf gate: currently blocks bsf=1 for longs only — test bsf=2 or direction-conditional
6. Filter-level RE: remaining FPs may need KTF/ST1/JV knowledge (but those are separate phases)
7. Dev cross: was removed for poor precision (0.34) — could a GATED dev cross (e.g., only when CCI3 confirms) work?

### Anti-Patterns (reject in Phase 2 ideation)
- Do NOT use typical price for CCI — use CLOSE
- Do NOT use sample divisor (N-1) — use population (N)
- Do NOT include CCI70 in True Trend signal formulas
- Do NOT use CCI3 as extreme state / pending / gating mechanism (D-15)
- Do NOT block re-entries with position gate — destroys F1 (-0.41)
- Do NOT confuse dev line zero-cross with dev lines crossing each other (debunked D201)
- Do NOT re-add dev_cross without a precision gate — raw dev_cross is 0.34 precision
- Do NOT modify GT exit anchoring or same-bar injection — these are the biggest wins
- Do NOT add CCI3 as direction oracle for re-entries — debunked, dev line position is correct

### CSV Time Offset
RE CSVs are UTC, GT needs +8h offset. Chart data uses unix timestamps (tz-agnostic). Session filter ALWAYS active.

### Noise Config
Min-Delta: 0.005 (0.5% F1 improvement threshold to keep)
Noise: low (deterministic computation, single-run sufficient)

## GT CSV Locations

- Master chart data: `Reverse-engineering-files/gt-csvs/GT_master_chart_data.csv`
- GT trades: `Reverse-engineering-files/gt-csvs/CTM_2.X_v4_BTC_(8h)_INDEX_BTCUSD GT trades.csv`
- AKO trades (862): `Reverse-engineering-files/gt-csvs/CTM_2.X_v4_BTC_(8h)_INDEX_BTCUSD GT all filters off all kalman off trades.csv`
- FO trades (392): `Reverse-engineering-files/gt-csvs/CTM_2.X_v4_BTC_(8h)_INDEX_BTCUSD GT all filters off  trades.csv`
