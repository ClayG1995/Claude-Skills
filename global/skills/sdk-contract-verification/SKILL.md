# SDK Contract Verification

## Problem

SDK/API libraries change attribute structure across versions. Code that assumes a specific nesting (e.g., `contract.details.expiration_date`) silently fails when the SDK uses flat attributes (`contract.expiration_date`). Mock objects in tests auto-create nested attributes, masking the bug entirely. The code appears to work in tests but is completely non-functional against the real API.

## When to Read

- Upgrading or pinning an SDK version
- Writing code that accesses SDK response objects
- Creating test mocks for SDK responses
- Integrating a new third-party API client
- Debugging "works in tests, fails in production"

## Invariants

1. **Verify attribute structure at runtime, not by assumption**
   - Print/log `dir(obj)` or `vars(obj)` for SDK response objects during development
   - Never assume nesting from documentation alone — SDKs lag behind docs

2. **Mocks must mirror real SDK structure exactly**
   - NEVER use `MagicMock()` for SDK response objects (auto-creates any attribute)
   - Use `dataclass` or `SimpleNamespace` with explicit fields
   - Or use `spec=RealClass` to restrict mock attributes to real ones

3. **Pin SDK version AND document attribute access patterns**
   - Comment the SDK version next to every attribute access pattern
   - Example: `contract.expiration_date  # Polygon SDK v1.16.3 — flat, no .details nesting`

4. **Integration smoke test against real SDK objects**
   - At least one test should instantiate the real SDK class (not a mock) with test data
   - This catches attribute nesting changes immediately on version bump

5. **Case-normalize all string comparisons from SDK responses**
   - SDK responses may return `"call"`, `"CALL"`, or `"Call"` depending on version
   - Always `.upper()` or `.lower()` before comparison
   - Use enums with case-insensitive parsing where possible

## Anti-Patterns

```python
# BAD: MagicMock auto-creates .details and .details.expiration_date
mock_contract = MagicMock()
mock_contract.details.expiration_date = "2025-01-01"  # Always "works"

# GOOD: spec= restricts to real attributes
from polygon.rest.models import OptionsContract
mock_contract = MagicMock(spec=OptionsContract)
mock_contract.expiration_date = "2025-01-01"  # Flat — matches real SDK

# GOOD: SimpleNamespace with explicit fields
mock_contract = SimpleNamespace(
    expiration_date="2025-01-01",
    contract_type="call",
    strike_price=55.0,
)
```

```python
# BAD: Assumes case from SDK
if chain["contract_type"] == "CALL":  # Fails if SDK returns "call"

# GOOD: Normalize
if chain["contract_type"].upper() == "CALL":
```

```python
# BAD: No version pinning context
price = contract.details.strike_price

# GOOD: Version-annotated access
price = contract.strike_price  # polygon-api-client v1.16.3: flat attributes
```

## Checklist

- [ ] SDK version pinned in requirements AND documented in code comments
- [ ] All SDK attribute accesses verified against actual SDK object (not just docs)
- [ ] Test mocks use `spec=RealClass` or explicit `SimpleNamespace` (never bare `MagicMock`)
- [ ] String comparisons from SDK responses are case-normalized
- [ ] At least one integration test uses real SDK class instantiation
- [ ] Attribute access pattern documented when it differs from intuitive nesting

## Real-World Failures (from this project)

1. **Polygon SDK v1.16.3**: `contract.details.expiration_date` → `AttributeError`. Real SDK has flat `contract.expiration_date`. MagicMock auto-created `.details.*`, masking the bug. Every real API call crashed silently (swallowed by `except Exception`). **Options engine was completely non-functional.**

2. **Polygon SDK v1.16.3**: `list_options_contracts()` defaults to `limit=10` per page. Code assumed it returned all contracts. Missing 90%+ of contracts per date.

3. **TastyTrade SDK v11**: `Session(login, password)` → `Session(client_secret, refresh_token)`. OAuth migration changed constructor signature entirely.

4. **TastyTrade SDK v11**: `implied_volatility_percentile` returns 0-1 fraction, not 0-100 percentage. Code displayed raw value without multiplication.
