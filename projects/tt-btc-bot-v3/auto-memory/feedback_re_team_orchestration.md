---
name: RE Team Orchestration Feedback
description: User prefers TeamCreate teams with DM for RE agents, not background agents or plain parallel Agent calls
type: feedback
---

When running RE autoresearch waves, use TeamCreate to create proper agent teams where teammates can DM each other. Do NOT use plain parallel Agent calls or background agents.

**Why:** User explicitly requested "team of agents with auditors spawn, polling and dming in real time" and corrected when plain Agent calls were used ("this is NOT a team of agents"). Teams enable cross-pollination (e.g., filter-re sending ST1 thresholds to entry-re, sdc-re sharing asymmetric gain insight with ldc-re).

**How to apply:**
1. TeamCreate → create team
2. Spawn agents with `team_name` parameter so they join as teammates
3. Each agent gets `name` for DM addressing
4. Agents instructed to DM relevant teammates when findings cross subsystems
5. Audit+synth uses /quant subagent_type
6. Shutdown all agents → TeamDelete → next wave
