# Architect Checklist

Used by the `architect` auditor in `/audit` sessions.
**Update this file after every session with new patterns found.**

## Layer Violations
- [ ] Business logic leaking into data layer (models doing strategy decisions)
- [ ] Config values used directly in core modules instead of injected
- [ ] Presentation/GUI logic mixed with computation
- [ ] Data access in strategy orchestrators (should go through adapters)

## Coupling
- [ ] Tight coupling between modules that should be independent
- [ ] Circular imports (A imports B, B imports A)
- [ ] Direct instantiation of dependencies instead of injection
- [ ] Hard-coded class references where interfaces should be used

## Module Boundaries
- [ ] `src/spy_put_insurance/` modules importing from `scripts/` (wrong direction)
- [ ] `data_feeds/` importing from strategy modules (wrong direction)
- [ ] Utilities in wrong modules (e.g., financial math in data layer)
- [ ] Config objects crossing too many layers (should stop at orchestrator)

## Scalability
- [ ] State stored in module globals instead of passed explicitly
- [ ] Thread-unsafe shared state without locks
- [ ] Memory leaks in long-running loops (unbounded collections)
- [ ] No caching where repeated expensive operations occur

## This Project's Architecture
Expected dependency direction:
```
scripts/ → spy_insurance_*.py (GUI) → insurance_strategy.py
  → put_valuation.py, rollover_optimizer.py, backtester.py
  → dte_utils.py, safe_math.py, options_engine/
  → data_feeds/
```
Violations of this direction are CRITICAL.

---
*Last updated: 2026-04-08 — initial checklist*
