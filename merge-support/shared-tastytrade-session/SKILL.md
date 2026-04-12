# Shared TastyTrade Session

**Trigger:** any code path that calls `Session(client_secret, refresh_token)`, `get_event(EventClass)`, or subscribes to DXLink streams, while both strategies are live in the same process.

**The invariant:** one `Session` per (user, account). Both strategies share the session; DXLink symbol subscriptions are additive; rate-limit backpressure is strategy-aware but session-global.

---

## Why the conflict exists

Each project today assumes it owns "the session":

| | tt-btc | SPY |
|---|--------|-----|
| Session creation | Module-level singleton in `bot.py` | Per-user in `user_trading_state.py` (multi-tenant) |
| Reconnect policy | Exponential backoff 2s → 5min cap | Similar, per-user |
| DXLink subscription | `['BTC/USD:CXTALP', 'IBIT']` fixed at startup | Dynamic per user's ticker basket |
| Order routing | `BTCSpotExecutor` on the one session | `TastyOrderExecutor` on each user's session |

Post-merge, one user runs both strategies → one session → both strategies must share subscriptions and order placement cleanly.

---

## Non-negotiable invariants

### 1. `Session` ownership lives in a `UserTradingState`, not a strategy

```python
# src/core/user_trading_state.py (merged)
@dataclass
class UserTradingState:
    user_id: UserId
    session: Session  # one per user
    strategies_enabled: set[StrategyId]
    btc_state: BtcStrategyState | None
    spy_state: SpyStrategyState | None
    ctm_state: CtmStrategyState | None
    # ... other per-user state
```

Strategies get the session from the user state; they never construct their own.

### 2. DXLink subscriptions are union'd from enabled strategies

```python
def _required_symbols(state: UserTradingState) -> set[str]:
    symbols = set()
    if StrategyId.BTC in state.strategies_enabled:
        symbols |= {"BTC/USD:CXTALP"}
    if StrategyId.IBIT_OPTIONS in state.strategies_enabled:
        symbols |= {"IBIT"}
    if StrategyId.SPY_PUTS in state.strategies_enabled:
        symbols |= {"SPY"}
    if StrategyId.CTM in state.strategies_enabled:
        symbols |= set(state.ctm_state.ticker_basket)
    return symbols

# On strategy enable/disable, diff and call streamer.subscribe()/unsubscribe()
```

**Do not** re-subscribe the full set on every change — compute the diff to avoid dropping live quote streams mid-flight.

### 3. Event dispatch is typed by symbol, not by strategy

DXLink delivers `Quote`, `Candle`, `Trade` events. The event handler must look at the symbol to decide which strategy consumes it:

```python
async def on_quote(quote: Quote) -> None:
    if quote.symbol == "BTC/USD:CXTALP":
        await btc_strategy.on_intrabar_quote(quote)  # 5s-sampled active stop check
    elif quote.symbol == "SPY":
        await spy_strategy.on_quote(quote)
    elif quote.symbol in ctm_strategy.ticker_basket:
        await ctm_strategy.on_quote(quote)
```

**Anti-pattern:** `CURRENT_STRATEGY.on_quote(quote)` — same ambient-state bug as in `dual-strategy-bot-isolation/`.

### 4. Reconnection is session-scoped, not strategy-scoped

One reconnect loop per session. When reconnect succeeds, re-subscribe to the **current** union symbol set (not the set that was active at disconnect — a strategy may have been disabled meanwhile).

```python
async def _reconnect_with_backoff(state: UserTradingState) -> None:
    delay = 2
    while True:
        try:
            await state.session.reconnect()
            await state.streamer.subscribe(_required_symbols(state))  # current, not stale
            return
        except ConnectionError:
            await asyncio.sleep(delay)
            delay = min(delay * 2, 300)
```

### 5. Rate-limit backpressure shared across strategies per user

TastyTrade enforces per-account order rate limits. A burst of SPY orders must throttle subsequent BTC orders on the same account:

```python
class PerUserOrderGate:
    def __init__(self, max_orders_per_minute: int = 60):
        self.semaphore = asyncio.Semaphore(max_orders_per_minute)
        self.leaky_bucket = LeakyBucket(rate=max_orders_per_minute / 60)

    async def place_order(self, order: Order) -> Fill:
        async with self.semaphore:
            await self.leaky_bucket.wait()
            return await self.session.place_order(order)
```

One gate per user, not per strategy.

### 6. Intrabar stop check stays non-blocking regardless of source strategy

F-APP-003 (Decimal arithmetic at the boundary) and F-APP-004 (circuit breaker never blocks exits) both apply. A BTC intrabar active stop at 5-second sampling must still fire within the sampling window even if SPY's strategy is computing a regime transition on the same loop. Hence **separate `asyncio.Task` per strategy** for the bar loop, with `asyncio.Lock()` per strategy (see `dual-strategy-bot-isolation/`).

---

## SDK v11 gotchas that apply equally

These are already in `projects/tt-btc-bot-v3/auto-memory/MEMORY.md`:

- `Session(client_secret, refresh_token)` — NOT username/password (v11 OAuth required)
- `get_event(EventClass)` returns a single event, no symbol arg (v11 API)
- IBIT: `HV 30/60/90` are `None` (ETF, no historical vol data)
- `implied_volatility_percentile` is 0-1 fraction — multiply by 100
- Polygon SDK v1.16.3: `OptionsContract` has no `.details` nesting

All of these carry through to SPY options code — **re-verify** before merge.

---

## Anti-patterns

1. **Two `Session`s per user** — double auth traffic, double rate-limit buckets, race on refresh-token rotation.
2. **Strategy-owned reconnect** — strategy A reconnects, unsubscribes strategy B's symbols.
3. **Per-strategy symbol list overwriting the streamer** — always compute union + diff.
4. **Blocking order placement without semaphore** — account-wide rate limit breach throws both strategies into backoff.
5. **Inferring strategy from symbol in the strategy code** — do it once at the dispatcher, not in every handler.

---

## Merge-time checklist

- [ ] `UserTradingState.session` is the sole `Session` per user
- [ ] Symbol union computed from enabled strategies; diff on subscribe/unsubscribe
- [ ] Event dispatcher routes by symbol → strategy handler
- [ ] One `PerUserOrderGate` per user (not per strategy)
- [ ] Reconnect loop is session-scoped; re-subscribes current union
- [ ] Intrabar quote path keeps 5s sampling per strategy, independent `asyncio.Task`
- [ ] F-APP-004 and F-APP-003 audit re-run post-merge
