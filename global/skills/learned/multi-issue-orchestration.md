# Multi-Issue Orchestration with Handoff Docs

**Extracted:** 2026-02-23
**Context:** When fixing 5+ issues in parallel across a codebase using /orchestrate

## Problem
When running parallel TDD agents to fix multiple issues (C1-C10), context is lost between agent completions. The orchestrator can't remember what each agent did, and agents working on related issues may conflict.

## Solution
Mandate handoff docs for EVERY agent, group related issues into single agents, and use a phased approach:

### 1. Group related issues into single agents
```
# BAD: 10 agents for 10 issues
C1 agent, C2 agent, C3 agent, ...

# GOOD: Group by subsystem
Agent A: C1 + C4 + C5 (snapshot provider + cache invalidation -- same subsystem)
Agent B: C2 + C3 + C6 (settings propagation -- same data flow)
Agent C: C7 (BS persistence -- independent)
Agent D: C8 (sweep broadcasts -- independent)
```

### 2. Require handoff docs with specific format
Every agent writes `.planning/handoff_<topic>.md` with:
- **Changes Made** -- files and line numbers
- **Tests Added** -- table of test name → what it validates
- **Verification** -- exact pytest commands + results
- **Design Decisions** -- rationale for approach choices
- **Data Flow** -- ASCII diagram of the end-to-end flow

### 3. Phase execution
```
Phase 1: Parallel explorers (research only, no edits)
Phase 2: Parallel TDD agents (grouped by subsystem)
Phase 3: Full test suite run
Phase 4: 5-agent audit (code-reviewer, architect, quant, security-reviewer, gsd-verifier)
Phase 5: Fix audit findings, re-audit
```

### 4. Post-completion verification
After all agents complete:
1. Read ALL handoff docs
2. Run full test suite (`pytest tests/ -x -q` + `npx vitest run`)
3. Check for file conflicts between parallel agents
4. Compile consolidated status report

## When to Use
- /orchestrate with 3+ issues
- Any parallel agent wave fixing related subsystems
- Complex multi-day feature implementations
- When issues span backend + frontend boundaries
