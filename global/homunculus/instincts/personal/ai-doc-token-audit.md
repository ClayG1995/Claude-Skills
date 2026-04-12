---
id: ai-doc-token-audit
trigger: "when starting a new milestone or when AI sessions are running slow/hitting context limits early"
confidence: 0.85
domain: "workflow"
source: "session-observation"
created: "2026-03-01"
---

# Periodically Audit AI-Facing Docs for Token Bloat

## Action
AI-facing documents (CLAUDE.md, MEMORY.md, .planning/STATE.md, ROADMAP.md, agent .md files) accumulate stale instructions, outdated context, and dead references over time. Every major milestone:
1. Audit all docs that Claude Code reads on startup
2. Remove: instructions no longer true, completed work items, duplicate info, overly verbose sections
3. Compress: multi-paragraph explanations into concise bullets
4. Target: 30%+ token reduction while preserving all actionable content
5. Outcome: Each new session starts with significantly more runway

## Evidence
- v2.2 Pillar 1 explicitly targets this: "cut AI-facing doc token count by 30%+ while keeping all actionable content"
- Root cause: Multiple milestone iterations leave orphaned instructions in docs without cleanup
- Every token burned on stale context is a token not available for actual work
