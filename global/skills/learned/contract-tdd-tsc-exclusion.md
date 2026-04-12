---
name: contract-tdd-tsc-exclusion
description: Adaptation of frontend-backend-contract-tdd when tsconfig excludes test files from type-checking. The literal "frontend test fails first" doesn't work — RED signal moves to backend Pydantic introspection + codegen drift gate + runtime zod validation.
priority: high
---

# Contract-TDD Adaptation for tsc-Excluded Test Files

**Extracted:** 2026-04-12
**Context:** React/Vite/TypeScript projects where `tsconfig.app.json` has `"exclude": ["src/**/*.test.ts", "src/**/*.test.tsx"]` (a common setup that keeps tsc fast and defers type-checking to Vitest's esbuild transform). Applies whenever `frontend-backend-contract-tdd/SKILL.md` is required.

## Problem

The literal "frontend test fails before backend ships the field" invariant from `~/.claude/skills/frontend-backend-contract-tdd/SKILL.md` assumes tsc complains when a test accesses a generated-type property that doesn't exist yet. But many React projects exclude test files from tsc entirely:

```json
// tsconfig.app.json
{
  "compilerOptions": { "strict": true, ... },
  "include": ["src"],
  "exclude": ["src/**/*.test.ts", "src/**/*.test.tsx", "src/test"]
}
```

Under this config:
- `npx tsc --noEmit -p tsconfig.app.json` never type-checks test files.
- Vitest runs the tests via esbuild transpile-only — strips type annotations without checking them.
- A test that asserts `body.system_state === 'normal'` **passes silently** even when `LiveStatusResponse` in `types.generated.ts` has no `system_state` property.

Result: the "RED before GREEN" signal silently evaporates, contract-TDD appears to work but the test was never actually failing, and contract drift can sneak in.

**How to detect this is your situation:** run `grep exclude tsconfig*.json` — if you see `*.test.ts` or `*.test.tsx`, this skill applies.

## Solution

Move the hard RED signal to one or more of these mechanisms. Each closes a different gap; use in combination for defense-in-depth.

### 1. Backend Pydantic introspection test (the primary RED signal)

Directly assert the Pydantic model has the new field with the expected annotation. This runs via pytest and fails loudly before the backend change lands.

```python
# tests/api/test_new_field_contract.py
from typing import Literal, get_args, get_origin

def test_new_field_exists_on_model():
    from src.api.models import LiveStatusResponse
    assert "system_state" in LiveStatusResponse.model_fields, (
        "LiveStatusResponse must declare system_state for [reason]. "
        "Field missing."
    )

def test_new_field_is_literal_enum():
    from src.api.models import LiveStatusResponse
    field = LiveStatusResponse.model_fields["system_state"]
    assert get_origin(field.annotation) is Literal
    assert set(get_args(field.annotation)) == {"normal", "degraded", "recovering"}

def test_new_field_has_backward_compat_default():
    """Per defensive-model-evolution: default preserves existing callers."""
    from src.api.models import LiveStatusResponse
    field = LiveStatusResponse.model_fields["system_state"]
    assert field.default == "normal"
```

This is the *actual* RED-before-GREEN observation. Write it first, watch it fail, then add the Pydantic field.

### 2. Codegen drift gate (CI-level enforcement)

Add a `:check` variant of the codegen script that regenerates the types file in CI and fails if it differs from the committed version:

```json
// package.json
{
  "scripts": {
    "codegen:types": "openapi-typescript http://localhost:8050/openapi.json -o src/api/types.generated.ts",
    "codegen:types:check": "openapi-typescript http://localhost:8050/openapi.json -o src/api/types.generated.ts && git diff --exit-code src/api/types.generated.ts"
  }
}
```

CI step:

```yaml
- name: Codegen types drift check
  run: cd frontend && npm run codegen:types:check
```

If backend adds a field but nobody commits the regenerated `types.generated.ts`, CI fails. Catches the most common leak: "I added the Pydantic field, forgot to regen."

### 3. Runtime zod schema in the contract test

Add the new field to the zod schema as *required* (not optional). Fixtures that omit it will fail `safeParse` at Vitest runtime — this catches server-side regressions even if tsc is asleep:

```typescript
const LiveStatusResponseSchema = z.object({
  status: z.union([z.literal('running'), z.literal('not_running')]),
  // ... existing fields ...
  // New field — REQUIRED, not optional
  system_state: z.union([
    z.literal('normal'),
    z.literal('degraded'),
    z.literal('recovering'),
  ]),
});

// Fixture-based test that WILL fail at runtime if backend stops sending the field:
it('validates live response has system_state', () => {
  const fixture = { /* no system_state */ };
  const result = LiveStatusResponseSchema.safeParse(fixture);
  expect(result.success).toBe(false);
});
```

### 4. Generated-types integrity test (prevents hand-edits)

A Python (or language-agnostic) test that reads `types.generated.ts` and asserts no hand-edits:

```python
# tests/frontend/test_generated_types_integrity.py
def test_has_openapi_typescript_header():
    text = Path("frontend/src/api/types.generated.ts").read_text()
    assert "openapi-typescript" in text[:500], (
        "types.generated.ts must keep its codegen header — no hand-edits"
    )

def test_has_no_hand_edit_markers():
    text = Path("frontend/src/api/types.generated.ts").read_text()
    for marker in ["TODO", "FIXME", "XXX", "HACK", "@hand-edit"]:
        assert marker not in text, (
            f"types.generated.ts contains {marker!r} — hand-editing is forbidden; "
            f"regenerate via npm run codegen:types"
        )
```

Prevents a developer from "fixing" a drift by patching the generated file instead of regenerating.

## The End-to-End Flow That Actually Works

When adding a new Pydantic response field:

1. **Write backend contract test** asserting the field exists with expected type → observe RED (pytest fails).
2. **Write runtime zod-schema test** in the frontend contract file with the field as required → observe RED (vitest fixture fails).
3. **Add the Pydantic field** → backend contract test GREEN.
4. **Regenerate `types.generated.ts`** via `npm run codegen:types` (or in-process `app.openapi()` export + `npx openapi-typescript snapshot.json`).
5. **Update frontend zod schema + fixtures** to match → frontend contract test GREEN.
6. **Commit the regenerated types** alongside the Pydantic change (CI drift check enforces this).
7. **Generated-types integrity test** confirms no hand-edits.

This sequence produces an actual RED-before-GREEN observation at steps 1 and 2, and the CI drift gate prevents the regression where backend ships but frontend types never get regenerated.

## In-Process OpenAPI Export (Convenience)

If the codegen command requires a running backend on a port but you don't want to boot one just for regeneration:

```bash
python -c "
from src.api.app import create_app
import json
with open('frontend/openapi.snapshot.json', 'w') as f:
    json.dump(create_app().openapi(), f, indent=2)
"
cd frontend && npx openapi-typescript openapi.snapshot.json -o src/api/types.generated.ts
rm frontend/openapi.snapshot.json
```

Faster than spinning up uvicorn, and runs identically in CI.

## When to Use

- Any Pydantic / FastAPI → TypeScript codegen project with a contract-TDD requirement.
- Frontend test suite uses Vitest (or Jest with esbuild/swc transform that strips types without checking).
- `tsconfig.app.json` or equivalent excludes test files from tsc (check via `grep -l "exclude.*test" tsconfig*.json`).
- You're adding a field, renaming a field, or changing a Literal enum on a Pydantic response model.

## When NOT to Use

- If `tsconfig` INCLUDES test files in type-checking (rare but possible with `strict: true` + no `exclude`), the literal contract-TDD workflow works — use it directly.
- If the project doesn't have an OpenAPI codegen pipeline, the drift gate doesn't apply; fall back to manual zod schema sync (riskier).

## References

- `~/.claude/skills/frontend-backend-contract-tdd/SKILL.md` — the parent skill
- Discovery context: SPY Trading Platform Plan 11-04 (`.paul/phases/11-cascade-resilience/11-04-SUMMARY.md` → Deviations → "Contract-TDD Adaptation")
- Related: `~/.claude/skills/defensive-model-evolution/SKILL.md` for field-default handling during Pydantic evolution
