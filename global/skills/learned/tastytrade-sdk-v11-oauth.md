# TastyTrade SDK v11 — OAuth Tokens (Not Password)

**Extracted:** 2026-03-01
**Context:** Any TastyTrade API authentication code in tt-btc-bot v3

## Problem
TastyTrade SDK v11 changed authentication from username/password to OAuth token-based auth. Code written for older SDK versions will fail silently or with confusing auth errors.

## Solution
Use OAuth token authentication — never pass a raw password to the SDK:

```python
# WRONG (pre-v11 pattern)
client = TastyTradeClient(username="user", password="pass")

# WRONG (also pre-v11, username+remember_me not used in v11)
session = Session(username, remember_me=True)

# CORRECT (v11+ OAuth token pattern)
from tastytrade import Session
session = Session(client_secret, refresh_token)
# client_secret and refresh_token from env vars (TT_TASTYTRADE__CLIENT_SECRET, TT_TASTYTRADE__REFRESH_TOKEN)
```

Key facts:
- SDK version: v11
- Auth method: OAuth — `client_secret` + `refresh_token` (NOT username/password)
- Token storage: Must be persisted securely between sessions (env vars or secrets store)
- Never hardcode credentials in source files

## Additional SDK v11 Gotchas

```python
# WRONG: get_event with symbol argument
event = await streamer.get_event(Quote, "BTC/USD")

# CORRECT: get_event takes EventClass only (no symbol)
event = await streamer.get_event(Quote)
```

- `get_event(EventClass)` returns single event — no symbol argument
- IBIT options: `implied_volatility_percentile` returns 0–1 fraction — multiply by 100 for percentage
- IBIT options: HV 30/60/90 are `None` (ETF, no historical vol data)

## When to Use
Any time TastyTrade authentication code is written, modified, or reviewed in tt-btc-bot v3.

## References
- Project MEMORY.md: "TastyTrade SDK v11 — OAuth tokens (not password)"
