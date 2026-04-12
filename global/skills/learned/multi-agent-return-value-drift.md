# Multi-Agent Return Value Drift

**Extracted:** 2026-04-11
**Context:** Two Claude agents modifying the same codebase concurrently

## Problem
When two agents work on the same repo (e.g., one doing Phase 7-9, another doing Phase 3.3 v8 upgrade), a function's return dict can change shape without all consumers being updated. In this case, `_compute_signal_sync()` was rewritten by Agent B to remove `vote`/`kurtosis`/`amihud`/`skew` keys, but the Slack alert code in the SAME FILE still did `pos_data["vote"]` — causing a `KeyError` at runtime.

This is invisible at import time (`python -c "from module import func"` passes) because the crash only happens when the function is called and the dict is accessed.

## Solution
After ANY function's return shape changes, grep for ALL consumers of that return value:

```bash
# Find all places that access the changed dict
grep -rn 'pos_data\[' src/api/routes/tactical.py
grep -rn '_compute_signal_sync\|pos_data' src/api/routes/tactical.py
```

Use `.get(key, default)` instead of `dict[key]` for any field that another agent might remove:

```python
# FRAGILE — crashes if key removed by another agent
pos_data["vote"]

# SAFE — graceful default
pos_data.get("vote", 0)
```

## When to Use
- When working on a codebase that another agent is also modifying
- After merging changes from another branch/agent
- When a function you consume was rewritten by someone else
- **Red flag**: `KeyError` at runtime on a dict that "should" have the key — check if the producer was modified
- **Best practice**: always use `.get()` for dict access on return values from functions that might be modified by other agents
