# Session-Scoped FastAPI Test App (pytest speedup)

**Extracted:** 2026-04-12
**Context:** pytest test suites that create a FastAPI `create_app()` per test via a function-scoped fixture

## Problem

The default pattern — function-scoped `app` + `client` fixtures that call
`create_app()` per test — pays the full router registration + middleware +
module-import cost on every test. On modestly sized apps this is 5–15s per test.
Observed in `tt-btc-bot/tests/api/`: 14 minutes → 2m 40s (5×) by session-scoping
the app alone.

## Solution

Split the fixture into a session-scoped inner (`_session_app`) and a
function-scoped outer (`app`) that yields it, plus an autouse cleanup fixture
that resets all stateful parts between tests.

## Example

```python
# tests/api/conftest.py
@pytest.fixture(scope="session")
def _session_app():
    from src.api.app import create_app
    from src.core.bot_registry import BotRegistry
    _app = create_app()
    # Anything the lifespan would normally create, init here
    # (ASGITransport skips lifespan — manual init required):
    _app.state.bot_registry = BotRegistry()
    _app.state.response_cache = ResponseCache()
    return _app

@pytest.fixture(autouse=True)
def _reset_shared_app_state(_session_app):
    # Clear per-test: module singletons, app.state mutables, rate limiters
    _api_state.reset_state()
    _session_app.state.bot_registry = BotRegistry()
    _session_app.state.response_cache = ResponseCache()
    yield
    _api_state.reset_state()
    _session_app.state.bot_registry = BotRegistry()
    _session_app.state.response_cache = ResponseCache()

@pytest.fixture
def app(_session_app):
    return _session_app
```

## When to Use

- FastAPI (or any ASGI) pytest suite with function-scoped app fixture
- Per-test times dominated by `create_app()` / router registration
- Any `app.state.*` mutations can be enumerated and reset cleanly
- Tests run via `ASGITransport` (skips lifespan — manual init required)

## Caveats

- Audit for tests that mutate `app.state` beyond the reset list (they leak)
- Rate-limiter storage reset is required if using slowapi/equivalent
- Watch for module-level singletons (BotRegistry, `state.py` globals) — reset these too
- If any test replaces routers/middleware dynamically, session-scoping breaks — keep those function-scoped
