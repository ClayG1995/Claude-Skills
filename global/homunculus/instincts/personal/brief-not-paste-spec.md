---
id: brief-not-paste-spec
trigger: "when starting a Claude Code session with a long task involving spec files"
confidence: 0.9
domain: "workflow"
source: "session-observation"
created: "2026-03-01"
---

# Point to Spec Files, Don't Paste Them

## Action
When briefing Claude Code on a task involving spec files, ALWAYS tell it to read the file itself (e.g., "read Reverse-engineering-files/BO_COMPOSITE_SCORING_SPEC_v2.md") rather than pasting the file content into the prompt. Pasting large specs (400+ lines) will cause the paste to be truncated by the TUI or blow the context window.

## Evidence
- Session 2026-03-01: First attempt pasted the entire v2.2 brief including BO spec details → message was cut off mid-pillar, Claude Code asked clarifying questions about the truncated content
- Second attempt with "read the file yourself" worked correctly — Claude Code read both spec files independently and reported full understanding
- BO_COMPOSITE_SCORING_SPEC_v2.md is 400+ lines; pasting it adds ~2k tokens to main context unnecessarily
