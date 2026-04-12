# Architect Review Before TDD Execution

**Extracted:** 2026-02-13
**Context:** Multi-agent workflows where plan files drive TDD agent code generation

## Problem
TDD agents build code from plan specifications. If the plan contains incorrect assumptions about the existing codebase (wrong function names, non-existent APIs, incorrect file paths, missing serialization methods), the TDD agent builds on a broken foundation. Fixing these after implementation requires rewriting large sections.

In one session, architect agents caught 15+ critical corrections across 3 plans:
- Function `compute_metrics()` doesn't exist (actual: `compute_summary_metrics()`)
- `BacktestResult.trades` are raw fills requiring `pair_trades()` before metrics
- Static files at `static/js/` not `static/tt_dashboard/js/`
- `BacktestConfig` has NO indicator parameter fields (plan assumed they existed)
- `IndicatorSnapshot` has no JSON serialization (needs `dataclasses.asdict()`)
- OctoBot has no API for evaluator discovery (need provider pattern)
- `sys.path` parent depth differs between plugin `__init__.py` (parents[6]) and websocket (parents[5])

## Solution
Before spawning TDD agents, spawn architect agents that:
1. Read the plan file
2. Read every source file the plan references
3. Verify function signatures, class attributes, import paths, and data flow
4. Return a structured correction list (CRITICAL / HIGH severity)

Then pass corrections to TDD agents as additional context.

Workflow: `Explorer → Architect → TDD → Audit → Fix`

Architect prompt template:
```
Review plan {X} against the ACTUAL codebase.
For each task, verify:
- Referenced functions exist with correct signatures
- Referenced classes have the expected attributes
- File paths match project conventions
- Data flow assumptions are correct
- Import paths resolve correctly
Return: Numbered correction list with severity (CRITICAL/HIGH)
```

## When to Use
- Any multi-agent workflow where plans drive code generation
- When plans reference existing codebase APIs/functions
- When plans were written by a planner agent (not hand-written by developer)
- Before spawning expensive TDD agents that will write 50+ tests
