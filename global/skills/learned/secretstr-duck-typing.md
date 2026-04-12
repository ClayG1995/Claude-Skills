# SecretStr Duck Typing — Handle str or SecretStr Transparently

**Extracted:** 2026-04-09
**Context:** Pydantic SecretStr fields accessed in contexts where env vars may be plain strings

## Problem
Pydantic's `SecretStr` field type requires `.get_secret_value()` to access the underlying string. But in test contexts or when env vars are loaded directly (not through Pydantic model validation), the value may be a plain `str`. Calling `.get_secret_value()` on a `str` raises `AttributeError`.

```python
# Fails when polygon_api_key is a plain str (e.g., from monkeypatch.setenv)
if not settings.polygon_api_key.get_secret_value():
    raise DataFeedError(...)
```

## Solution
Use duck typing with `hasattr`:

```python
key = settings.polygon_api_key
api_key = key.get_secret_value() if hasattr(key, "get_secret_value") else str(key)
if not api_key:
    raise DataFeedError(...)
```

This works for both `SecretStr` (production, Pydantic model) and plain `str` (tests, direct env vars).

## When to Use
- Accessing Pydantic `SecretStr` fields that may be plain strings in test contexts
- Any code that reads secrets from settings objects that could be mocked or monkey-patched
- Seeing `AttributeError: 'str' object has no attribute 'get_secret_value'` in tests
