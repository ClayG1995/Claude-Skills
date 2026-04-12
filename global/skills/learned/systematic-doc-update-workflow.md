# Systematic Documentation Update Workflow

**Extracted:** 2026-02-10
**Context:** After completing a GSD phase, all 6 allowed docs need updating to reflect the current codebase. Planning docs (STATE.md, ROADMAP.md, VERIFICATION.md) are the source of truth.

## Problem

After multi-phase development, documentation drifts from reality. Each doc has different staleness levels — some sections are current, others reference deleted code or missing features. Updating docs piecemeal leads to inconsistencies. Need a systematic approach that uses planning artifacts as the single source of truth.

## Solution

### Step 1: Read Everything First
Read all 6 docs + planning state in parallel:
```
Read: docs/README.md, docs/CHANGELOG.md, docs/CLAUDE.md,
      docs/AGENTS.md, docs/ARCHITECTURE.md, docs/DEPLOYMENT.md,
      .planning/STATE.md, .planning/ROADMAP.md
```
Planning docs are READ-ONLY source material — never modify them during doc updates.

### Step 2: Create Task List
Create one task per doc, noting specific staleness:
- What's wrong (stale counts, missing files, deleted references)
- Priority: most stale first (ARCHITECTURE > CLAUDE > AGENTS > README > DEPLOYMENT > CHANGELOG)

### Step 3: Update in Priority Order
1. **ARCHITECTURE.md** — Diagrams, LOC tables, module lists (most structural)
2. **CLAUDE.md** — File references, directory tree, debug examples (most used by agents)
3. **AGENTS.md** — Rules, quick reference table (enforces patterns)
4. **README.md** — Feature list, test counts (user-facing)
5. **DEPLOYMENT.md** — Env vars, startup commands (operational)
6. **CHANGELOG.md** — Add doc refresh entry (always last)

### Step 4: Cross-Reference for Accuracy
- Test counts: from STATE.md metrics section
- LOC counts: from STATE.md or run `wc -l`
- File paths: from STATE.md key artifacts
- Feature names: from ROADMAP.md phase descriptions
- Multipliers/constants: from VERIFICATION.md observable truths

### Step 5: Fix ROADMAP Checkboxes
Planning state updates sometimes miss ROADMAP.md phase checkboxes. Always verify `[x]` matches completed phases.

### Step 6: Verify
```bash
git diff --stat docs/ .planning/ROADMAP.md
```
Expect balanced insertions/deletions. Pure insertions = new content. Pure deletions = suspicious (content shouldn't just disappear).

## Example

Phase 5 doc refresh (7 files, 216 insertions, 106 deletions):

| Doc | Key Updates |
|-----|-------------|
| ARCHITECTURE.md | Data flow diagram (4→7 evaluators), LOC table (731→1925), trading mode section |
| CLAUDE.md | Directory tree, stop loss IMPLEMENTED (removed TODO), file refs (20→31), debug examples |
| AGENTS.md | 3 new rules (5b, 5c, 24 update), quick reference (+3 entries) |
| README.md | Feature list (+4 items), test count (425→897) |
| DEPLOYMENT.md | Env var prefix fix (TT_), ExecStart update, Polygon tier |
| CHANGELOG.md | Doc refresh entry |
| ROADMAP.md | Phase 5 checkbox fix |

## When to Use

- After completing any GSD phase (`/gsd:execute-phase` completes)
- When user requests `/update-docs` or documentation refresh
- When test count, LOC, or feature list is known to be stale
- As the final step of the full execution workflow (after code-review + security-review + quant + verifier + fixes)
