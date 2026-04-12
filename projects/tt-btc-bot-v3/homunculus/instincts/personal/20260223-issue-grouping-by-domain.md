---
trigger: "when planning multi-agent fix orchestrations with many related issues"
confidence: 0.82
domain: "git"
created: "2026-02-23T00:00:00.000Z"
source: "observation"
---

# Group Related Issues by Domain

## Action
When orchestrating fixes for many related issues, group them by domain/system to avoid file conflicts:
- Backend issues → single tdd-guide agent
- Frontend issues → single tdd-guide agent
- Audit tasks → single code-reviewer agent (not separate reviewers)

Grouping prevents git merge conflicts and reduces rework.

## Evidence
- Session had 10 issues (C1-C10) grouped into 7 agents (not 10)
- Pattern: backend-heavy issues grouped, frontend-heavy grouped
- Example: timestamp dedup + NaN stripping both backend fixes → same agent scope
- Result: clean commits, no file conflicts, easier to audit
- Contrast: separate agents for each issue would cause merge/rebase conflicts
