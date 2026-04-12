# Merge-Support Skills

These skills exist **only to smooth the future merge of `tt-btc-bot-v3` and `SPY-Insurance-Bot` into a unified multi-strategy trading platform.** They encode invariants that are invisible while the two codebases are separate but become load-bearing the moment they touch.

## Why these are separate from `global/skills/`

Global skills apply to any project. These skills are cross-project — they only make sense given **these two specific codebases** and their divergent conventions. Moving them to `~/.claude/skills/` would pollute the global set for unrelated projects.

## Index

| Skill | Triggered when |
|-------|---------------|
| `dual-strategy-bot-isolation/` | Adding a second strategy to a bot that already runs one. Any code that touches `bot.py`, `executor.py`, kill-switches, or circuit breakers during the merge. |
| `cross-project-convention-reconciliation/` | About to copy/port code from one project to the other. About to merge conflicting `settings.py`/`config.yaml`/env-var namespaces. |
| `tenant-routing-unification/` | Adding a route, merging FastAPI router trees, changing the tenant path prefix, reconciling auth middleware ordering. |
| `shared-tastytrade-session/` | Any code that calls `Session(client_secret, refresh_token)` or `get_event()` — both projects instantiate their own session today. |
| `paul-gsd-workflow-unification/` | Starting a new phase, plan, or milestone while both PAUL and GSD workflows are active. |

## How to use these during the merge

1. **Before the first merge PR**, read all five SKILL.md files in order of the table above. They are short by design.
2. **Per-PR**, pick the skill(s) whose trigger matches the PR scope. Quote the invariant you're upholding in the PR description.
3. **On invariant violation**, write a learned skill to `global/skills/learned/` capturing the failure mode, then update the relevant merge-support skill with a new anti-pattern.

## After the merge

Once the two codebases are unified and these invariants are either no longer separable (dual strategies have become "the one way") or have been mechanically enforced (tests, hooks, CI), **retire** this folder — move any still-useful skill to `global/skills/` and delete the rest.
