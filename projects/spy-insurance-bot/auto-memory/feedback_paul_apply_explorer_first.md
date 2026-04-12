---
name: paul:apply — dispatch Explorer first for multi-task plans
description: When executing a /paul:apply plan with 3+ tasks spanning backend+frontend, dispatch a single Explore agent upfront with a context-gathering prompt covering all tasks before reading files directly
type: feedback
originSessionId: d4c69472-7bfe-4939-bdbb-4b41ce459a29
---
On /paul:apply, before reading files serially to gather context, dispatch ONE Explore subagent with a consolidated prompt covering all tasks (backend wiring, frontend store shape, component layout, test patterns, grep queries). Agent returns a concise report; main thread then edits efficiently without bloating its own context.

**Why:** User called out inefficiency during 11-06 execution — I was reading 7+ files one at a time (live.py, circuit_breaker.py, formatter.py, scheduler.py, massive_adapter.py, test_live_status_system_state_contract.py, conftest.py) to gather context before any edits. Explorer agent does this in parallel and returns ≤400-word report, keeping main context lean for the actual edits.

**How to apply:**
- Trigger: /paul:apply with a plan that has ≥3 tasks OR spans backend+frontend OR lists ≥5 files in `files_modified`
- Before any Read calls beyond the PLAN.md itself, dispatch Explore with:
  - List of files to inspect + verbatim snippet requirements
  - Specific grep patterns
  - Structured return format (numbered sections)
  - ≤400 word response cap
- Main thread reads the report, then goes straight into Edit/Write for the RED test without re-reading files
- For single-task or small plans (1-2 files), skip the Explorer — direct Reads are faster

Exception: still read PLAN.md and STATE.md directly since those guide what the Explorer needs.
