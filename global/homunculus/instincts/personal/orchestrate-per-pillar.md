---
id: orchestrate-per-pillar
trigger: "when executing a multi-pillar or multi-phase GSD milestone"
confidence: 0.9
domain: "workflow"
source: "session-observation"
created: "2026-03-01"
---

# Use /orchestrate Per Pillar to Preserve Context

## Action
When a GSD milestone has multiple independent pillars (audit, feature, fix), run each pillar as its own `/orchestrate` sub-chain rather than having the main session execute everything. Use `custom` workflow type with appropriate agent sequence:
- Audit/cleanup: `explorer,architect,code-reviewer,tdd-guide`
- Feature/fix: `explorer,tdd-guide,code-reviewer,security-reviewer`
- Architecture change: `architect,tdd-guide,code-reviewer`

## Evidence
- Session 2026-03-01: Main session context hit SIGKILL on first Claude Code session (tender-daisy) when trying to execute a 3-pillar milestone in one context
- /orchestrate creates HANDOFF documents between agents, keeping each sub-agent focused and main context clean
- Clay explicitly requested this pattern: "use orchestrator rules to preserve context"
