---
name: claude-skills branch is orphaned skills-only
description: The claude-skills branch must be an orphan branch containing ONLY the ~/.claude/skills/ folder — not a copy of the full repo
type: feedback
---

The `claude-skills` branch on GitHub is an **orphan branch** containing only the `~/.claude/skills/` directory contents. It is NOT a mirror of master.

**Why:** Skills are shared across projects and machines. The orphan branch acts as a portable, version-controlled skills repository that can be cloned independently without pulling the full project.

**How to apply:** When pushing to `claude-skills`:
1. Create orphan branch: `git checkout --orphan claude-skills`
2. Remove all tracked files: `git rm -rf .`
3. Copy skills from `~/.claude/skills/` into the branch root
4. Commit and force-push to `origin/claude-skills`
5. Never fast-forward merge master into this branch
