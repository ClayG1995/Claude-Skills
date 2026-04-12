---
trigger: "when orchestrating multi-task workflows via /orchestrate"
confidence: 0.95
domain: "git"
created: "2026-02-23T00:00:00.000Z"
source: "observation"
---

# Orchestrator Never Does Direct Work

## Action
When using `/orchestrate` command, ONLY spawn agents via Task tool. Never read files, edit code, write changes, run bash commands, or grep directly. The orchestrator role is purely dispatcher—compilation of agent results and decision-making for next steps.

Even small fixes (3-line edits) get delegated to fixer agents.

## Evidence
- Session involved 3 rounds of `/orchestrate` for 10 critical issues (C1-C10)
- User explicitly enforced: "NEVER do work directly — ONLY spawn agents"
- Pattern: orchestrator spawned agents, waited for results, spawned next wave
- All implementation delegated to tdd-guide, code-reviewer, architect agents
- All file operations delegated, not done in-session
