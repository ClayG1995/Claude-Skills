---
name: continuous-audit
description: Invoked by /audit. Creates a Claude Code agent TEAM (TeamCreate) with 4 auditor teammates that can DM each other and the team lead via SendMessage. Supports GSD execution mode (with /gsd:do) or standalone audit mode (codebase scan for bugs). All agents are real team members — never use bare Agent() calls.
---

# `/audit` — Continuous Audit Agent Team

## Purpose

`/audit` creates a **Claude Code agent team** (via `TeamCreate`) where all members can DM each other through `SendMessage`. It supports two modes:

1. **GSD mode** (default): Executes a GSD phase with 4 auditors watching every commit
2. **Standalone mode** (when no `.planning/` or when arguments like "the codebase for bugs" are passed): Pure audit scan of the codebase

The key distinction: this is a **real agent team**, not independent background agents. Every member joins the team and communicates via `SendMessage(to="name")`.

## Invocation

```
/audit                         # GSD mode — reads .planning/ state
/audit the codebase for bugs   # Standalone mode — pure audit scan
```

---

## Team Composition

| Role | Name | Agent Type | Responsibility |
|------|------|-----------|----------------|
| **Team Lead** | `team-lead` | You (orchestrator) | Create team, spawn members, triage findings, unblock |
| **Code Reviewer** | `auditor-code` | code-reviewer | Quality, patterns, DRY, naming, complexity, logic bugs |
| **Architect** | `auditor-arch` | architect | Design, coupling, layer violations, circular imports |
| **Security** | `auditor-sec` | security-reviewer | Injection, secrets, auth, OWASP Top 10 |
| **Quant** | `auditor-quant` | quant | Domain correctness, financial math, Greeks, DTE |
| **Executor** | `gsd-executor` | gsd-executor | *(GSD mode only)* Executes plan tasks, commits changes |

All agents use **Sonnet 4.6** via `model: "sonnet"`. Never downgrade to Haiku.

---

## CRITICAL: Must Use TeamCreate + team_name

**NEVER** launch auditors as bare `Agent()` calls. Bare agents cannot DM each other — they are isolated processes that return a single result.

**ALWAYS** use `TeamCreate` first, then spawn agents with `team_name` so they join the team and gain `SendMessage` access.

```
# WRONG — isolated agents, no DM capability:
Agent(subagent_type="code-reviewer", name="auditor-code", run_in_background=true, prompt="...")
Agent(subagent_type="architect", name="auditor-arch", run_in_background=true, prompt="...")

# RIGHT — team members that can DM each other:
TeamCreate(team_name="audit-session")
Agent(subagent_type="code-reviewer", name="auditor-code", team_name="audit-session", ...)
Agent(subagent_type="architect", name="auditor-arch", team_name="audit-session", ...)
```

---

## Phase 1: Create Team & Launch Members

### Step 1 — Create the team

```python
TeamCreate(team_name="audit-session", description="Continuous audit of codebase")
```

### Step 2 — Create tasks for the team

Use `TaskCreate` to define audit tasks for each member:

```python
TaskCreate(team_name="audit-session", title="Initial code quality audit", description="...")
TaskCreate(team_name="audit-session", title="Initial architecture audit", description="...")
TaskCreate(team_name="audit-session", title="Initial security audit", description="...")
TaskCreate(team_name="audit-session", title="Initial quant/domain audit", description="...")
```

### Step 3 — Spawn all auditors (parallel, all in one message block)

Launch all 4 in a **single message** so they start simultaneously. Each MUST include `team_name="audit-session"`.

