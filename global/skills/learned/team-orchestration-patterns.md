# Team Orchestration Patterns

**Extracted:** 2026-03-02
**Context:** When asked to orchestrate, /orchestrate, or coordinate multi-agent work on bugs/features

## Problem
Using sequential Agent tool spawns loses context between agents, auditors can't communicate with fixers, and model selection is suboptimal for different agent roles. Explorer agents get terminated too early, losing context that downstream agents need.

## Solution: TeamCreate-Based Orchestration

### 1. ALWAYS use TeamCreate (not raw Agent spawns)
When asked to orchestrate anything, use `TeamCreate` to create a named team. This gives:
- Shared task list (TaskCreate/TaskUpdate/TaskList)
- Inter-agent messaging (SendMessage)
- Team config discovery (`~/.claude/teams/{name}/config.json`)

### 2. Model Selection by Role
| Role | Model | Rationale |
|------|-------|-----------|
| **Explorers** | sonnet | Fast codebase search, high throughput |
| **Fixers/TDD** | sonnet | Code generation speed, good enough quality |
| **Architects** | opus | Deep reasoning, design decisions |
| **Planners** | opus | Complex requirement analysis |
| **Auditors** | opus | Nuanced code review, signal integrity |

### 3. Inter-Agent Communication (MUST, not CAN)
Agents ignore optional DM instructions. Frame DMs as MANDATORY workflow, not capability:

**WRONG** (agents ignore this):
- "You can DM explorers using SendMessage"
- "Read team config to discover teammates"

**RIGHT** (agents actually do this):
- "You MUST NOT read files in src/api/ directly. Instead, DM 'backend-explorer' and ask them to look it up for you."
- "Your workflow: formulate question → DM explorer → wait for response → analyze response → repeat"
- "Do NOT use the Read tool for codebase files. Use SendMessage to ask explorers."

**Key principle**: Remove the agent's ability to self-serve. If they CAN read files themselves, they WILL skip the DM. Constrain their workflow so DMs are the only path.

