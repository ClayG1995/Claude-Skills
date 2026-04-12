# GSD Full Execution Workflow (Per Phase)

**Extracted:** 2026-02-10
**Context:** Complete agent orchestration pattern for executing a GSD phase with maximum quality assurance. Proven on Phase 5 (Strategy Entry/Exit) with 3 plans, 897 tests, 27/27 verification.

## Problem

GSD's built-in `/gsd:execute-phase` uses a single gsd-executor per plan. For production-critical phases, you want deeper exploration, architectural review, TDD enforcement, multi-perspective code review, quant verification, and documentation — all orchestrated in the right order.

## Handoff Documents (REQUIRED)

Every agent (except update-docs) MUST write a handoff document to `.planning/tmp/handoffs/`. These are the connective tissue between agents — the next agent reads the previous handoff to understand what was done and what's needed.

**Handoff directory:** `.planning/tmp/handoffs/{phase}/`

**Naming convention:** `{plan}-{stage}-{agent}.md`

Examples:
- `05-01-S1-explore.md` — Explorer findings for plan 05-01
- `05-01-S2-architect.md` — Architecture decisions for plan 05-01
- `05-01-S3-executor.md` — Build results for plan 05-01
- `05-V-code-reviewer.md` — Code review findings (phase-wide)
- `05-V-security-reviewer.md` — Security review findings (phase-wide)
- `05-V-quant.md` — Quant verification results (phase-wide)
- `05-V-gsd-verifier.md` — Goal verification results (phase-wide)
- `05-F-tdd-fix.md` — Fix stage results (phase-wide)

**Handoff format:**
```markdown
## HANDOFF: {agent} → {next-agent}

### Context
[Summary of what was done]

### Findings
[Key discoveries, decisions, or results]

### Files Modified
[List of files created/modified/deleted]

### Open Questions
[Unresolved items for next agent]

### Recommendations
[Suggested next steps]
```

**Orchestrator reads handoffs** to build context for the next agent's prompt. Each agent receives the previous handoff(s) inlined in its prompt — NOT via `@` references (those don't work across Task() boundaries).

## Solution

### Per Plan (05-01, 05-02, etc.)

Execute each plan through a 3-stage pipeline:

**Stage 1: Explore** (understand the problem space)
```
Task(subagent_type="Explore", prompt="Explore the codebase for [plan topic]...")
```
- Understand existing code, patterns, dependencies
- Identify files that will be modified
- Surface potential conflicts with parallel plans
- **Writes:** `{plan}-S1-explore.md`

**Stage 2: Architect** (design the solution)
```
Task(subagent_type="architect", prompt="Design implementation for [plan]...\n\nExplorer handoff:\n{explore_handoff}")
```
- **Reads:** `{plan}-S1-explore.md`
- Review explorer findings
- Design module structure, interfaces, data flow
- Identify edge cases and integration points
- **Writes:** `{plan}-S2-architect.md`

**Stage 3: Build + Test** (implement with TDD)
```
Task(subagent_type="gsd-executor", prompt="Execute plan with TDD...\n\nArchitect handoff:\n{architect_handoff}")
Task(subagent_type="tdd-guide", prompt="Enforce TDD on [plan files]...")
```
- **Reads:** `{plan}-S2-architect.md`
- gsd-executor builds per the plan with atomic commits
- tdd-guide enforces write-tests-first methodology
- Can run in parallel if executor handles TDD internally
- **Writes:** `{plan}-S3-executor.md`

### Wave Coordination

Plans in the same wave run in parallel (Stages 1-3 for each plan).
Plans in later waves wait for earlier waves to complete.

```
Wave 1: [05-01, 05-02] → parallel execution (each has own handoff chain)
Wave 2: [05-03]         → sequential after Wave 1 (can read Wave 1 handoffs)
```

### After ALL Plans Complete

