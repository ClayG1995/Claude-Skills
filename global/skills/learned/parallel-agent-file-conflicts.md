# Parallel Agent File Conflicts

**Extracted:** 2026-02-13
**Context:** When spawning multiple Task agents in parallel that may edit the same file

## Problem
When two parallel agents both need to edit the same file (e.g., `__init__.py` for imports), one agent's edit overwrites the other's. The second agent to finish wins, and the first agent's changes are silently lost.

In this session: Wave 4 had Task 11 (MLHDBandsEvaluator) and Task 12 (GammaAsymptote + KNN evaluators), both needing to add imports to `tentacles/.../tt_indicators/__init__.py`. Task 12 overwrote Task 11's `MLHDBandsEvaluator` import.

## Solution
After parallel waves complete, always verify shared files for completeness:

1. **Identify shared files before spawning**: Any file that multiple agents need to edit (especially `__init__.py`, config files, barrel exports)
2. **Assign shared files to ONE agent**: Include all edits for shared files in a single agent's task
3. **Post-wave verification**: After all agents return, grep shared files to confirm all expected changes are present
4. **Manual reconciliation**: If conflicts detected, manually merge the missing changes

```bash
# Post-wave verification example
grep "from .ml_hd_bands_evaluator" tentacles/.../tt_indicators/__init__.py
grep "from .gamma_asymptote_evaluator" tentacles/.../tt_indicators/__init__.py
grep "from .knn_containment_evaluator" tentacles/.../tt_indicators/__init__.py
```

## When to Use
- Spawning 2+ parallel Task agents in the same wave
- Any wave where agents touch overlapping files (imports, configs, barrel files)
- Especially common with `__init__.py`, `index.ts`, package.json, or any registry file