Additional rules:
- Auditors MUST DM fixers when they spot issues in real time (not wait for post-hoc audit)
- Include DM workflow instructions in EVERY agent's prompt
- Name all teammates explicitly in the prompt (don't say "read team config")

### 4. Explorer Lifecycle
Explorers should be kept alive (not immediately shut down) so:
- Fixer agents can ask them questions about codebase findings
- Audit agents can reference exploration context
- Only shut down explorers after fixers are well underway

### 5. Auditor Lifecycle
Auditors must be explicitly told:
- "Do NOT go idle. Stay active and monitor fixers in real time."
- "Check `git diff` periodically to see fixer changes"
- "DM fixers directly when you spot issues"
- "REMAIN ACTIVE until all fixers complete and you deliver your final audit"
- Only shut down auditors after all fixers complete and final audit is delivered

### 5b. Agent Persistence via REPL Loop (ALL long-lived agents)
"REMAIN ACTIVE" alone is insufficient — agents still exit after first output. Use a REPL loop pattern:

**Include this REPL loop in every long-lived agent's prompt:**
```
## Main Loop (NEVER exit unless shutdown_request received)
After completing your current task:
1. Mark task completed via TaskUpdate
2. Send results to team-lead via SendMessage
3. Check TaskList for unclaimed tasks matching your role
4. If task found: claim it, do it, go to step 1
5. If no task: wait for incoming DMs from teammates
6. When DM received: process it, respond, go to step 3
7. ONLY exit when you receive a shutdown_request from team-lead

You are a PERSISTENT service, not a one-shot script.
```

**Which agents need the REPL loop:**
- Explorers: answer codebase questions from any teammate until shutdown
- Auditors: monitor git diff, review changes, re-audit after fixes until shutdown
- Updaters: capture changes from fixers AND audit/triage cycles until shutdown

**Which agents are one-shot (NO REPL loop):**
- Fixers: do task, report, done (but DM team-lead "TRIGGER: running tests" before finishing)
- Architect: analyze, write handoff, report, done

**max_turns**: Set high for REPL agents (30+). One-shot agents can use 15-20.

### 5c. Interrupted Agent Recovery
When an agent goes idle with reason "interrupted", a simple "continue" message is insufficient:
- Re-inject FULL task context (what to do, key files, expected output)
- Include the same persistence instructions from the original prompt
- Agents lose working state on interruption — treat resume as a mini re-spawn
- Include explicit next step: "Start by reading X, then do Y, then send Z to team-lead"

### 5d. Cross-Subsystem DM (RE / Multi-Domain Sprints)
When running reverse engineering or multi-domain sprints where agents investigate different subsystems independently:

- Agents MUST DM teammates when a finding from their subsystem has implications for another subsystem
- Example: "sdc-re finds SDC uses asymmetric Kalman gain" → DM ldc-re ("Short SDC Kalman gain is asymmetric — check if LDC has same pattern")
- This cross-pollination is why TeamCreate is required (not plain parallel agents) — raw Agent spawns have no communication channel
- Include in each agent's prompt: "If you discover anything that might affect [teammate-name]'s work, DM them immediately"

### 6. Context Explorer (Always-On)
ALWAYS spawn a long-lived explorer agent that stays available throughout the entire sprint:
- Answers codebase questions from any teammate
- Prevents context rot when agents need to look up file contents, signatures, etc.
- Only shut down at the very end (Phase 7)
- Include in prompt: "REMAIN ACTIVE until team-lead sends shutdown_request"

### 7. Doc/Codemap Updaters (Trigger Mechanism)
The orchestrator consistently forgets to spawn updaters at the right time. Use this enforcement pattern:

**Option A: Fixer DMs team-lead as trigger (PREFERRED)**
Include in EVERY fixer agent's prompt:
```
When you start running tests (pytest/vitest), IMMEDIATELY DM "team-lead" with:
"TRIGGER: Running tests now. Spawn doc-updater and codemap-updater."
```
The team-lead then spawns updaters upon receiving this DM. This is reliable because:
- Fixer knows exactly when tests start (it's running them)
- Team-lead gets an explicit signal, not a timing guess
- No polling or hooks needed

**Option B: Fixer spawns updaters directly**
If fixer is a `general-purpose` agent, it CAN spawn sub-agents itself:
- Include in fixer prompt: "When you start running tests, spawn doc-updater and codemap-updater agents"
- Downside: fixer may forget or not have the right agent types available

**What to spawn:**
- **doc-updater agent** (sonnet): Runs `/everything-claude-code:update-docs`
- **codemap-updater agent** (sonnet): Runs `/everything-claude-code:update-codemaps`
- Spawn BOTH simultaneously with fixers' test runs (parallel)
- Immediately tell the context explorer to DM both updaters with sprint context:
  - What bugs were fixed, what files changed, what architecture decisions were made
  - This bootstraps the updaters so they don't waste time re-exploring
**Updater Lifecycle (CRITICAL — do NOT shut down early):**
- Updaters are PERSISTENT — they stay alive through ALL audit/triage cycles
- As audit findings come in and fixes land, updaters pick up changes in real time
- Updaters document audit findings, triages, and final decisions in the .md files
- Updaters wait for ALL audit → triage → fix → re-audit loops to complete
- Only shut down updaters at the VERY END — when team-lead is about to TeamDelete
- Shutdown order: fixers → auditors → explorers → updaters → TeamDelete
- Updaters are the LAST agents shut down (they need to capture everything)

### 8. Audit Team Composition (Conditional)
The audit team is NOT a single generic "auditor" agent. Spawn specialized agents based on what's applicable:

| Agent | Subagent Type | Always? | When to Include |
|-------|---------------|---------|-----------------|
| **code-reviewer** | `code-reviewer` | YES | Always — reviews correctness, edge cases, regressions |
| **quant-reviewer** | `quant` | YES | Always — signal/data integrity for trading system |
| **security-reviewer** | `security-reviewer` | CONDITIONAL | Only if changes touch auth, user input, API endpoints, secrets |
| **gsd-verifier** | `gsd-verifier` | CONDITIONAL | Only if using /gsd: workflow for the sprint |

All auditors run on **opus** model in parallel. Each gets their own task.

### 8b. Fixer Agent Delegation
Fixers (sonnet) should spawn sub-agents when applicable:
- **gsd-executor** if the sprint uses /gsd: workflow (phase-based execution)
- Fixers do NOT spawn auditors — team-lead spawns auditors after fixer completes

### 9. Pipeline Phases
**IMPORTANT**: Spawn updaters when fixer STARTS RUNNING TESTS, not after fixer shuts down.
```
Phase 0: Spawn context explorer (stays alive entire sprint)
Phase 1: Parallel Explorers (investigate each bug/feature independently)
Phase 2: Architect (analyze all explorer findings, design fix plan)
Phase 3: Parallel Fixers + Parallel Audit Team (SIMULTANEOUSLY)
         -> Auditors are PERSISTENT and monitor fixer changes in REAL TIME
         -> Auditors check `git diff` periodically and DM fixers directly when issues found
         -> Auditors do NOT wait for fixers to finish — they audit AS code lands
Phase 3b: Spawn doc-updater + codemap-updater (when fixers run tests)
         -> Explorer DMs updaters with sprint context immediately
Phase 4: Auditors deliver final audit report (after all fixers complete)
Phase 5: Triage audit findings, spawn fixer if CRITICAL/HIGH/MEDIUM
Phase 5b: Re-audit fixed code (repeat Phase 4-5 until 0 CRITICAL/HIGH/MEDIUM)
Phase 6: Updaters finalize docs (they've been alive since Phase 3b, capturing everything)
Phase 7: Atomic commit (all code + updated docs in one commit)
Phase 8: Shutdown in order: fixers → auditors → explorers → UPDATERS LAST → TeamDelete
```

**Shutdown order matters**: Updaters are LAST because they need to capture final audit/triage results.
Do NOT shut down updaters when fixers finish. Do NOT shut down updaters when auditors finish.
Only shut down updaters when team-lead is ready to TeamDelete.

### 10. Task Tracking
- Create tasks per bug/feature (not per agent)
- Agents claim tasks via TaskUpdate(owner=name)
- Mark in_progress when starting, completed when done
- Use blockedBy for dependencies

## Example Team Composition
```
bugfix-sprint team:
  explorer-bug1 (sonnet) -> investigate
  explorer-bug2 (sonnet) -> investigate
  architect (opus) -> design fixes from explorer findings
  quant-auditor (opus) -> audit architecture + fixes
  code-reviewer (opus) -> audit architecture + fixes
  fixer-bug1 (sonnet) -> implement fix
  fixer-bug2 (sonnet) -> implement fix
```

## When to Use (MANDATORY — read this skill EVERY TIME)

**Trigger words** (any permutation of these MUST activate this skill):
- "orchestrate", "/orchestrate", "orchestration"
- "team", "teams", "use a team", "team of agents"
- "agents" (plural), "spawn agents", "use agents"
- "teammates", "use teammates", "teammate"
- "swarm", "multi-agent", "parallel agents"
- "coordinate agents", "agent workflow"

**Trigger conditions**:
- 2+ independent bugs or features to fix
- Any task benefiting from explore -> architect -> fix -> audit pipeline
- User asks for parallel work on multiple files/subsystems

**NON-NEGOTIABLE**: When ANY trigger word appears, read this ENTIRE skill file before spawning any agents. Do NOT use raw Agent tool spawns without TeamCreate. Do NOT use a single generic "auditor" instead of the specialized audit team. Do NOT forget updaters.
