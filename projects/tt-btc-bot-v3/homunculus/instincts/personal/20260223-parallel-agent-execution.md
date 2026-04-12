---
trigger: "when multiple independent tasks are available"
confidence: 0.9
domain: "git"
created: "2026-02-23T00:00:00.000Z"
source: "observation"
---

# Launch Independent Tasks in Parallel

## Action
When planning multi-task workflows, batch independent operations into parallel agent executions. Group related issues by task domain to avoid file conflicts (e.g., "backend metrics + frontend display" as single agent scope vs. separate agents).

Use Task tool for all parallel agent spawns.

## Evidence
- Session had 3 parallel waves: Wave 1 (4 agents), Wave 2 (3 agents), Wave 3 (audit + fix)
- User preference: "parallel Task execution for independent operations"
- Pattern: each wave completed all agents before next wave started
- Related issues grouped into single agents to prevent file contention
- Result: significant speedup vs. sequential agent execution
