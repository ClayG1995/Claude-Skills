# Spec-Driven Signal Composition — Data Not Code

**Extracted:** 2026-04-09
**Context:** Per-entity signal/rule systems where each entity has a unique recipe of components

## Problem
When building a system where N entities (tickers, users, products) each have a unique combination of signal components with different parameters, hardcoding each recipe as a function leads to:
- N functions with similar structure but different signal calls
- Parameter changes require code changes
- No way to introspect/serialize the recipes

## Solution
Separate specs (data) from execution (code):

**1. Frozen dataclass specs:**
```python
@dataclass(frozen=True)
class SignalComponent:
    func: str        # dispatcher key (not function reference — serializable)
    params: dict     # keyword arguments

@dataclass(frozen=True)
class EntitySpec:
    entity_id: str
    components: tuple[SignalComponent, ...]
    vote_threshold: int

SPECS: dict[str, EntitySpec] = {}
```

**2. Dispatcher + composer:**
```python
def _dispatch(component, data):
    if component.func == "kst":
        return kalman_supertrend(data, **component.params)
    # ... etc

def compute(entity_id, data):
    spec = SPECS[entity_id]
    signals = [_dispatch(c, data) for c in spec.components]
    vote = sum(signals)
    return (vote >= spec.vote_threshold).astype(float)
```

**Benefits:**
- Specs are introspectable, serializable, testable as data
- Adding a new entity = adding a data entry, not code
- Dispatcher centralizes function routing (single place to add new signal types)
- Vote threshold is configurable per entity

## v7 Evolution: AND/OR Logic Trees

v5 used vote thresholds (sum >= N). v7 replaced this with AND/OR logic trees:

```python
@dataclass(frozen=True)
class TickerSpec:
    pair: tuple[SignalComponent, ...]  # Primary pair
    pair_logic: str                    # "AND" or "OR"
    gate: SignalComponent | None       # Optional academic gate
    gate_logic: str                    # "AND" or "OR"
    defense: str                       # Defensive asset

def _combine(sig_a, sig_b, logic):
    if logic == "AND":
        return sig_a * sig_b
    return ((sig_a + sig_b) > 0).astype(float)

def compute_signal(ticker, ohlcv):
    spec = get_ticker_spec(ticker)
    pair_result = _combine(pair_signals[0], pair_signals[1], spec.pair_logic)
    if spec.gate:
        return _combine(pair_result, gate_signal, spec.gate_logic)
    return pair_result
```

Key: AND/OR is more expressive than vote threshold. Handles special cases like
ASML (gate_logic="OR" as override), PLTR (single signal), GOOGL (no KST at all).

## When to Use
- Per-ticker/per-entity signal systems with validated parameter sets
- Rule engines where each entity has a different combination of rules
- Any system where "recipe" data should be separated from "execution" logic
- Research-validated parameters that should not be modified (frozen dataclass enforces this)
- When vote thresholds are too simple — AND/OR trees handle asymmetric compositions
