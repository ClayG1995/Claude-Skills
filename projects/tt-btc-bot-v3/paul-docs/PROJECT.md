# tt-btc-bot-remediation

## What This Is

Apply AEGIS remediation playbooks (v0.1 COMPLETE) and follow-on reliability/observability work uncovered in production use.

## Core Value

v0.1 closed 48 AEGIS findings before deploy. v0.2 fixes production-observed ML/persistence/logging bugs that surfaced after first VPS launch (2026-04-08 onward) — model retrain runaway, fallback selection non-determinism, state cache corruption, and the lack of a claude-code-readable error log.

## Current State

| Attribute | Value |
|-----------|-------|
| Type | Application (remediation + reliability) |
| Version | 0.2.0 |
| Status | Planning |
| Last Updated | 2026-04-12 |

## Requirements

### Core Deliverables

**v0.1 (complete):**
- 9 playbooks applied, 48 findings closed, CLAUDE.md guardrails + POST_DEPLOY_ACTIONS.md

**v0.2 (active):**
- ML retrain orchestrator hardened (sample-count floor, retrain throttling, `last_retrain` surfaced, drift metrics rendered)
- Deterministic fallback model selection (ranked by latest AUC/samples, not random)
- Persistence integrity: atomic `.bak`, corruption detection, startup health check, graceful BS snapshot hydration
- Error log aggregator: dedicated `errors.log` with dedup (`xN` counter), separate `warn-expanded.log`, rotation, claude-code readable

### Active (In Progress)

- [ ] v0.2 Phase 1 — ML reliability (Plan 01)
- [ ] v0.2 Phase 1 — Persistence hardening (Plan 02)
- [ ] v0.2 Phase 1 — Error log aggregator (Plan 03)

### Out of Scope

- New ML features (new indicators, new model families)
- New trading logic
- Frontend visual redesign beyond what's needed to render new metrics

## Constraints

### Technical Constraints

- Maintain all AEGIS guardrails (see CLAUDE.md Security & Reliability Guardrails)
- State file changes MUST bump `CURRENT_SCHEMA_VERSION` + migration
- Atomic writes via `_atomic_json_write()` + `_state_file_lock`
- No logging of JWT tokens (F-SEC-003/009)
- TDD where feasible

### Business Constraints

- v0.2 deploys to VPS after merge (deploy window, flat position)
- Must not degrade v0.1 guardrail coverage

## Key Decisions

| Decision | Rationale | Date | Status |
|----------|-----------|------|--------|
| Route AEGIS remediation through PAUL | AEGIS Phase 8 output targets PAUL execution | 2026-04-11 | Active |
| Open v0.2 for post-launch reliability fixes | v0.1 milestone COMPLETE; new issues are net-new scope | 2026-04-12 | Active |
| Split v0.2 Phase 1 into 3 plans | 3 distinct subsystems (ML / persistence / logging) | 2026-04-12 | Active |

## Success Metrics (v0.2)

| Metric | Target | Current | Status |
|--------|--------|---------|--------|
| ML fallback events per day | < 1 | ~5-20 | Not started |
| State cache corruption recovery | automatic | manual/none | Not started |
| Errors visible in dedicated log | 100% | mixed in bot.jsonl | Not started |
| Retrain sample-count floor enforced | yes | no (210-sample retrain shipped) | Not started |

## Tech Stack / Tools

| Layer | Technology | Notes |
|-------|------------|-------|
| Backend | Python 3.12 + FastAPI | PyJWT, PyDantic, Pandas |
| Frontend | React 19 + Vite | TypeScript, Zustand, Zod |
| Execution | TastyTrade SDK v11 | OAuth, DXLink streaming |
| Deploy | systemd + bash | Deploy after v0.2 merge |

---
*Updated: 2026-04-12*
