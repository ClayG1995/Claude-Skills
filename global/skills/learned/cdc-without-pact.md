# Consumer-Driven Contract Testing without Pact

**Extracted:** 2026-04-11
**Context:** Single-team stacks with frontend-backend contract drift where Pact's microservice-scale infrastructure is overkill.

## Problem

Frontend and backend drift silently: TypeScript types manually mirror Pydantic/API models, both sides independently "agree" on a shape that doesn't match reality, shipped bugs emerge as "the GUI doesn't show the new field" or "the API returns 422 on a valid request."

Pact (the canonical Consumer-Driven Contract Testing framework) solves this but carries heavy infrastructure:
- Pact broker (hosted or self-hosted service)
- Per-language client libraries
- Version compatibility matrix
- CI coordination between consumer and provider pipelines

For a single-team monorepo with one frontend and one backend, Pact's infrastructure is proportionally far larger than the problem.

## Solution

Adopt Consumer-Driven Contract Testing as a **pattern**, implement lightweight:

### 1. OpenAPI codegen eliminates type drift

- Auto-generate `frontend/src/api/types.generated.ts` from FastAPI's `/openapi.json`
- Use `openapi-typescript` (npm) or equivalent
- Hand-edits to the generated file are forbidden (checksum validation in CI)
- The script runs: start backend → curl /openapi.json → run generator → diff

```bash
# frontend package.json
"scripts": {
  "codegen:types": "openapi-typescript http://localhost:8001/openapi.json -o src/api/types.generated.ts"
}
```

### 2. Integration tests (Level 2) catch mock drift

- Pytest fixture starts FastAPI in-process on a random port
- Dependencies mocked at the service layer (e.g., Polygon, TastyTrade stubbed)
- Frontend test harness hits real backend and asserts on real response shape
- Replaces hand-written mocks that can silently disagree with reality

```python
@pytest.fixture
def test_backend():
    app = create_app()
    with TestClient(app) as client:
        yield client
```

### 3. Convention-enforcement tests prevent regressions

- pytest asserts every FastAPI route has `response_model` (AST inspection)
- pytest asserts every `response_model` Pydantic class has a matching exported TS type
- Fails build on violations — no grandfathering

### 4. CI wiring gives it teeth

- Every push: run codegen, diff against committed types, fail on mismatch
- Every push: run convention tests
- Nightly: run full integration suite against a sandbox or dev backend

## Trade-offs vs Pact

**Lose:**
- Provider verification workflow (acceptable: monorepo runs both sides in same CI)
- Version compatibility matrix (acceptable: one deployable unit)
- Contract broker / discovery (acceptable: one consumer, one provider)

**Gain:**
- Zero new infrastructure — pure code changes
- No extra CI job coordination
- Types are guaranteed in sync at compile time (stronger than Pact's runtime guarantees)
- No Pact DSL to learn — developers use familiar pytest + vitest

## When to Use

- Single-team monorepo with FastAPI + TypeScript/React (or similar)
- Frontend-backend contract drift has caused shipped bugs
- Want mechanical enforcement without Pact's broker/matrix overhead
- OpenAPI is already first-class (FastAPI, NestJS with OpenAPI decorator, etc.)

## When NOT to Use

- **Multi-team microservices** → Pact's broker and version matrix earn their weight
- **Polyglot stacks** without clean codegen path (Pact is language-agnostic; codegen is per-stack)
- **Public APIs** with many external consumers who can't be forced to regenerate
- **Provider without OpenAPI** — codegen approach requires OpenAPI (or GraphQL schema) as source of truth

## Implementation order

1. Get `/openapi.json` clean and typed — tighten Pydantic models first
2. Install codegen script, commit first `types.generated.ts`
3. Migrate frontend to import from `.generated.ts` (incremental)
4. Add convention tests to pytest suite
5. Wire CI (fail on codegen diff)
6. Delete hand-written `types.ts` when migration complete

## Reference

Pact is the canonical CDC implementation. Understanding Pact's design informs this lighter-weight approach. Read Pact's consumer/provider separation docs even if not adopting the tool — the mental model transfers.

## Key Insight

The *pattern* "consumer defines contract, build fails on drift" is valuable at any scale. Pact *implements* the pattern for microservices. OpenAPI codegen + integration tests implement the same pattern for monorepos. Don't confuse the pattern with the tool.
