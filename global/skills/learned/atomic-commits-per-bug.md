# Atomic Commits Per Orchestration

**Extracted:** 2026-03-02
**Context:** After every team orchestration sprint completes

## Problem
When an orchestration sprint finishes (all agents done, tests pass), changes sit uncommitted in the working tree. If the next orchestration or manual edit goes wrong, there's no clean revert point.

## Solution
ALWAYS commit immediately after an orchestration completes and verification passes. One commit per orchestration run — the entire sprint's work is a single atomic unit that can be reverted cleanly.

### Rule
```
orchestration complete + tests pass → commit immediately (no asking)
```

### Commit Message Format
```
<type>(<scope>): <summary of all changes in this orchestration>

- Bug/feature 1: <one-line summary>
- Bug/feature 2: <one-line summary>
- Bug/feature N: <one-line summary>

<files changed count> files, +<additions>/-<deletions>
```

### Revert Example
```bash
# If this orchestration's changes cause issues:
git revert <orchestration-commit-hash>
# Clean revert of the entire sprint
```

## When to Use
- ALWAYS after every orchestration/team sprint completes
- After verification agent confirms all tests pass
- Do NOT ask the user — just commit (per user preference)
- Each orchestration = one revertable unit of work
