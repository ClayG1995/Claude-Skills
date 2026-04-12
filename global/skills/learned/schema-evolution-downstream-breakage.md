# Schema Evolution Downstream Breakage

**Extracted:** 2026-04-10
**Context:** Rewriting frozen dataclass specs (TickerSpec v5→v7) breaks downstream consumers that access old field names

## Problem
When a frozen dataclass is rewritten (e.g., `TickerSpec.components` renamed to `TickerSpec.pair`), downstream consumers that access the old field name crash with `AttributeError` at runtime — not at import time. This is invisible until the specific code path is exercised.

In this session: `ticker_regime.py:194` accessed `spec.components` which was renamed to `spec.pair` in the v7 TickerSpec. The error only surfaced when integration tests called `tracker.compute_all()`.

## Solution
When rewriting a frozen dataclass that's consumed by other modules:

1. **Grep for ALL field accesses** before rewriting:
   ```bash
   rg "spec\.(components|vote_threshold|oos_calmar)" --type py
   ```

2. **Add backward-compatible properties** during transition:
   ```python
   @dataclass(frozen=True)
   class TickerSpec:
       pair: tuple[SignalComponent, ...]  # new name
       
       @property
       def components(self) -> tuple[SignalComponent, ...]:
           """Backward compatibility — deprecated, use .pair."""
           return self.pair
   ```

3. **Or fix all consumers in the same plan** — grep results tell you exactly which files to update.

## Anti-Pattern
```python
# BAD: Rename field, assume nothing else uses it
# Frozen dataclasses can't add __getattr__ fallbacks easily
```

## When to Use
- Any time a frozen dataclass field is renamed or removed
- Especially for "spec" or "config" objects consumed across modules
- When plan boundaries say "don't modify X" but X accesses the changed schema
