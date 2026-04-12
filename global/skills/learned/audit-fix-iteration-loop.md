# Continuous Audit — /audit Command Pattern

**Extracted:** 2026-02-13  
**Updated:** 2026-04-08  
**Context:** Post-implementation quality assurance in multi-agent workflows with GSD execution

## The Pattern

`/audit` is a single command that wraps `/gsd:do` with 4 persistent real-time auditors. GSD provides the execution engine (atomic commits, plan tracking, documentation). Auditors watch every commit and DM findings to the team lead. After completion, patterns are learned and the skill checklists are updated.

**Key insight:** `/gsd:do` is the executor. Auditors are observers. The skill is invoked by `/audit`, not by running `/gsd:do` alone.

## Team Structure

| Role | Model | Responsibility |
|------|-------|----------------|
| Team Lead (you) | sonnet-4-6 | Orchestrate, triage DMs, unblock executor |
| code-reviewer | sonnet-4-6 | Quality, patterns, DRY, complexity |
| architect | sonnet-4-6 | Design, coupling, layer violations |
| security-reviewer | sonnet-4-6 | OWASP Top 10, injection, secrets |
| quant | sonnet-4-6 | Domain correctness, formulas, financial math |
| /gsd:do | sonnet-4-6 | GSD execution engine — NOT a separate agent |

**Never use Haiku. Never set a max iteration count.**

## Execution Flow

### Phase 1: Launch
1. Invoke `Skill("gsd:do", run_in_background=true, name="gsd-worker")`
2. Launch all 4 auditors in parallel (background), each running:
   - **Initial audit** of full codebase for their domain
   - **Commit watch loop**: `git log --oneline -1` every 5 seconds, diff on change, audit changed files only, DM team lead

### Phase 2: Triage Loop (team lead)
- `CRITICAL` from any auditor → DM gsd-worker to pause and fix immediately
- `HIGH` from security/quant → DM gsd-worker with fix requirement
- `HIGH` from code/arch → queue for next natural checkpoint
- `MEDIUM`/`LOW` → log, address in cleanup phase

### Phase 3: Completion
1. Send `SESSION_COMPLETE` DM to all 4 auditors
2. Collect all findings from session
3. Run `/learn` on each real pattern found
4. Update checklist files in the `continuous-audit` skill:
   - `references/checklist-code.md`
   - `references/checklist-arch.md`
   - `references/checklist-security.md`
   - `references/checklist-quant.md`

## When to Use

- Any time running `/audit` command
- Phase has 5+ files expected to change
- Major refactor or feature implementation
- As the default execution mode for any GSD phase work

## Key Invariant

**Re-audits are targeted** — only audit changed files after each commit, never the full codebase again. Full codebase audit happens once at session start only.
