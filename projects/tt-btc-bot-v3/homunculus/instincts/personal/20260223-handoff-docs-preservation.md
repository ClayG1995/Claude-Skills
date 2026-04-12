---
trigger: "when completing multi-stage agent tasks"
confidence: 0.92
domain: "communication"
created: "2026-02-23T00:00:00.000Z"
source: "observation"
---

# Create Handoff Docs for Context Preservation

## Action
After each major agent task completes, generate handoff documentation (.md files in `.planning/`) that capture context for next downstream agent. Include:
- What was changed and why
- Key findings/concerns
- Assumptions made
- Next steps

This preserves context across agent boundaries and reduces rework.

## Evidence
- Session generated multiple handoff docs after each orchestration round
- 3 new learned skills extracted: lwc-nan-stripping.md, settings-cache-propagation.md, multi-issue-orchestration.md
- Pattern: user preference for "handoff docs for context preservation"
- Result: clearer hand-offs between explorer → architect → tdd → audit phases
- Prevents lost context and duplicated work