**Verification Stage** (run 4 agents in parallel):
```
Task(subagent_type="code-reviewer", ...)      # Quality, patterns, bugs
Task(subagent_type="security-reviewer", ...)   # OWASP, secrets, injection
Skill("quant", ...)                            # Mathematical correctness
Task(subagent_type="gsd-verifier", ...)        # Goal achievement (must_haves)
```
- All 4 run in parallel since they're read-only analysis
- Collect findings, deduplicate overlapping issues
- Prioritize: CRITICAL > HIGH > MEDIUM > LOW
- **Each writes:** `{phase}-V-{agent}.md`

**Fix Stage** (if reviewers found issues):
```
Task(subagent_type="tdd-guide", prompt="Fix these findings:\n\n{code_review_handoff}\n\n{security_handoff}\n\n{quant_handoff}")
```
- **Reads:** all verification handoffs
- Fix CRITICAL and HIGH issues (mandatory)
- Fix MEDIUM issues (recommended)
- LOW issues: document but don't block
- Re-run affected tests after each fix
- Single commit: `fix({phase}): resolve CRITICAL+HIGH review findings`
- **Writes:** `{phase}-F-tdd-fix.md`

**Documentation Stage** (after all fixes — NO handoff required):
```
Skill("update-docs")
```
- Updates CHANGELOG, ROADMAP, STATE
- Commits: `docs({phase}): complete {phase-name} phase`

### Cleanup

After phase completion, the handoff directory can be deleted:
```bash
rm -rf .planning/tmp/handoffs/{phase}/
```
Or kept for post-mortem analysis. These are NOT committed to git.

## Example (Phase 5)

```
# Setup
mkdir -p .planning/tmp/handoffs/05/

# Wave 1 (parallel)
05-01 (entry/exit):
  S1: Explore    → writes 05-01-S1-explore.md
  S2: Architect  → reads S1, writes 05-01-S2-architect.md
  S3: Executor   → reads S2, writes 05-01-S3-executor.md (29 tests, 211 LOC)

05-02 (stop state):
  S1: Explore    → writes 05-02-S1-explore.md
  S2: Architect  → reads S1, writes 05-02-S2-architect.md
  S3: Executor   → reads S2, writes 05-02-S3-executor.md (45 tests, 701 LOC)

# Wave 2 (after Wave 1)
05-03 (OctoBot wiring):
  S1: Explore    → writes 05-03-S1-explore.md (can reference Wave 1 handoffs)
  S2: Architect  → reads S1, writes 05-03-S2-architect.md
  S3: Executor   → reads S2, writes 05-03-S3-executor.md (8 tests, 200 LOC)

# Verification (parallel)
code-reviewer     → writes 05-V-code-reviewer.md     (1C, 3H, 4M)
security-reviewer → writes 05-V-security-reviewer.md  (1C, 3H)
/quant            → writes 05-V-quant.md              (12/12 CORRECT)
gsd-verifier      → writes 05-V-gsd-verifier.md       (27/27 PASS)

# Fix
tdd-guide → reads all V handoffs, writes 05-F-tdd-fix.md
  Fixed 8 issues, commit: fix(05): resolve CRITICAL+HIGH review findings

# Docs (no handoff)
update-docs: CHANGELOG + ROADMAP + STATE updated
  Commit: docs(05): complete strategy entry/exit phase
```

## When to Use

- Any GSD phase execution where quality matters (production code)
- Phases with multiple plans that need coordinated review
- When the user requests `/orchestrate` or full agent workflow
- NOT needed for simple/quick phases (use `/gsd:execute-phase` directly)

## Invocation Pattern

User triggers with something like:
```
/gsd:execute-phase 5 with full agent workflow
```
or:
```
/orchestrate feature "execute phase 5 plans"
```

## Key Lessons from Phase 5

1. **Parallel reviewers find overlapping issues** — deduplicate before fixing
2. **code-review + security-review overlap ~60%** — but each catches unique items
3. **Quant verification is orthogonal** — checks math, not code quality
4. **Fix stage should be ONE commit** — not per-finding
5. **gsd-verifier runs AFTER fixes** — verifies the final state, not intermediate
6. **Wave coordination prevents git conflicts** — parallel plans in same wave need separate files
7. **Handoffs are inlined, not referenced** — `@` syntax doesn't work across Task() boundaries
8. **Handoffs prevent context loss** — each agent starts fresh, handoffs carry forward decisions
