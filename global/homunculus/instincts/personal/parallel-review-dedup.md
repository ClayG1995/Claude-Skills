---
id: parallel-review-dedup
trigger: "when running code-reviewer and security-reviewer in parallel"
confidence: 0.9
domain: "workflow"
source: "session-observation"
created: "2026-02-10"
---

# Deduplicate Parallel Review Findings

## Action
When running code-reviewer and security-reviewer in parallel, expect ~60% overlap in findings. Before spawning the fix agent (tdd-guide), merge and deduplicate issues from all reviewers. Create a single consolidated issue list prioritized CRITICAL > HIGH > MEDIUM > LOW. Fix in ONE commit, not per-finding.

## Evidence
- Phase 5: Both reviewers independently found ZeroDivisionError (same CRITICAL bug)
- code-review found 1C + 3H + 4M + 3L, security-review found 1C + 3H + 4M + 3L
- After dedup: 8 unique issues fixed in single commit `fix(05): resolve CRITICAL+HIGH review findings`
- Quant verification is orthogonal (checks math, not code quality) — zero overlap with other reviewers
