---
name: Frontend-first contract TDD (Consumer-Driven)
description: ANY change touching GUI/user-interaction requires failing frontend test FIRST, then backend work greens it. Build breaks on contract drift.
type: feedback
originSessionId: 506a3dd5-76b8-4d13-99d9-4ef654e4b66d
---
**The rule (non-negotiable):**

Any change that touches the GUI, user interaction, or the frontend-backend API contract MUST start with a failing frontend test. Backend work is only "green" once that test passes. Build must break on contract drift.

**Why (persistent pain point):**

The user has corrected this pattern multiple times. Phase 3.1 upgraded the signal engine to v7 but the frontend was never updated — mismatch went unnoticed for multiple phases until Phase 3.2 was inserted to fix it. AEGIS audit (2026-04-11) surfaced this as F-01-004 (contract drift) with signal S-GH-003 (types.ts 31 changes, models.py 22 changes in 6 months — manually maintained). User explicitly said my repeated failure to apply this pattern is the issue they keep hitting.

**User's explicit framing:** "We 100% only interact with GUI. If changes have remotely anything to do with anything anywhere in the GUI/frontend OR user interaction, we MUST ensure frontend/backend congruency. This is TDD — tests don't directly test backend, they test frontend send/receive from backend."

**How to apply — ALWAYS, not sometimes:**

1. **Detect GUI touch early.** If a task mentions: dashboard, page, component, endpoint, API response, field, display, button, interaction, UI, frontend — this rule applies. Do not proceed without the contract test step.

2. **Write failing frontend test FIRST.** Use vitest + testing-library (unit) OR in-process FastAPI integration test (Level 2) — Level 2 is preferred for this project because it catches mock drift. The test declares what the frontend expects.

3. **Frontend types first.** Update `frontend/src/api/types.ts` to declare the expected shape. If Phase 12.5 (OpenAPI codegen) has shipped, regenerate types from OpenAPI instead of hand-editing.

4. **Run the test. Confirm it FAILS.** This is the RED step — skipping it means you haven't actually verified the test works.

5. **Backend greens it.** Update Pydantic models + FastAPI route to satisfy the contract. Run test. Confirm GREEN.

6. **Verify in real GUI.** Start dev server, visit the actual page, confirm the feature is visible to a human. Do not claim "done" on test-pass alone.

7. **Commit includes both frontend + backend changes in the same atomic commit.** Never split the contract change across commits.

**Anti-patterns (the actual failures that have happened):**

- Updating backend first, then "remembering" to update frontend later → types drift silently
- Claiming "done" after backend tests pass without verifying the GUI
- Splitting frontend and backend commits → one ships without the other
- Using hand-written mocks in frontend tests that agree with backend mocks (both wrong, both agree with each other)
- Assuming the user will notice missing GUI updates — they do, they get frustrated, and this creates deferred work

**Mechanical enforcement (current project):**

- `.paul/SPECIAL-FLOWS.md` declares this skill required for GUI/API work
- PAUL UNIFY audits skill invocation per phase
- CI (Phase 12) runs contract tests on every push — fails build on drift
- OpenAPI codegen (Phase 12.5) eliminates hand-maintained types.ts drift class
- Convention test: "every Pydantic response_model has matching exported TS type"

**Cross-reference:** skill file at `~/.claude/skills/frontend-backend-contract-tdd/SKILL.md` — read this before any GUI/API task.
