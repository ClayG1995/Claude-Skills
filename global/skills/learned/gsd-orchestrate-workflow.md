# GSD Milestone + Orchestrate Workflow

**Extracted:** 2026-03-01
**Context:** Running multi-pillar GSD milestones in tt-btc-bot v3 (or any large codebase)

## Problem
GSD milestones with 3+ pillars cannot be executed in a single Claude Code session — context runs out (SIGKILL). The GSD execution happens in a monolithic way that burns the entire main context on planning + execution + review.

## Solution
Split milestones into two phases:

### Phase 1: GSD Planning (main session)
```
/gsd:new-milestone
# Answer questions about what to build
# GSD creates: PROJECT.md, STATE.md, MILESTONES.md, REQUIREMENTS.md, ROADMAP.md
# Let GSD complete its full planning phase + commit
```

### Phase 2: Execute Each Pillar via /orchestrate
After planning commits, launch each pillar as its own orchestrated sub-agent chain:
```
# Pillar 1 — Audit/Cleanup
/orchestrate custom "explorer,architect,code-reviewer,tdd-guide" "Task description referencing spec files by path"

# Pillar 2 — Feature/Fix
/orchestrate custom "explorer,tdd-guide,code-reviewer,security-reviewer" "Task description"

# Pillar 3 — Architecture
/orchestrate custom "architect,tdd-guide,code-reviewer" "Task description"
```

### After each pillar completes
```
/update-docs
/update-codemaps
git add -A && git commit -m "feat: pillar N complete"
```

## Why This Works
- `/orchestrate` creates HANDOFF documents between agents → each agent gets focused context, not the entire session history
- Main session only holds planning + pillar status, not execution details
- Each pillar's agents start fresh but read HANDOFF docs for continuity
- Reduces SIGKILL risk dramatically

## When to Use
Any GSD milestone with 2+ independent work pillars. Mandatory for 3+ pillars.