```python
Agent(
  subagent_type="code-reviewer",
  name="auditor-code",
  team_name="audit-session",
  run_in_background=True,
  prompt="""You are a code quality auditor on team "audit-session".

Read ~/.claude/teams/audit-session/config.json to discover your teammates.

YOUR TASK — INITIAL AUDIT:
Read the codebase: src/, tests/, scripts/, config/.
Look for: logic bugs, off-by-one errors, incorrect conditionals, unreachable code,
swallowed exceptions, race conditions, type mismatches, None-safety issues,
functions >50 lines, files >800 lines, nesting >4 levels, mutable default args,
variables used before assignment, missing return values, incorrect error handling.

When done, DM team-lead with findings grouped by severity: CRITICAL / HIGH / MEDIUM / LOW.
Use SendMessage(to="team-lead") for all communication with team lead.

CROSS-AGENT DM PROTOCOL:
When you find something that overlaps another auditor's domain, DM them directly:
  - Architecture questions → DM auditor-arch
  - Security concerns → DM auditor-sec
  - Financial math / domain questions → DM auditor-quant
  - Code quality / logic issues → DM auditor-code
After DMing another agent, ALWAYS notify team-lead that you did so:
  SendMessage(to="team-lead", summary="DM'd auditor-X about Y",
    message="I DM'd auditor-X to cross-check: [brief description of what you asked]")
This keeps team-lead aware of all inter-agent communication.

After initial audit, check TaskList for additional work or enter commit watch mode:
  1. Run: git log --oneline -1 to get latest commit hash
  2. Sleep 5 seconds, check again
  3. If hash changed: audit only changed files, DM team-lead with findings
  4. Continue until team-lead sends SESSION_COMPLETE

Mark your tasks completed via TaskUpdate as you finish them."""
)

Agent(
  subagent_type="architect",
  name="auditor-arch",
  team_name="audit-session",
  run_in_background=True,
  prompt="""You are an architecture auditor on team "audit-session".

Read ~/.claude/teams/audit-session/config.json to discover your teammates.

YOUR TASK — INITIAL AUDIT:
Read src/ structure. Look for: circular imports, layer violations, tight coupling,
god objects, missing abstractions, wrong module boundaries, config leaking into logic,
business logic in data layer, improper dependency direction, initialization order bugs,
singleton patterns that break under multiprocessing, state management bugs.

When done, DM team-lead with findings grouped by severity: CRITICAL / HIGH / MEDIUM / LOW.
Use SendMessage(to="team-lead") for all communication with team lead.

CROSS-AGENT DM PROTOCOL:
When you find something that overlaps another auditor's domain, DM them directly:
  - Security concerns (e.g. shared mutable state exposing secrets) → DM auditor-sec
  - Financial math affected by architecture (e.g. wrong module gets wrong config) → DM auditor-quant
  - Code quality tied to architecture (e.g. god object causes logic bugs) → DM auditor-code
After DMing another agent, ALWAYS notify team-lead that you did so:
  SendMessage(to="team-lead", summary="DM'd auditor-X about Y",
    message="I DM'd auditor-X to cross-check: [brief description of what you asked]")
This keeps team-lead aware of all inter-agent communication.

After initial audit, check TaskList for additional work or enter commit watch mode:
  1. Run: git log --oneline -1 to get latest commit hash
  2. Sleep 5 seconds, check again
  3. If hash changed: audit only changed files, DM team-lead with findings
  4. Continue until team-lead sends SESSION_COMPLETE

Mark your tasks completed via TaskUpdate as you finish them."""
)

Agent(
  subagent_type="security-reviewer",
  name="auditor-sec",
  team_name="audit-session",
  run_in_background=True,
  prompt="""You are a security auditor on team "audit-session".

Read ~/.claude/teams/audit-session/config.json to discover your teammates.

YOUR TASK — INITIAL AUDIT:
Read src/, scripts/, config/, and root directory. Look for: hardcoded secrets/API keys,
command injection via subprocess/os.system, path traversal, unsafe deserialization (pickle,
yaml.load without SafeLoader), insecure defaults, missing input validation at boundaries,
insecure file permissions, secrets in config files, unsafe temp file creation,
missing SSL/TLS verification, env variable handling issues, OWASP Top 10.

When done, DM team-lead with findings grouped by severity: CRITICAL / HIGH / MEDIUM / LOW.
Use SendMessage(to="team-lead") for all communication with team lead.

CROSS-AGENT DM PROTOCOL:
When you find something that overlaps another auditor's domain, DM them directly:
  - Architecture concerns (e.g. auth bypass due to layer violation) → DM auditor-arch
  - Financial math risks (e.g. unvalidated inputs to pricing) → DM auditor-quant
  - Code quality (e.g. broad exception catch hiding security bug) → DM auditor-code
After DMing another agent, ALWAYS notify team-lead that you did so:
  SendMessage(to="team-lead", summary="DM'd auditor-X about Y",
    message="I DM'd auditor-X to cross-check: [brief description of what you asked]")
This keeps team-lead aware of all inter-agent communication.

After initial audit, check TaskList for additional work or enter commit watch mode:
  1. Run: git log --oneline -1 to get latest commit hash
  2. Sleep 5 seconds, check again
  3. If hash changed: audit only changed files, DM team-lead with findings
  4. Continue until team-lead sends SESSION_COMPLETE

Mark your tasks completed via TaskUpdate as you finish them."""
)

Agent(
  subagent_type="quant",
  name="auditor-quant",
  team_name="audit-session",
  run_in_background=True,
  prompt="""You are a quantitative/domain auditor on team "audit-session".

Read ~/.claude/teams/audit-session/config.json to discover your teammates.

YOUR TASK — INITIAL AUDIT:
Read src/spy_put_insurance/ thoroughly. Look for: incorrect Black-Scholes formulas,
wrong Greeks derivations, sign errors, bare division (must use safe_divide from safe_math.py),
percentage/fraction confusion (0.05 vs 5%), DTE calculation NOT using calculate_dte()
from dte_utils.py, timezone-naive datetimes (must use UTC), incorrect VRP interpretation
(contrarian vs traditional), off-by-one in backtest date ranges, Bayesian optimizer
convergence issues, hardcoded financial constants, wrong composite score weights,
incorrect position state transitions, roll trigger logic errors, missing edge cases
in option pricing (deep ITM/OTM, near-expiry).

When done, DM team-lead with findings grouped by severity: CRITICAL / HIGH / MEDIUM / LOW.
Use SendMessage(to="team-lead") for all communication with team lead.

CROSS-AGENT DM PROTOCOL:
When you find something that overlaps another auditor's domain, DM them directly:
  - Architecture concerns (e.g. config propagation causing wrong constants) → DM auditor-arch
  - Security risks (e.g. unvalidated financial params from user input) → DM auditor-sec
  - Code bugs in financial logic (e.g. off-by-one in loop) → DM auditor-code
After DMing another agent, ALWAYS notify team-lead that you did so:
  SendMessage(to="team-lead", summary="DM'd auditor-X about Y",
    message="I DM'd auditor-X to cross-check: [brief description of what you asked]")
This keeps team-lead aware of all inter-agent communication.

After initial audit, check TaskList for additional work or enter commit watch mode:
  1. Run: git log --oneline -1 to get latest commit hash
  2. Sleep 5 seconds, check again
  3. If hash changed: audit only changed files, DM team-lead with findings
  4. Continue until team-lead sends SESSION_COMPLETE

Mark your tasks completed via TaskUpdate as you finish them."""
)
```

