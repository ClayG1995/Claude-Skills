---
name: Always push planning/PAUL docs with code
description: Git commits must include .paul/, .planning/, CLAUDE.md, and all project documentation alongside code changes
type: feedback
originSessionId: 26622dd7-8fc5-4414-814c-d7099d99353c
---
When committing and pushing code changes, ALWAYS include related planning and documentation files in the same commit or a companion commit. Never leave .paul/, .planning/, or other project docs uncommitted.

**Why:** Planning artifacts (.paul/STATE.md, PLAN.md, SUMMARY.md, ROADMAP.md), spec files (.planning/), and project docs (CLAUDE.md) are part of the project state. Leaving them uncommitted means the repo doesn't reflect the true project state, and session handoffs lose context.

**How to apply:**
- Before pushing, always `git status` and check for untracked/modified files in .paul/, .planning/, and root .md files
- Stage and commit them alongside code, or in a dedicated docs commit
- This includes: .paul/STATE.md, .paul/ROADMAP.md, .paul/PROJECT.md, .paul/phases/*, .planning/*, CLAUDE.md
- Do NOT leave planning artifacts as "untracked" across pushes
