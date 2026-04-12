# Specialized Flows

**Project:** SPY Trading Platform
**Created:** 2026-04-11
**Last Updated:** 2026-04-11

This file declares which skills, commands, or workflows are required for specific work types. PAUL UNIFY audits invocation per phase and logs gaps in STATE.md Deviations.

---

## Project-Level Dependencies

Skills and commands that apply to this project's work.

| Work Type | Skill/Command | Priority | When Required | Notes |
|-----------|---------------|----------|---------------|-------|
| GUI change — component, page, state store, styling | `frontend-backend-contract-tdd` | **required** | Before writing any frontend code that touches API data | Failing test first, backend greens it |
| Backend API change — Pydantic model, route, response shape | `frontend-backend-contract-tdd` | **required** | Before modifying any file in `src/api/` that changes response contract | Frontend contract test must exist and fail first |
| New endpoint | `frontend-backend-contract-tdd` | **required** | Before implementing the route | Consumer (frontend test) defines the contract |
| WebSocket message change | `frontend-backend-contract-tdd` | **required** | Before changing WS payload shape | Frontend receives, so frontend test drives |
| User interaction flow — form, wizard, multi-step | `frontend-backend-contract-tdd` | **required** | Before any code change | End-to-end user flow verified in browser |
| Frontend-only change (styling, layout with no API touch) | `frontend-backend-contract-tdd` | optional | Informational | Skip only if zero API interaction |
| Pure backend internal logic (no API contract change) | `frontend-backend-contract-tdd` | optional | Informational | Skip if no externally observable behavior change |
| Pure backend internal logic (no API contract change) | `tdd-workflow` | **required** | Before implementation | Unit test first; skipping TDD is NOT permitted for non-trivial work |
| Bug fix (any layer) | `tdd-workflow` | **required** | Write failing test reproducing the bug BEFORE fixing | Red→green proves the fix works and prevents regression |
| Refactor (any layer) | `tdd-workflow` | **required** | Existing tests must pass before and after | Tests are the safety net that allow refactor without regression |
| Security-sensitive code | `security-review` | required | Before adding auth, handling user input, or secrets | See ~/.claude/skills/security-review/ |
| **ALL source code changes** | **`tdd-workflow`** | **required (UNIVERSAL)** | **Before writing ANY implementation code** | **Failing test FIRST, red→green→refactor; applies to all non-GUI work; GUI/API work ALSO requires `frontend-backend-contract-tdd`** |
| Async reliability patterns | `async-reliability-patterns` | required | When touching `asyncio.create_task`, retry logic, locks, service availability | ~/.claude/skills/async-reliability-patterns/ |

**Priority Legend:**
- `required` - Gap documented in STATE.md Deviations if not invoked during UNIFY
- `required (UNIVERSAL)` - Applies to EVERY phase, EVERY plan, EVERY piece of source code. Gap documented on ANY source-code commit without associated test.
- `optional` - Informational only, no gap logged

**CRITICAL: TDD is UNIVERSAL and NON-NEGOTIABLE.** Every source code change — feature, bugfix, refactor, anywhere in the stack — requires a failing test first. The only exceptions are pure configuration changes, documentation, and dependency bumps. PAUL UNIFY MUST verify test-companion pattern and log deviation for any source change lacking a paired test commit.

---

## Phase Overrides

Skills needed for specific phases beyond project-level defaults.

| Phase | Additional Skills | Notes |
|-------|-------------------|-------|
| 11 (Cascade Resilience) | `async-reliability-patterns`, `long-running-operation-safety` | Timeouts, circuit breaker hysteresis, HTTP retry patterns |
| 12 (CI/Coverage Enforcement) | — | No additional skills; this phase is where CI gets teeth |
| **12.5 (Contract Testing Foundation)** | `frontend-backend-contract-tdd`, `convention-enforcement-tests` | This phase IS the mechanical enforcement of the contract-tdd rule |
| 13 (Security Hardening) | `security-review`, `trust-boundary-enforcement`, `frontend-backend-contract-tdd` | JWT storage changes are GUI-touching |
| 14 (Operator Continuity) | — | Documentation deliverable |
| 15 (Hygiene Batch) | `frontend-backend-contract-tdd` (for any GUI touch in batch items) | Several batch items touch settings/UI |
| 16 (Investigation & Coverage Gaps) | `tdd-workflow`, `frontend-backend-contract-tdd` | Chaos test coverage uses the same pattern |
| 17 (Long-Running Debt) | `frontend-backend-contract-tdd`, `defensive-model-evolution` | Completes the codegen migration started in 12.5 |

---

## Templates & Assets

Reference templates, assets, or external resources for this project.

| Asset Type | Location | When Used |
|------------|----------|-----------|
| AEGIS audit report | `.aegis/report/AEGIS-REPORT.md` | Reference for v3.1 milestone work |
| AEGIS remediation roadmap | `.aegis/report/05-remediation-roadmap.md` | Sprint-by-sprint remediation plan |
| CTM basket spec (active) | `.planning/ctm_basket_spec_v9.md` | All signal changes must align |
| Global CLAUDE.md | `~/.claude/CLAUDE.md` | Global skill list and auto-read rules |
| Project CLAUDE.md | `CLAUDE.md` | Project-specific architecture and conventions |
| Frontend contract TDD skill | `~/.claude/skills/frontend-backend-contract-tdd/SKILL.md` | Mandatory read before any GUI/API work |

---

## Verification Checklist

During UNIFY, confirm:
- [ ] Required skills were invoked for matching work types
- [ ] `frontend-backend-contract-tdd` invoked for every GUI/API-touching task in the phase
- [ ] Contract tests exist and passed in CI (once Phase 12 active)
- [ ] Gaps documented in STATE.md Deviations section
- [ ] Patterns updated if intentional deviation is now standard

### Skill Audit Template

Use this during UNIFY to track invocations:

| Expected Skill | Invoked? | Gap? | Notes |
|----------------|----------|------|-------|
| frontend-backend-contract-tdd | ✓/○ | Yes/- | Which files touched, whether test-first was followed |
| security-review | ✓/○ | Yes/- | Whether security-review ran before auth changes |
| tdd-workflow | ✓/○ | Yes/- | Whether tests existed before implementation |

---

## Amendment History

| Date | Change | Reason |
|------|--------|--------|
| 2026-04-11 | Initial creation | v3.1 milestone started with mechanical contract-tdd enforcement |

---

*Generated by `/paul:flows` or manually maintained*
*Reference: ~/.claude/paul-framework/references/specialized-workflow-integration.md*