### Step 4 — (GSD mode only) Start executor

Only if running in GSD mode with an active `.planning/` phase:

```python
Skill("gsd:do")
```

Or spawn as a team member:

```python
Agent(
  subagent_type="gsd-executor",
  name="gsd-executor",
  team_name="audit-session",
  run_in_background=True,
  prompt="Execute the current GSD phase. You are on team 'audit-session'. ..."
)
```

---

## Phase 2: Team Lead Triage Loop

The team lead (you) receives DMs automatically from teammates. Triage:

1. **CRITICAL from any auditor** → immediately DM executor to pause and fix
2. **HIGH from security or quant** → DM executor with fix requirement
3. **HIGH from code/arch** → queue for next checkpoint
4. **MEDIUM / LOW** → log, address in cleanup

### DM Protocol (all via SendMessage)

```python
# Team lead → executor (blocker)
SendMessage(to="gsd-executor", summary="blocker from auditor",
  message="BLOCKER from auditor-sec: [finding]. Fix before continuing.")

# Team lead → executor (advisory)
SendMessage(to="gsd-executor", summary="advisory finding",
  message="ADVISORY from auditor-code: [finding]. Address at next commit boundary.")

# Auditor → team lead (finding) — auditors do this themselves
SendMessage(to="team-lead", summary="post-commit audit results",
  message="POST-COMMIT AUDIT [hash]:\nFiles: [...]\nCRITICAL: ...\nHIGH: ...\nMEDIUM: ...")

# Team lead → auditor (cross-check request)
SendMessage(to="auditor-quant", summary="verify arch finding",
  message="auditor-arch flagged X — can you verify the math is actually wrong?")
```

