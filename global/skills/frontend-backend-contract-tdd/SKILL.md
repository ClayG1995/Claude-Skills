---
name: Frontend-Backend Contract TDD (Consumer-Driven)
auto_read_when: Any task involves GUI, user interaction, frontend component, API endpoint, response shape, Pydantic model, types.ts, dashboard, page, display, or mentions "user sees / user clicks / user interacts".
priority: critical
---

# Frontend-Backend Contract TDD

## The Invariant

**Any change that touches the GUI or the frontend-backend API contract MUST start with a failing frontend test. Backend changes are only done when that test goes green. Build must break on contract drift.**

This is non-negotiable. Skip-the-pattern is the anti-pattern. The cost of enforcing it is small; the cost of missing it is architectural drift, missed features in the GUI, and operator frustration.

## Why This Skill Exists

This skill was created because the pattern was repeatedly missed across phases despite memory entries instructing otherwise. The user's framing: *"We 100% only interact with GUI. If changes have remotely anything to do with anything anywhere in the GUI/frontend OR user interaction, we MUST ensure frontend/backend congruency."*

AEGIS audit (2026-04-11) confirmed the drift empirically:
- F-01-004: Frontend-backend contract churn indicates unstable boundary
- S-GH-003: `frontend/src/api/types.ts` (31 changes) and `src/api/models.py` (22 changes) show parallel high churn — hand-maintained contract

The solution is mechanical enforcement, not more discipline.

## When This Skill Applies

**ALWAYS, when any of these are true:**
- The task modifies a React component, page, or state store
- The task modifies `frontend/src/api/types.ts` or any file in `frontend/src/api/`
- The task modifies `src/api/models.py` or any Pydantic response model
- The task modifies a FastAPI route in `src/api/routes/`
- The task adds a new API endpoint or changes an existing one
- The task is described in terms of "user sees", "user clicks", "display", "button", "show", "panel"
- The task involves WebSocket messages exchanged between frontend and backend
- The task mentions "dashboard", "page", "GUI", "frontend", "UI"

**If in doubt, apply it.** False-positive application costs 1 extra test; false-negative costs a contract drift bug.

## The Pattern

### Step 1 — RED: failing frontend test

Write the test BEFORE any backend code. Test asserts the frontend's expected contract.

**Preferred test level: Integration (Level 2)** — spins up real FastAPI in-process. This catches mock drift that unit tests hide.

```typescript
// frontend/src/pages/BacktestPage.test.tsx
import { startTestBackend } from "@/test/backend-fixture";

describe("BacktestPage contract", () => {
  let backend: TestBackend;
  beforeAll(async () => { backend = await startTestBackend({ mockPolygon: true }); });
  afterAll(async () => { await backend.stop(); });

  test("displays Sharpe ratio from real backend response", async () => {
    render(<BacktestPage baseUrl={backend.url} />);
    fireEvent.click(screen.getByText(/Run/));
    // Assert on REAL backend response shape, not a hand-written mock
    expect(await screen.findByText(/Sharpe:/)).toBeVisible();
    expect(backend.lastResponse).toMatchObject({ sharpe_ratio: expect.any(Number) });
  });
});
```

For lighter changes (component-local, no new endpoint), a vitest unit test with explicit mock is acceptable:

```typescript
test("renders Sharpe ratio", async () => {
  mockApi.get("/backtest/run").returns({ sharpe_ratio: 1.2 });
  render(<BacktestPage />);
  expect(await screen.findByText("Sharpe: 1.2")).toBeVisible();
});
```

### Step 2 — types.ts first

Update `frontend/src/api/types.ts` to declare the shape the test depends on.

**After Phase 12.5 ships:** types.ts is auto-generated from `/openapi.json` — do NOT hand-edit. Instead, update the Pydantic model so codegen produces the new type, then re-run `npm run codegen:types`.

### Step 3 — Run the test. CONFIRM IT FAILS.

