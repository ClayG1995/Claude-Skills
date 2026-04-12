# PAUL + GSD Workflow Unification

**Trigger:** starting a new phase, plan, or milestone while both PAUL and GSD workflows are active in the merged repo.

**The invariant:** one phase lives in one framework. Never in both. Every framework command (/paul:plan, /gsd:plan-phase) has exactly one canonical output location; no ghost `.paul/` vs `.planning/` phase for the same work.

---

## Current state

| Concern | tt-btc-bot v3 | SPY-Insurance-Bot |
|---------|---------------|-------------------|
| Primary framework | **Both** PAUL + GSD (coexist) | PAUL |
| Planning dir | `.planning/` (GSD) + `.paul/` (PAUL) | `.paul/` only |
| Phase commands | `/gsd:plan-phase`, `/paul:plan` | `/paul:plan` |
| Phase numbering | `.planning/{phase-n}/` | `.paul/phases/{n-description}/` |
| Handoff | `.paul/HANDOFF-YYYY-MM-DD-*.md` | same pattern |
| Learned skills | `.paul/learned-skills/` | `.claude/skills/learned/` (local to SPY) + `.paul/learned-skills/` target |
| Workflow reference | `paul-framework/workflows/*.md` | same |
| Special flows | N/A | `.paul/SPECIAL-FLOWS.md` — PAUL UNIFY audits invocation |

**Observation:** tt-btc runs PAUL *and* GSD concurrently, which has produced duplicated phase tracking (e.g. "Phase 49 AEGIS audit" appears in both `.planning/phase-49/` and `.paul/phases/...`). SPY is clean on PAUL.

---

## Non-negotiable invariants

### 1. One phase, one framework

Each phase declares its framework in the phase directory name:

```
.paul/phases/17-long-running-debt/         ← PAUL phase
.planning/phase-49-aegis-audit/            ← GSD phase
```

No phase lives in both. If you need to port a phase between frameworks, rename + archive, don't duplicate.

### 2. PAUL is the default for new product work; GSD is for infrastructure

Rationale:
- PAUL excels at feature lifecycles (discuss → plan → apply → verify → unify) with built-in UAT steps
- GSD excels at autonomous multi-phase execution (roadmap → phase → plan → execute) and research-heavy upfront work
- Decision rule: if the work is **user-facing** and has UAT criteria, use PAUL. If it's **infrastructure/research** (migrations, audits, reverse engineering), use GSD.

Codify in a merged `CLAUDE.md` section:

```markdown
## Workflow Framework Selection

- **User-facing feature or bugfix** → `/paul:discuss` → `/paul:plan` → `/paul:apply` → `/paul:verify`
- **Infrastructure / research / audit** → `/gsd:discuss-phase` → `/gsd:plan-phase` → `/gsd:execute-phase` → `/gsd:verify`
- **Trivial change** (typo, version bump) → direct commit, skip both frameworks
```

### 3. Learned skills are canonicalized to one location

Both frameworks emit "learned skills" — encode the lesson in `.paul/learned-skills/` only. Delete any duplicate in `.claude/skills/learned/` (which is a SPY artifact from before PAUL's learned-skills folder existed).

Post-merge:
```
/.paul/learned-skills/          ← canonical
/.planning/                     ← GSD workspace, no learned-skills subfolder
/.claude/skills/                ← project-local skills only (e.g. trading-pipeline-safety)
```

### 4. `SPECIAL-FLOWS.md` applies globally

SPY's `.paul/SPECIAL-FLOWS.md` declares mandatory skills (frontend-backend-contract-tdd, security-review, tdd-workflow, async-reliability-patterns). Post-merge, **keep SPECIAL-FLOWS.md at `.paul/` root**, and have GSD phases also reference it (GSD has no equivalent, adopt PAUL's here).

### 5. One handoff format

Both use `HANDOFF-YYYY-MM-DD-<slug>.md`. Keep all handoffs in `.paul/` regardless of framework:

```
.paul/HANDOFF-2026-04-12-v0.3-performance.md    ← from tt-btc (PAUL)
.paul/HANDOFF-2026-04-10-milestone-v2.md        ← from SPY (PAUL)
.paul/HANDOFF-2026-05-01-dual-strategy.md       ← from GSD phase, still lives here
```

### 6. Pre-commit hook blocks dual-framework phase creation

Add a hook that scans for phase dirs with the same name in both `.paul/phases/` and `.planning/phase-*/`:

```bash
# .pre-commit-config.yaml
- id: no-dual-framework-phases
  name: Block phase existing in both PAUL and GSD
  entry: scripts/check_no_dual_phase.sh
  language: script
  always_run: true
```

---

## Anti-patterns

1. **"Use both for the same phase to double-check"** — produces conflicting STATE.md + state.json, wasted cycles.
2. **Renaming a PAUL phase to GSD mid-flight** — handoff docs break, agent context lost.
3. **Keeping `.claude/skills/learned/` in sync with `.paul/learned-skills/` manually** — drift guaranteed. Pick one.
4. **Workflow switching mid-phase** — finish in the framework you started, write a handoff, then the next phase can switch.
5. **Merging two SPECIAL-FLOWS.md files** — the rules inside them are already global per project; unify by picking the stricter rule (usually SPY's).

---

## Merge-time checklist

- [ ] CLAUDE.md has "Workflow Framework Selection" section with the decision rule
- [ ] `.paul/SPECIAL-FLOWS.md` retained and applies to GSD phases too
- [ ] `.claude/skills/learned/` purged; its content moved into `.paul/learned-skills/`
- [ ] Pre-commit hook `no-dual-framework-phases` live
- [ ] All existing phases audited — each in exactly one framework directory
- [ ] `paul-framework/workflows/` reachable from both `/paul:*` and `/gsd:*` phase commands
- [ ] One HANDOFF format; all handoffs under `.paul/`
- [ ] GSD `/gsd:map-codebase` output kept under `.planning/codebase/`; PAUL `paul:map-codebase` removed (redundant) or aliased to GSD
