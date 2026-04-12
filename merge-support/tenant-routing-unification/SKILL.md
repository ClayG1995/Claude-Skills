# Tenant Routing Unification

**Trigger:** merging two FastAPI router trees. Any PR that calls `app.include_router(...)` or `APIRouter(prefix=...)` while both projects' routes live in the same process.

**The invariant:** one tenant-scoped path tree, one auth middleware order, zero endpoint collisions. Collisions on routes are silent in FastAPI (last-registered wins) — must be caught at boot, not at runtime.

---

## Current state (must be preserved)

| Concern | tt-btc | SPY | Merge target |
|---------|--------|-----|--------------|
| Path prefix | `/api/v1/{tenant}/...` | `/api/v1/{tenant}/...` | `/api/v1/{tenant}/...` — unchanged |
| Accepted tenants | only `"default"` | dynamic (per-user) | Dynamic; `"default"` remains valid for backward-compat |
| Route count | ~10 route modules | similar | ~20 route modules post-merge |
| Auth dep | `Depends(require_auth)` on every tenant-scoped route | `Depends(require_auth)` + per-user check | Layered: `require_auth` → `require_tenant_match` |
| Rate limiting | slowapi (auth 5/min, settings 2/min, parity 1/min) | slowapi per-user | Per-user across both strategies |
| CORS | `TT_CORS_ORIGINS` (comma-separated) | similar | Unified list |
| WebSocket | `/ws/v1/{tenant}/feed` — JWT query param, 50 conn max | similar | Unified; one `ConnectionManager` instance |
| `/health` | public (no auth) | public | Unchanged |
| `/docs` | debug mode only (`TT_API_DEBUG=true`) | same | Unchanged; F-COMP-004 still enforced |

---

## Non-negotiable invariants

### 1. Endpoint collision detection at boot

FastAPI silently lets the last-registered route win when two routes share `(method, path)`. Add a boot-time check:

```python
# src/api/app.py
from collections import Counter

def _assert_no_route_collisions(app: FastAPI) -> None:
    routes = [(r.path, tuple(sorted(r.methods))) for r in app.routes if hasattr(r, "methods")]
    dupes = [k for k, v in Counter(routes).items() if v > 1]
    if dupes:
        raise RuntimeError(f"Route collision at boot: {dupes}")

# In lifespan or factory:
_assert_no_route_collisions(app)
```

Test it:

```python
# tests/integration/test_route_collisions.py
def test_no_collisions_at_boot():
    app = create_app()
    # will raise in lifespan if collisions exist
```

### 2. Strategy is a segment, never a tenant

`/api/v1/{tenant}/btc/...` and `/api/v1/{tenant}/spy/...` — strategy is an explicit segment in the path. Never encode strategy as tenant (`/api/v1/btc-default/...`) because tenants are user identities.

```python
# Correct
btc_router = APIRouter(prefix="/api/v1/{tenant}/btc")
spy_router = APIRouter(prefix="/api/v1/{tenant}/spy")

# Wrong
btc_router = APIRouter(prefix="/api/v1/{strategy}-{tenant}")  # don't conflate
```

### 3. Auth middleware order is stable

```python
# Correct ordering (outermost → innermost):
@app.middleware("http")
async def cors_middleware(...): ...          # 1. CORS

@app.middleware("http")
async def rate_limit_middleware(...): ...    # 2. Rate limit (before auth, for anonymous cost)

# 3. Route-level: Depends(require_auth)
# 4. Route-level: Depends(require_tenant_match)
# 5. Route-level: Depends(require_strategy_access)  # new — post-merge
```

Do not let CORS run after auth (breaks preflight). Do not let rate limit run after auth (rate limiting needs to work pre-auth to defend login).

### 4. WebSocket connection manager is one instance, sharded by `(tenant, strategy)`

```python
# Wrong — two ConnectionManagers collide on shared client pool
btc_ws_manager = ConnectionManager()
spy_ws_manager = ConnectionManager()

# Correct — one manager, keyed by (tenant, strategy)
ws_manager = ConnectionManager()
await ws_manager.connect(tenant_id, strategy_id, websocket)
```

Per-client 5s timeout and 50-conn cap continue to apply across the sharded manager, not per-strategy.

### 5. TradingView webhooks scoped by strategy

tt-btc's webhook at `POST /api/v1/{tenant}/tradingview/webhook` must not receive SPY signals. Add `strategy` to the path:

```python
POST /api/v1/{tenant}/{strategy}/tradingview/webhook
```

Migrate the old tt-btc URL with a redirect for one release, then sunset. Replay protection and `TT_WEBHOOK_SECRET` are per-strategy.

### 6. `response_model=` on every route — enforce via convention test

Both projects already target this; SPY has `tests/api/test_contract_conventions.py` enforcing it with a ratcheting allowlist. **Import this test verbatim on tt-btc during merge** — do not let the merge introduce response-model-less routes.

---

## Anti-patterns

1. **`include_router(..., prefix="")` with no prefix** — relies on each router's internal prefix being complete. Breaks silently when routers are reorganized.
2. **Auth `Depends` added at `include_router`** — not all routes in a router may need the same dep (`/health` exception). Declare per-route.
3. **Per-strategy FastAPI sub-apps mounted** — `app.mount("/btc", btc_app)` — produces broken OpenAPI schema, duplicate exception handlers, weird middleware composition. Avoid.
4. **Tenant `"default"` hardcoded in handler** — breaks multi-tenancy. Always read tenant from path param.
5. **Separate rate limiters per strategy** — a bot spamming BTC routes should also hit SPY rate limits. One rate-limit pool per user.

---

## Merge-time checklist

- [ ] `_assert_no_route_collisions(app)` added and green
- [ ] All tt-btc routes rehomed under `/api/v1/{tenant}/btc/...`
- [ ] All SPY routes rehomed under `/api/v1/{tenant}/spy/...`
- [ ] `tests/api/test_contract_conventions.py` imported into tt-btc, all current routes pass
- [ ] One `ConnectionManager` instance, sharded by `(tenant, strategy)`
- [ ] TradingView webhook URL migrated with redirect
- [ ] `/health`, `/docs` exceptions still public
- [ ] F-COMP-004 enforced: `TT_API_DEBUG=true` + `TT_ENV=production` → deploy fails
- [ ] OpenAPI schema renders cleanly at `/docs` in debug mode
