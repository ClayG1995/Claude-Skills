---
name: agent-team-dm-protocol
description: Agent teams must use TeamCreate + SendMessage for inter-agent DMs, and always notify team-lead when DMing another agent
type: feedback
---

Agent teams MUST use TeamCreate + team_name (never bare Agent() calls) so agents can DM each other via SendMessage.

**Why:** Bare Agent() calls create isolated processes that cannot communicate. The user explicitly corrected this — agents must be real team members.

**How to apply:**
1. Always use `TeamCreate(team_name=...)` before spawning agents
2. All agents must include `team_name=...` so they join the team and get SendMessage
3. Agents should DM each other directly for cross-domain questions (not route everything through team-lead)
4. After every peer DM, the sender MUST also DM team-lead saying "I DM'd agent-X to cross-check: [what]"
5. This keeps team-lead aware of all inter-agent communication without being the bottleneck
