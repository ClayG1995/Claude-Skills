# Claude Skills Aggregate

**Branch:** `claude-skills-aggregate` — orphan branch, mirrored identically in both repos:
- `ClayG1995/tt-btc-bot-v3`
- `ClayG1995/SPY-Insurance-Bot`

## Purpose

Single source of truth for every Claude Code skill / rule / memory / learned pattern that applies to either trading project. Aggregated from:

| Source | Mirror path |
|--------|-------------|
| `~/.claude/CLAUDE.md` | `global/CLAUDE.md` |
| `~/.claude/rules/*.md` | `global/rules/` |
| `~/.claude/agents/*.md` | `global/agents/` |
| `~/.claude/commands/**` | `global/commands/` |
| `~/.claude/skills/*/SKILL.md` | `global/skills/` |
| `~/.claude/skills/learned/*.md` | `global/skills/learned/` |
| `~/.claude/skillsmith/**` | `global/skillsmith/` |
| `~/.claude/seed/**` | `global/seed/` |
| `~/.claude/homunculus/{instincts,evolved}` | `global/homunculus/` |
| PAUL framework (references/rules/templates/workflows) | `paul-framework/` |
| tt-btc project — `CLAUDE.md`, `.paul/learned-skills/`, `.paul/` docs, `.claude/skills/`, auto-memory | `projects/tt-btc-bot-v3/` |
| SPY project — `CLAUDE.md`, `.paul/` docs, `.claude/skills/`, auto-memory | `projects/spy-insurance-bot/` |
| **NEW:** merge-support skills (dual-project, cross-repo reconciliation) | `merge-support/` |

## Why an orphan branch

- Clean history (no product source code churn)
- Identical tree in both repos → when the projects eventually merge, `claude-skills-aggregate` merges trivially
- Safe to force-push periodic re-snapshots

## Refresh procedure

1. Check out `claude-skills-aggregate` in a worktree: `git worktree add ../skills-agg claude-skills-aggregate`
2. Re-run the aggregation (rsync-equivalent from the sources in the table above)
3. Commit with a dated message: `chore(skills): snapshot YYYY-MM-DD`
4. Mirror identical commit to the sister repo

## Navigation — the 30-second version

- **Starting a new feature?** Read `merge-support/README.md` first (cross-project invariants), then any applicable `global/skills/<name>/SKILL.md`.
- **Debugging a trading bug?** Check `projects/<repo>/auto-memory/MEMORY.md` for project-specific gotchas, then `global/skills/learned/` for process/patterns.
- **Planning / PAUL work?** `paul-framework/workflows/` has the canonical phase workflows. `global/commands/paul/` are the slash-commands. GSD has been retired — any remaining `.planning/` directories in project repos are historical archive.
- **Onboarding a new agent?** `global/agents/` is the canonical agent library; `global/rules/agents.md` is the orchestration policy.

## Merge-support skills (new — see `merge-support/`)

These were authored specifically to smooth the future tt-btc + SPY merge. Each encodes an invariant that only becomes visible when the two codebases touch:

- `dual-strategy-bot-isolation/` — running two trading strategies in one process without cross-contamination
- `cross-project-convention-reconciliation/` — how to resolve conflicting conventions (auth flow, env vars, route prefixes)
- `tenant-routing-unification/` — merging two `/api/v1/{tenant}/...` router trees
- `shared-tastytrade-session/` — one TT SDK session per user, shared across strategies
- `paul-workflow-standard/` — PAUL is the sole workflow framework; GSD retired; migration + invariants documented

## Invariant map — where to find non-negotiable rules

| Rule | Canonical source |
|------|------------------|
| 342-bar warmup (tt-btc) | `projects/tt-btc-bot-v3/CLAUDE.md` |
| Universal TDD (SPY, adopted v3.1) | `projects/spy-insurance-bot/CLAUDE.md` |
| Frontend-Backend Contract TDD (mandatory on SPY, recommended on tt-btc) | `global/skills/frontend-backend-contract-tdd/SKILL.md` |
| Circuit breaker blocks entries ONLY | `projects/tt-btc-bot-v3/CLAUDE.md` — F-APP-004 |
| Pine Script parity | `projects/tt-btc-bot-v3/CLAUDE.md` + `auto-memory/MEMORY.md` |
| JWT + replay protection on webhooks | `projects/tt-btc-bot-v3/CLAUDE.md` — F-SEC-001 |
| ORCHESTRATOR never does work (delegation-only) | `projects/tt-btc-bot-v3/auto-memory/MEMORY.md` + `global/skills/learned/orchestrator-never-does-work.md` |
