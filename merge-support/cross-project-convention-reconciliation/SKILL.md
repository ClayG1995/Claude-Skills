# Cross-Project Convention Reconciliation

**Trigger:** about to port code from one repo into the other, or about to merge two files that exist in both (`config/settings.yaml`, `CLAUDE.md`, `.env.example`, `requirements.txt`, FastAPI `app.py`, etc.).

**The invariant:** no silent behavior change. Every convention clash must be resolved explicitly with the chosen direction and the rejected one documented.

---

## Known divergent conventions

Capture the current state before the merge begins. Extend this table during the merge — do not resolve quietly.

| Concern | tt-btc-bot v3 | SPY-Insurance-Bot | Resolution policy |
|---------|---------------|-------------------|-------------------|
| Env-var prefix | `TT_` (e.g. `TT_TASTYTRADE__CLIENT_SECRET`) | various (`SPY_`, none) | Adopt `TT_` globally; migrate SPY vars in one PR, leave old names as deprecated-alias for one release. |
| Settings library | `pydantic-settings` with `__` nesting | `pydantic-settings` | Keep pydantic-settings. Unify into one `BotSettings` with nested `BtcConfig`, `SpyConfig`. |
| Tenant path prefix | `/api/v1/{tenant}/...` | `/api/v1/{tenant}/...` | Already compatible. See `tenant-routing-unification/`. |
| Auth | JWT Bearer + `Depends(require_auth)` | Google OAuth + per-user session | Layered: Google OAuth for onboarding, JWT for subsequent API calls. Never mix in one handler. |
| Secret store | `.env` + `STATE_ENCRYPTION_KEY_FILE` (Fernet for state) | SQLite + Fernet for TT OAuth tokens | Unify: Fernet everywhere, one key file, documented in `DEPLOYMENT.md`. |
| Frontend dir | `frontend/` (Vite 7 + React 19 + TS 5.9 + Tailwind v4) | `frontend/` (Vite + React + TS) | Adopt tt-btc stack; migrate SPY frontend to React 19 + Tailwind v4 **before** merging routes. |
| Testing floor | 80% via `pytest --cov-fail-under=80` | 80% via CI `pytest tests/ --cov-fail-under=80` | Keep 80%. Unify `pytest.ini` / `pyproject.toml`. |
| TDD enforcement | optional (not yet mechanically enforced) | Universal TDD mandatory (v3.1+) + pre-tool hook | Adopt SPY's universal TDD after merge. See `paul-gsd-workflow-unification/`. |
| Workflow framework | GSD + PAUL (both active) | PAUL only (GSD referenced but not primary) | See `paul-gsd-workflow-unification/`. |
| Doc cap | 6 docs (README, CHANGELOG, CLAUDE, AGENTS, ARCHITECTURE, DEPLOYMENT) | No explicit cap | Adopt tt-btc's 6-doc rule post-merge. |
| `.planning/` | exempt from doc cap | `.paul/` is the equivalent | Keep both; they coexist without conflict. |
| Slack notification | fire-and-forget `safe_notify()` | per-user Slack webhook via `user_trading_state` | Tenant-scoped: `safe_notify(user_id, strategy_id, msg)`. |
| Pine Script parity | CCI uses CLOSE, ATR uses Wilder RMA | N/A | Preserve as tt-btc-only invariant. |
| Circuit breaker | Module-global, blocks entries only | Per-user kill switch | Coexist as different mechanisms. Do not unify. |

---

## Resolution protocol

For each conflict, produce a one-line ADR (architecture decision record) in `.planning/merge-adrs/` before writing any code:

```markdown
# ADR-001: Unify env-var prefix under `TT_`

**Status:** accepted 2026-05-15
**Conflict:** tt-btc uses `TT_`, SPY uses mixed/none.
**Decision:** adopt `TT_` everywhere. Add backward-compat alias for SPY's existing names.
**Reversal cost:** medium — operators have `.env` files, need one release of deprecation warnings.
**Sunset:** v4.1 — remove SPY-named aliases.
```

---

## Non-negotiable invariants

### 1. No silent convention drift

Every merge PR that touches a file present in both repos must include either:
- a note "no convention conflict" in the PR body, OR
- an ADR reference resolving the conflict

CI check: a pre-merge hook scans touched files and fails the PR if both repos had the same path with different content and no ADR was added.

### 2. Migration direction is documented, not inferred

Do not read code and guess which convention won. The ADR is the source of truth.

### 3. Deprecated aliases expire

Every backward-compat shim has a sunset version. Track in `.planning/merge-adrs/SUNSETS.md`. CI warns when `TT_ENV` equals the sunset version and an alias is still in use.

### 4. Hardcoded values are always convention clashes

If both projects hardcode a value (`CCI_PERIOD=333` vs `CCI_PERIOD=70`), the merge inherits both. Always promote to config with a strategy-scoped default:

```python
# src/strategy/btc/config.py
CCI_PERIOD = 333  # tt-btc-specific, do not share

# src/strategy/spy/config.py  
CCI_PERIOD = 70  # SPY-specific, do not share
```

Never create `src/shared/CCI_PERIOD = ???` — there is no single right answer.

---

## Anti-patterns

1. **"It's just a rename"** — renaming `SPY_SLACK_URL` to `TT_SLACK__SPY_URL` is a breaking change for every operator. Always grep CI configs, systemd units, deployment scripts first.
2. **"The new project is better, adopt its style"** — ignores operator muscle memory and existing runbooks. Prefer the older project's conventions unless there is a specific reason to migrate.
3. **Merging two `CLAUDE.md` files by concatenation** — produces contradictory rules in the same file. Instead: resolve each rule individually, put the unified version at root `/CLAUDE.md`, archive originals under `.planning/merge-adrs/pre-merge-claude-mds/`.
4. **Assuming test suites are additive** — they are not. `tests/conftest.py` fixtures with the same name collide silently. Rename SPY fixtures to `spy_<name>` before merge.

---

## Merge-time checklist

- [ ] All files that exist in both repos with different content have an ADR in `.planning/merge-adrs/`
- [ ] `.env.example` reconciled; deprecation aliases documented
- [ ] `pyproject.toml` merged — dependencies union'd, version bumps resolved toward higher
- [ ] Both `CLAUDE.md`s reconciled into a unified root `CLAUDE.md`
- [ ] `pytest.ini` unified; conftest fixtures renamed to avoid collision
- [ ] Pre-merge CI hook in place that fails on undocumented path conflicts
- [ ] SUNSETS.md tracks every backward-compat alias with expiry
