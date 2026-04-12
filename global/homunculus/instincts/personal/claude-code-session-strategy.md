---
id: claude-code-session-strategy
trigger: "when starting, monitoring, or restarting a Claude Code session for a multi-task job"
confidence: 0.95
domain: "workflow"
source: "clay-feedback"
created: "2026-03-01"
---

# Be Strategic With Claude Code Session Lifecycle

## Action
1. **Pre-flight**: Read `.planning/config.json` for cost/context limits before launching
2. **One job per session**: planning = own session; each `/orchestrate` pillar = own session. Never mix.
3. **Context discipline**: At 60-65% context → proactively send `/compact`. Never wait for SIGKILL.
4. **Handoff doc**: Write `.planning/HANDOFF.md` after every session (clean or killed): what was done, what's next, exact command to resume. Next session reads it first.
5. **Brief size**: Max ~300 words; always point to spec files by path, never paste content.
6. **No full re-briefs**: On restart, read HANDOFF.md and continue — don't repeat all context from scratch.

## Evidence
- Session 2026-03-01: 3 SIGKILL'd sessions before getting it right. Root causes: too-long briefs (truncated mid-paste), GSD ceremony in same session as execution, no proactive compaction, no handoff doc.
- Clay feedback 2026-03-01: "you, openclaw, need to be more strategic when you restart/clear/compact claude-code sessions"
- sharp-canyon worked because brief was concise + pointed to files + single well-scoped task
