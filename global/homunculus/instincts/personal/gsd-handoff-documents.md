---
id: gsd-handoff-documents
trigger: "when spawning agents in multi-agent workflows"
confidence: 0.8
domain: "workflow"
source: "session-observation"
created: "2026-02-10"
---

# Write Handoff Documents Between Agents

## Action
Every agent (except update-docs) must write a handoff document to `.planning/tmp/handoffs/{phase}/` using the naming convention `{plan}-{stage}-{agent}.md`. The orchestrator reads handoffs to build context for the next agent's prompt, inlining content (NOT using `@` references which don't work across Task() boundaries).

## Evidence
- User explicitly requested handoff documents as a requirement for the GSD execution workflow
- Learned pattern: agents start with fresh context, handoffs carry forward decisions
- Full spec in `~/.claude/skills/learned/gsd-full-execution-workflow.md`
