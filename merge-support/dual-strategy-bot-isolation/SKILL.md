# Dual-Strategy Bot Isolation

**Trigger:** adding a second independent trading strategy to a process that already runs one. Any PR that adds a new `src/<strategy>/` subtree while an existing one is live.

**The invariant:** a fault in strategy A must not halt, corrupt, or reorder strategy B. Position state, kill switch, circuit breaker, schema locks, and async tasks are **per-strategy**, never shared.

---

## What each project currently does (the starting point)

| Concern | tt-btc-bot v3 | SPY-Insurance-Bot |
|---------|---------------|-------------------|
| Strategy loop trigger | DXLink 8H candle close → `bot._process_closed_bar()` (8-step loop) | Regime detection timer + SPY put schedule; CTM per-ticker loop |
| Circuit breaker | `CircuitBreaker` — blocks entries ONLY (F-APP-004) | Per-user kill switch in `UserTradingState` |
| Position state | Module-global in `bot.py` | Per-user in `UserTradingState` (multi-tenant) |
| Kill switch | Process-level (systemd restart) | Per-user admin toggle |
| Session | Single `Session(client_secret, refresh_token)` | One session per user (tenant) |

These are **incompatible defaults**. Merging without reconciliation will produce: (a) one strategy's circuit breaker silently blocking the other's exits, (b) kill switches that halt both strategies when operator intended only one, (c) position-state updates racing across the async loop.

---

## Non-negotiable invariants

### 1. Strategy identity is a first-class tag on every side-effect

Every order, stop update, alert, log line, and state mutation must carry a `strategy_id: Literal["btc_spot", "ibit_options", "spy_puts", "ctm_basket"]`. No "current strategy" global.

**Correct:**
```python
@dataclass(frozen=True)
class Fill:
    strategy_id: StrategyId
    symbol: str
    qty: Decimal
    price: Decimal
    at: datetime

async def on_fill(fill: Fill) -> None:
    state[fill.strategy_id].apply_fill(fill)
```

**Anti-pattern:**
```python
# WRONG — "current strategy" ambient state
current_strategy = "btc_spot"
async def on_fill(symbol, qty, price):
    state[current_strategy].apply_fill(...)  # races with other strategy's callbacks
```

### 2. Circuit breakers are per-strategy

The `F-APP-004` invariant (circuit breaker blocks entries ONLY, never exits) is preserved **per strategy**. A BTC circuit opening must not affect SPY exits and vice versa.

```python
circuit_breakers: dict[StrategyId, CircuitBreaker] = {
    "btc_spot": CircuitBreaker(max_consecutive_losses=3),
    "spy_puts": CircuitBreaker(max_consecutive_losses=5),
    ...
}

# Entry gate
if circuit_breakers[signal.strategy_id].is_open():
    return  # block entry for THIS strategy only

# Exit path — NEVER check circuit_breakers
await executor.execute_exit(position)
```

Enforce with a test that asserts exit paths never call `is_open()`:

```python
# tests/integration/test_dual_strategy_circuit_isolation.py
def test_btc_circuit_open_allows_spy_exit(...):
    circuit_breakers["btc_spot"].trip()
    assert await executor.execute_exit(spy_position) is not None  # must succeed
```

### 3. Position state is segregated by `(strategy_id, user_id)`

```python
# Correct
position_state: dict[tuple[StrategyId, UserId], PositionState] = {}

# Wrong — flat dict, merge collision
positions: dict[UserId, PositionState] = {}  # which strategy's position?
```

### 4. One asyncio event loop, but each strategy owns its own `asyncio.Lock`

Two `Lock`s, not one shared. A BTC bar-close callback holding the global lock must not delay an SPY intrabar stop check.

```python
bar_locks: dict[StrategyId, asyncio.Lock] = {sid: asyncio.Lock() for sid in StrategyId}

async def process_bar(bar: Bar) -> None:
    async with bar_locks[bar.strategy_id]:  # strategy-scoped lock
        await _process_closed_bar(bar)
```

### 5. Alerts carry strategy prefix; Slack channels may be split

```python
safe_notify(f"[{strategy_id.upper()}] entry {symbol} {qty} @ {price}")
```

If the same operator runs both, consider one Slack channel per strategy so visual noise from one does not mask a critical alert from the other.

### 6. Shared SDK session, strategy-scoped subscriptions

DXLink streams for BTC vs SPY are different symbol sets. One `Session` per user, but each strategy subscribes to its own symbols and routes events through its own dispatcher.

See also: `shared-tastytrade-session/SKILL.md`.

---

## Anti-patterns (what **will** break during the merge)

1. **Ambient "current strategy"** — any module-level `CURRENT_STRATEGY` variable. Breaks under concurrency.
2. **Single shared kill switch** — one toggle that stops both strategies. Breaks "kill BTC but keep SPY running" requirement.
3. **Shared position dict keyed on `user_id` only** — merging a BTC position and an SPY position into one dict collides at the same key.
4. **Global `asyncio.Lock`** — turns concurrent strategies into serialized strategies.
5. **Circuit breaker that blocks exits** — `F-APP-004` violation, amplified when two strategies share one breaker.
6. **Copying `bot.py` to `bot_spy.py`** — duplicating 1000-line orchestration file. Instead: extract `BarLoopRunner[StrategyId]` as a generic, parameterize the 8-step loop per strategy.

---

## Merge-time checklist

Before merging the second strategy in:

- [ ] `StrategyId` enum defined in `src/core/types.py` with both strategies' IDs
- [ ] All module-level `position_state`, `circuit_breaker`, `bar_lock` replaced with `dict[StrategyId, …]`
- [ ] `tests/integration/test_dual_strategy_circuit_isolation.py` green
- [ ] `tests/integration/test_dual_strategy_position_no_collision.py` green (BTC and SPY positions coexist under same user)
- [ ] `tests/integration/test_dual_strategy_kill_switch.py` green (killing one leaves the other running)
- [ ] Slack alerts prefixed with strategy tag
- [ ] Dashboard shows per-strategy status (not aggregated)

When this checklist is complete, this skill retires and its invariants move to `global/skills/`.