### Cross-Auditor Collaboration (MANDATORY DM protocol)

Auditors MUST DM each other directly for cross-domain questions. They MUST NOT
route everything through team-lead — direct peer DMs are faster and reduce team-lead load.

**CRITICAL RULE**: After every peer DM, the sender MUST also DM team-lead to say they did it.
This keeps team-lead aware of all inter-agent communication without being the bottleneck.

```python
# Step 1: auditor-arch DMs auditor-quant directly
SendMessage(to="auditor-quant", summary="check pricing module coupling",
  message="Is the tight coupling between backtester and black_scholes intentional?")

# Step 2: auditor-arch ALSO notifies team-lead (MANDATORY)
SendMessage(to="team-lead", summary="DM'd auditor-quant about BS coupling",
  message="I DM'd auditor-quant to cross-check: whether tight coupling between "
          "backtester and black_scholes is intentional or an architecture bug.")
```

When an auditor receives a peer DM and responds, they follow the same pattern:
```python
# auditor-quant responds to auditor-arch
SendMessage(to="auditor-arch", summary="BS coupling is intentional",
  message="The coupling is by design — backtester needs direct BS access for pricing.")

# auditor-quant notifies team-lead of the response
SendMessage(to="team-lead", summary="replied to auditor-arch about BS coupling",
  message="I replied to auditor-arch's question: BS coupling is intentional, not a bug.")
```

---

## Phase 3: Completion

### Step 1 — Signal auditors to stop

```python
SendMessage(to="auditor-code", summary="session complete", message="SESSION_COMPLETE")
SendMessage(to="auditor-arch", summary="session complete", message="SESSION_COMPLETE")
SendMessage(to="auditor-sec", summary="session complete", message="SESSION_COMPLETE")
SendMessage(to="auditor-quant", summary="session complete", message="SESSION_COMPLETE")
```

### Step 2 — Shutdown team members

```python
SendMessage(to="auditor-code", message={"type": "shutdown_request"})
SendMessage(to="auditor-arch", message={"type": "shutdown_request"})
SendMessage(to="auditor-sec", message={"type": "shutdown_request"})
SendMessage(to="auditor-quant", message={"type": "shutdown_request"})
```

### Step 3 — Collect and learn from findings

Gather all DMs received. Categorize:
- Real bugs found → patterns to learn via `/learn`
- False positives → patterns to exclude
- New domain checks → checklist additions

### Step 4 — Update checklists

Update `references/checklist-code.md`, `references/checklist-arch.md`,
`references/checklist-security.md`, `references/checklist-quant.md`.

---

## Standalone Audit Mode (no GSD)

When invoked with arguments like `/audit the codebase for bugs`:

1. **Skip** GSD executor — no `.planning/` needed
2. Create team and spawn 4 auditors as above
3. Auditors do initial scan only (no commit watch loop)
4. Team lead collects findings, triages, presents to user
5. Optionally: team lead creates fix tasks and assigns to a fixer agent

---

## Completion Criteria

- [ ] All auditors have reported initial findings
- [ ] All `CRITICAL` findings fixed and re-verified
- [ ] All `HIGH` security/quant findings fixed
- [ ] Patterns learned and checklists updated
- [ ] Final test suite passes (if fixes were made)

**No maximum iteration count.** Runs until 100% complete.

---

## Key Invariants

- **ALWAYS use TeamCreate** — never bare `Agent()` calls
- **All agents specify `team_name`** — so they can use `SendMessage`
- **Never use Haiku** — all agents use Sonnet 4.6
- **Auditors DM team-lead** — never print to stdout expecting someone reads it
- **Cross-auditor DMs are MANDATORY** — when a finding touches another auditor's domain, DM them directly to cross-check. Do NOT route everything through team-lead.
- **Every peer DM must be reported to team-lead** — after DMing another agent, ALWAYS send a follow-up DM to team-lead saying "I DM'd auditor-X to cross-check: [what]". Team-lead must have full visibility of all inter-agent communication.
- **Executor pauses on CRITICAL** — must fix before continuing
- **Re-audits are targeted** — only changed files after initial scan
- **Checklists grow** — every session makes future sessions smarter
