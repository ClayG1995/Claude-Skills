# Pydantic v2 + from __future__ import annotations = Broken FastAPI Routes

**Extracted:** 2026-04-08
**Context:** FastAPI route files using Pydantic v2 models as parameter types

## Problem
`from __future__ import annotations` makes ALL type annotations lazy strings (ForwardRefs). When a FastAPI route file has this import, Pydantic v2 can't resolve the model type for request body validation, causing:
```
PydanticUserError: `TypeAdapter[ForwardRef('BacktestRequest')]` is not fully defined
```
This affects ANY route file that uses a Pydantic model as a parameter type.

## Solution
Two options (pick one):

**Option A (preferred): Remove `from __future__ import annotations` from route files.**
Route files that define FastAPI endpoints with Pydantic model parameters MUST NOT use future annotations.

**Option B: Call `model_rebuild()` on all models used as route params.**
Add at the end of models.py:
```python
BacktestRequest.model_rebuild()
DCARunRequest.model_rebuild()
```
This forces Pydantic to resolve ForwardRefs. Less reliable than Option A because you must remember to add every new model.

## Diagnostic Clue: The 422 "query" Error
When `request: Request` is present (e.g., for slowapi rate limiter) AND `from __future__ import annotations` is active, FastAPI may return:
```json
{"detail":[{"type":"missing","loc":["query","body"],"msg":"Field required"}]}
```
The `"loc":["query","body"]` reveals FastAPI is treating the body parameter as a query parameter. This is the signature of the `__future__` annotations issue.

**What doesn't work:**
- `Body(...)` annotation → causes ForwardRef errors
- `Body(default_factory=...)` → same ForwardRef issue
- Renaming `body` to `payload` → same error with new name
- Adding `= ModelName()` default → wrapped in `Query()`, ForwardRef error

**What works:** Remove `from __future__ import annotations` from the route file.

## When to Use
- Adding new FastAPI route files with Pydantic model parameters
- Seeing `ForwardRef('ModelName')` errors in FastAPI
- Seeing 422 with `"loc":["query","body"]` when POSTing valid JSON
- Upgrading from Pydantic v1 to v2
- Any file that imports from a module with `from __future__ import annotations`
- Route files that use `request: Request` (slowapi) + Pydantic body params
