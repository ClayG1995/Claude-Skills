# Agent Team Communication Protocol

**Trigger:** spawning more than one agent for a task that involves cross-domain questions (e.g., architecture + security + testing in the same feature). Any invocation of `Agent()` where the agents' findings must inform each other.

**The invariant:** agents on the same team must be able to DM each other directly, and the team-lead (the orchestrator) must be kept aware of every peer DM. Bare `Agent()` calls are isolated processes — they cannot talk to each other, and the team-lead only sees their final return values.

---

## Why this matters

Parallel agents without DM capability produce:
- **Return-value drift** — each agent makes assumptions about the others' output that don't hold.
- **Redundant work** — two agents independently research the same obscure library.
- **Late contradictions** — agent A's design assumes X; agent B's audit assumes not-X; the conflict surfaces only at the final merge, after both have burned context.

Teams with DM capability (via `TeamCreate`) fix all three by letting agents cross-check before finalizing.

---

## The 5-step protocol

### 1. Always use `TeamCreate` before spawning multi-agent work

```python
TeamCreate(team_name="feature-xyz")
# ... now spawn members
Agent(team_name="feature-xyz", subagent_type="architect", prompt=...)
Agent(team_name="feature-xyz", subagent_type="security-reviewer", prompt=...)
Agent(team_name="feature-xyz", subagent_type="tdd-guide", prompt=...)
```

### 2. Every agent joins via `team_name`

Missing `team_name` on even one spawn breaks the star: that agent is isolated and cannot participate in peer DMs.

### 3. Peer DMs for cross-domain questions

Agents DM each other directly (via `SendMessage`) when the question is cross-domain. Do not route through the team-lead — that creates a bottleneck and latency.

```
architect → security-reviewer:  "I'm planning to put JWT in the body. Safe?"
security-reviewer → architect:  "No — use Authorization header. Here's why..."
```

### 4. Every peer DM triggers a notification to the team-lead

After sending a peer DM, the sender also DMs the team-lead:

```
architect → team-lead:  "I DM'd security-reviewer to cross-check JWT placement."
```

This keeps the team-lead aware without requiring them to mediate. The notification is one sentence — do not copy the full peer exchange.

### 5. Team-lead summarizes peer DMs in the final report

When all agents return, the team-lead's report includes a "Cross-checks performed" section listing every peer DM and the outcome. This gives the human operator a map of where the agents reconciled vs. where they agreed independently.

---

## Non-negotiable invariants

1. **No bare `Agent()` in multi-agent workflows.** If spawning more than one agent, always use `TeamCreate` first.
2. **No team-lead routing for trivial cross-checks.** "Does X library support Y?" goes agent-to-agent, not through the lead.
3. **No silent peer DMs.** Every peer DM has a notify-lead DM.
4. **No shared mutable state between agents.** Communication is through messages, not shared files.

---

## Anti-patterns

1. **Parallel `Agent()` calls with no team** — produces three isolated reports that have to be reconciled manually by the human.
2. **Team-lead as switchboard** — every question routes through the lead, doubling latency and exhausting the lead's context on routing overhead.
3. **Peer DMs that don't loop in the lead** — the lead's final summary misses cross-checks that actually happened, leaving the human with an incomplete picture.
4. **TeamCreate'd agents that never DM** — the team infrastructure adds overhead with no benefit; in that case, just do parallel Agents without TeamCreate.

---

## When NOT to use TeamCreate

- Single-agent delegation (just use `Agent()` directly)
- Embarrassingly parallel work where agents have no reason to communicate (e.g., "lint these 10 files independently")
- Sequential handoffs where agent 2 only starts after agent 1 finishes (pass the output via the parent orchestrator, not DM)

---

## Origin

Derived from `projects/spy-insurance-bot/auto-memory/feedback_agent_team_dm_protocol.md` after explicit user correction on a previous session. The user's framing: agents spawned without `TeamCreate` are "isolated processes that cannot communicate — agents must be real team members."
