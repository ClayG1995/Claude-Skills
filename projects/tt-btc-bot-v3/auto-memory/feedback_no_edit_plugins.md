---
name: feedback_no_edit_plugins
description: Do not edit autoresearch plugin files — only modify project-local RE-WORKFLOW.md and skill files
type: feedback
---

Do not edit files inside `~/.claude/plugins/marketplaces/autoresearch/` (the autoresearch plugin). User rejected an edit to `debug-workflow.md` in the plugin directory.

**Why:** The autoresearch plugin is third-party/marketplace — edits may be overwritten on update and the user wants to keep it stock.

**How to apply:** Put all RE orchestration rules in project-local files only: `Reverse-engineering-files/skills/RE-WORKFLOW.md` and project memory. RE agents already read RE-WORKFLOW.md before starting work, so this is sufficient.
