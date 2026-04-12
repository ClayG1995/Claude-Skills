# PAUL Apply — Dispatch Explorer Before Direct Reads

**Extracted:** 2026-04-12
**Context:** Executing a `/paul:apply <plan-path>` where the plan has multi-task, multi-file scope

## Problem

During `/paul:apply`, the workflow's `execute_tasks` step leads to reading context files one-by-one before writing any code. For non-trivial plans (backend + frontend, multiple test files, cross-module wiring), this means 5–10 serial `Read` calls just to understand what the existing code looks like before writing the RED test. This:

- Bloats the main thread's context with source file noise that isn't needed once edits are written
- Slows execution (serial reads vs parallel exploration)
- Leaves less budget for the edits themselves and for any debugging round-trips

User explicitly called this out during Plan 11-06 execution: *"can we make this process more efficent? spawning an explorer to gather context on tasks 1-4 and give you a concise report, then you can quickly and efficently use context to solve?"*

## Solution

After reading `PLAN.md` (and, if relevant, `STATE.md`), if the plan trips any of the scope triggers below, dispatch **one** `Explore` subagent with a consolidated context-gathering prompt covering **every task in the plan**. Main thread consumes the report and proceeds straight into Edit/Write/Bash for the actual work.

### Scope triggers (any one fires)

- Plan has ≥ 3 `<task>` blocks
- Plan's `files_modified` frontmatter lists ≥ 5 files
- Plan spans backend (`src/`) AND frontend (`frontend/src/`)
- Plan requires introspecting existing fixtures, stores, or cross-module imports that aren't already in the main thread's context

### Explorer prompt checklist

Ask for, in a single structured response:

1. **Verbatim snippets** of the specific files to edit (AppShell, store interface, existing polling hook — not whole files, only the parts the main thread will touch)
2. **Grep results** for symbols the main thread needs to know already exist or don't (e.g. `grep -rn "systemState" frontend/src/`)
3. **Test precedents** — how do existing tests mock the external dependencies the new test must mock?
4. **Import-risk checks** — is there a circular import between the module being extended and what it's about to import?
5. **Directory listings** for test folders whose conventions will shape the new test's path/naming
6. **Hard cap** on response length (≤ 400 words) and a **numbered section format** so the main thread can skim it at a glance

### When to skip

- Plan has 1–2 tasks modifying 1–2 files the main thread already understands
- Main thread has just finished reading the surrounding context in the same session (e.g. resuming after a tight feedback loop)

### Still required

- Main thread must still read `PLAN.md` itself before spawning the Explorer — the Explorer needs a precise, scoped prompt, which requires understanding the plan first
- Main thread must still read `STATE.md` if the plan's `depends_on` or wave ordering is ambiguous

## Example

```text
User: /paul:apply .paul/phases/11-cascade-resilience/11-06-PLAN.md

Main thread:
  1. Reads PLAN.md
  2. Confirms required skills loaded (tdd-workflow, frontend-backend-contract-tdd,
     async-reliability-patterns)
  3. Counts: 4 tasks, 7 files in files_modified, spans src/api/ + frontend/src/
  4. Triggers fire → dispatch Explore agent with prompt:
     "Paste verbatim: AppShell.tsx, DisconnectBanner.tsx excerpt, store
      interface. Grep for 'systemState' in frontend/src/. Grep for
      '_send_alert_to_all_users' in tests/. Circular-import check between
      massive_adapter._API_CIRCUIT_BREAKER and src/api/routes/live.py.
      Return a 7-section report ≤400 words."
  5. On report return: jumps straight into writing the RED test
```

## When to Use

Activate automatically when all of these hold:

- User invokes `/paul:apply <plan-path>` (or equivalent: `/paul:next` routing to apply, `/paul:resume` into mid-plan)
- `PLAN.md` metadata or tasks match a scope trigger
- Main thread has no recent context on the files listed in `files_modified`

Do not activate for `/paul:plan`, `/paul:discuss`, or other PAUL phases — those phases have their own research tooling (e.g. `/paul:research-phase`, `/paul:discover`) and the Explorer-first pattern is specifically for the APPLY phase.
