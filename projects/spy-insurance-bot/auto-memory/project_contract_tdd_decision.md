---
name: Consumer-driven contract TDD adopted for frontend-backend
description: Project committed to OpenAPI codegen + integration tests as mechanical enforcement of frontend-first TDD pattern. Phase 12.5 is the foundation work.
type: project
originSessionId: 506a3dd5-76b8-4d13-99d9-4ef654e4b66d
---
**Decision (2026-04-11):** Adopt Consumer-Driven Contract Testing pattern via OpenAPI codegen + integration tests. Skip Pact infrastructure (overkill for single-team monorepo).

**Why:** Persistent pain point — AEGIS F-01-004 (contract churn), user's repeated TDD-frontend-first feedback. Pattern without enforcement keeps getting skipped. The decision includes mechanical enforcement because rules without teeth don't hold.

**How to apply:** When any GUI/API work comes up:
1. Check `.paul/SPECIAL-FLOWS.md` — the contract-tdd skill is declared required for UI work types
2. Read `~/.claude/skills/frontend-backend-contract-tdd/SKILL.md` before starting
3. Follow consumer-first pattern: failing frontend test → backend greens it → verify GUI

**Implementation phases:**
- Phase 11: Cascade Resilience (current)
- Phase 12: CI activation (gives contract tests teeth)
- **Phase 12.5: Contract Testing Foundation** — OpenAPI codegen + integration test harness + convention tests
- Phases 13-17: all GUI-touching work must use the pattern; Phase 17 completes codegen migration

**Full decision context:** `.paul/PROJECT.md` Key Decisions table + `.paul/SPECIAL-FLOWS.md`.
