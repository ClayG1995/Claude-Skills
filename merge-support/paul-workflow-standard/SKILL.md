# PAUL Workflow Standard (GSD retired)

**Trigger:** starting any phase, plan, or milestone on either tt-btc-bot-v3 or SPY-Insurance-Bot; merging the two codebases in the future.

**The invariant:** PAUL is the sole workflow framework. GSD has been retired. Every phase lives in `.paul/phases/<n-slug>/`. No `.planning/<phase-*>/` directories for new work.

---

## Framework decision — resolved

| | Pre-decision state | Current standard |
|---|---|---|
| tt-btc-bot-v3 | PAUL + GSD coexisting | **PAUL only** |
| SPY-Insurance-Bot | PAUL only | **PAUL only** |
| Unified post-merge | Open question | **PAUL only** |

GSD artifacts removed from `~/.claude/commands/gsd/`, `~/.claude/agents/gsd-*`, and both aggregate branches. Legacy `.planning/` directories in repo roots remain as **historical artifact** — treat them as read-only archive; do not add to them.

---

## Canonical workflow

For every unit of work, regardless of size:

| Scope | Command sequence |
|-------|------------------|
| Trivial (typo, version bump) | direct commit, skip framework |
| Feature / bugfix | `/paul:discuss` → `/paul:plan` → `/paul:apply` → `/paul:verify` → `/paul:unify` |
| Research / discovery | `/paul:discover` → integrate into `/paul:plan` |
| Infrastructure / audit | Same as feature; treat audit findings as phases |
| Cross-session resumption | `/paul:pause` → `/paul:resume` |
| Milestone completion | `/paul:complete-milestone` |

Mandatory skills declared in `.paul/SPECIAL-FLOWS.md` (PAUL UNIFY audits invocation):
- `frontend-backend-contract-tdd` — any GUI/API work
- `security-review` — auth, secrets, user input, endpoints
- `tdd-workflow` — universal for source code changes
- `async-reliability-patterns` — background tasks, retry, locks

---

## Non-negotiable invariants

### 1. `.paul/` is the only workflow root

```
.paul/
├── PROJECT.md              ← single source of truth for project scope
├── ROADMAP.md              ← phase list
├── STATE.md                ← current status + deviations
├── SPECIAL-FLOWS.md        ← mandatory skill declarations
├── HANDOFF-YYYY-MM-DD-*.md ← session handoffs (all handoffs live here)
├── phases/
│   └── <n-slug>/
│       ├── PLAN.md
│       ├── STATE.md        ← phase-local state
│       ├── RESEARCH.md     ← from /paul:discover
│       └── handoffs/
└── learned-skills/         ← lessons captured from completed phases
```

No parallel `.planning/` tree for new work. No GSD phase directories.

### 2. One phase, one directory

`.paul/phases/17-long-running-debt/` is the one place this phase lives. Do not duplicate into `.planning/phase-17/`. If you find a phase in both, the `.paul/` version wins — archive `.planning/phase-17/` into `.paul/phases/17-*/archive-gsd/` for reference, then remove from working tree.

### 3. Handoffs are framework-agnostic, PAUL-located

All handoff files use the pattern `.paul/HANDOFF-YYYY-MM-DD-<slug>.md`, regardless of whether the originating work was a PAUL phase, a spike, or a cross-session context dump. One location, one convention.

### 4. Learned skills funnel into `.paul/learned-skills/`

Not `.claude/skills/learned/` (SPY legacy artifact) and not the global `~/.claude/skills/learned/`. Project-specific lessons live in `.paul/learned-skills/`. When a lesson is general enough, promote it to global (`~/.claude/skills/<name>/SKILL.md`) and replace the project file with a one-line pointer.

### 5. `SPECIAL-FLOWS.md` is the mandatory-skill registry

Any "must-use-skill-X for task-type-Y" rule goes in `.paul/SPECIAL-FLOWS.md`. PAUL UNIFY validates invocation and logs deviations in `.paul/STATE.md`. Do not encode mandatory skill rules in CLAUDE.md only — put the declaration in SPECIAL-FLOWS.md and reference it from CLAUDE.md.

### 6. Pre-commit hook to block `.planning/<phase-*>/` creation

```bash
# scripts/check_no_gsd_phase.sh
#!/usr/bin/env bash
set -e
if git diff --cached --name-only | grep -qE '^\.planning/phase-'; then
    echo "FAIL: new .planning/phase-* directory detected; GSD is retired."
    echo "Create the phase in .paul/phases/<n-slug>/ instead."
    exit 1
fi
```

Wire into `.pre-commit-config.yaml`:
```yaml
- id: no-gsd-phases
  name: Block new .planning/phase-* directories
  entry: scripts/check_no_gsd_phase.sh
  language: script
  always_run: true
  pass_filenames: false
```

---

## Anti-patterns

1. **Creating `.planning/phase-N/` for new work** — GSD is retired; use `.paul/phases/`. The pre-commit hook above catches this.
2. **`/gsd:*` slash-commands in documentation** — they no longer exist. References in old docs are historical; in new docs they are a bug.
3. **Keeping parallel PAUL + GSD phase for the same work** — legacy state. Migrate the GSD one into `.paul/` and delete.
4. **Handoffs scattered across `.planning/` and `.paul/`** — one directory: `.paul/`.
5. **"PAUL is for features, GSD for infrastructure"** — old dichotomy, no longer valid. PAUL handles both; research-heavy work uses `/paul:discover` + `/paul:research`.
6. **Learned skills in three locations** — consolidate to `.paul/learned-skills/` (project) and `~/.claude/skills/learned/` (global). Never `.claude/skills/learned/` inside the repo.

---

## Merge-time checklist (when tt-btc and SPY projects unify)

- [ ] Both repos' `.paul/PROJECT.md` reconciled into one
- [ ] Phase directories from both repos under `.paul/phases/` with unique IDs (renumber as needed)
- [ ] One `.paul/SPECIAL-FLOWS.md` — unify mandatory-skill declarations (stricter wins)
- [ ] One `.paul/ROADMAP.md` — merge phase lists with clear ownership (BTC / SPY / shared)
- [ ] All handoffs in one `.paul/` dir (unique filenames via date+slug)
- [ ] Legacy `.planning/` archived under `.paul/phases/archive/legacy-planning/`
- [ ] Pre-commit hook `no-gsd-phases` active in the unified repo
- [ ] CLAUDE.md references `.paul/` as workflow root; no `.planning/` exemption needed

---

## Retirement note

This skill replaces the prior `paul-gsd-workflow-unification/` skill (which described coexistence). That skill is now historical — the question it addressed ("which framework for what work") is resolved: **PAUL, always.**