This is the RED step. Skipping it means you wrote a test that "passes" for the wrong reason (maybe the mock was wrong, maybe the render doesn't need the data, maybe nothing is actually asserted).

```bash
cd frontend && npm run test -- BacktestPage
# Expect FAIL — component cannot find sharpe_ratio in response
```

### Step 4 — GREEN: backend satisfies the contract

Update Pydantic model and/or route to return the expected data.

```python
# src/api/models.py
class BacktestResponse(BaseModel):
    sharpe_ratio: float  # NEW
    trades: list[Trade]

# src/api/routes/backtest.py — return sharpe_ratio in response
```

Re-run the frontend test. Confirm GREEN.

### Step 5 — Verify in real GUI

**Do not claim "done" on test-pass alone.** Start the dev server, open the page in a browser, verify the feature is visible to a human.

```bash
python scripts/run_spy_insurance_gui.py
# Open http://localhost:5173/backtest — confirm Sharpe ratio shows
```

If the GUI doesn't reflect the change, something is still broken. Common causes: TanStack Query cache, stale build, wrong field name in component.

### Step 6 — Atomic commit

Frontend and backend changes go in the SAME commit. Never split:
- ❌ Commit 1: "feat: add sharpe_ratio to backtest response" (backend only)
- ❌ Commit 2: "feat: display sharpe_ratio in UI" (frontend only, later)
- ✅ Commit 1: "feat: expose and display sharpe_ratio in backtest results" (both)

If the commits must be split for review purposes, they must at least go in the same PR and must be merged together.

## Anti-Patterns (Real Failures That Have Happened)

### 1. Backend-first, frontend-later
The v5 → v7 signal engine upgrade shipped for multiple phases before Phase 3.2 had to retroactively update the frontend. This is the canonical failure this skill exists to prevent.

### 2. Hand-written mocks that agree with the backend mocks
Frontend unit tests mock `{sharpe: 1.2}`. Backend unit tests mock returning `{sharpe: 1.2}`. Both pass. Reality: backend actually returns `{sharpe_ratio: 1.2}`. Both mocks are wrong but they agree.

**Fix:** use Level 2 integration tests (real in-process FastAPI) or OpenAPI-generated types so mocks derive from the real contract.

### 3. Claiming "done" without verifying the GUI
CI passes. Tests green. Commit shipped. But the feature isn't visible because of a TanStack Query stale cache, a typo in the component, or a wrong route. The human who requested the change sees no change.

**Fix:** Step 5 (verify in browser) is mandatory. Take a screenshot if needed.

### 4. Ignoring the rule for "small" changes
"It's just a minor tweak." Minor tweaks are where contract drift starts. Apply the rule uniformly.

### 5. Updating types.ts by hand after Phase 12.5 ships
Post-codegen, `types.ts` is generated. Hand edits get overwritten. If you need a new type, update the Pydantic model and regenerate.

## Mechanical Enforcement (Current Project)

1. **SPECIAL-FLOWS.md** (at `.paul/SPECIAL-FLOWS.md`) declares this skill REQUIRED for work types: `frontend change`, `backend API change`, `new endpoint`, `component update`. PAUL UNIFY audits invocation and logs gaps.

2. **CI (Phase 12)** — contract tests run on every push/PR. Missing test or failing contract fails the build.

3. **OpenAPI codegen (Phase 12.5)** — `types.ts` auto-generated from `/openapi.json`. Hand-edits are forbidden. Build step: `npm run codegen:types` regenerates and a dirty `types.ts` after regen = fail.

4. **Convention enforcement test** — pytest test asserts:
   - Every FastAPI route has a declared `response_model`
   - Every `response_model` Pydantic class has a matching exported TypeScript type
   - No hand-edits to codegen'd `types.ts` (checksum validation)

5. **Pre-commit hook (optional, Phase 17)** — regenerates `types.ts` on every commit that touches Pydantic models; fails commit if regeneration produces a diff not included in the commit.

## Quick Reference — Before Starting Any GUI/API Task

- [ ] Read this skill file in full if not already loaded
- [ ] Identify every affected contract point (types.ts, models.py, route, component)
- [ ] Write failing frontend test FIRST
- [ ] Confirm test FAILS before writing backend code
- [ ] Backend changes GREEN the test
- [ ] Verify in browser manually
- [ ] Atomic commit (frontend + backend together)
- [ ] If post-Phase-12.5: run `npm run codegen:types` instead of hand-editing types.ts

## Cross-References

- Project decision: `.paul/PROJECT.md` → Key Decisions table
- PAUL special flows: `.paul/SPECIAL-FLOWS.md`
- Memory entry: `memory/feedback_frontend_first_contracts.md`
- Foundation phase: `.paul/phases/12.5-contract-testing-foundation/` (once created)
- AEGIS audit finding: `.aegis/findings/architect.md` → F-01-004
