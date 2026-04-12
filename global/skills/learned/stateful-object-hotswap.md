# Stateful Object Hot-Swap Anti-Pattern

**Extracted:** 2026-02-25
**Context:** Live trading bot settings propagation to running pipeline

## Problem
When applying runtime configuration changes to a stateful object (e.g., a pipeline orchestrator, ML model, or indicator engine), replacing the entire object with a fresh instance destroys accumulated internal state. The new instance starts from scratch, triggering warmup periods, losing calibration, or producing incorrect outputs.

In this case: PipelineOrchestrator accumulates 342 bars of IndicatorHistory for signal generation. Replacing it with `PipelineOrchestrator(overrides=new_config)` resets history to zero, causing 342 bars x 8H = 114 days of no signal output.

## Solution
1. **Never rebuild stateful objects** that accumulate history/context
2. **Modify configs on the existing instance** via a public `update_config()` or `set_overrides()` method
3. If the object doesn't support config updates, **restrict hot-swap to config-only objects** (e.g., StopConfig on StopStateMachine) and document that stateful objects cannot be hot-swapped
4. If you must rebuild, **carry over accumulated state** from the old instance to the new one

### Red Flags
- Constructor creates fresh internal state (empty history, zero counters, blank caches)
- Object has warmup requirements (N bars, N epochs, N samples before producing output)
- Object's value comes from accumulated observations, not just its config

### Safe Hot-Swap Checklist
```
[ ] Object is stateless or config-only (e.g., StopConfig)
[ ] OR: Object has a public config update method that preserves state
[ ] OR: Object supports snapshot/restore across instances
[ ] New instance produces correct output immediately (no warmup needed)
```

## Related Anti-Pattern: Deferred-Apply Silent Failure
When using two-phase apply (Phase 1: queue + return success; Phase 2: apply later), the API response reflects intent, not outcome. If Phase 2 fails, the user sees success but nothing changed.

**Fix:** Either validate synchronously before returning success, or broadcast the actual result via a feedback channel (WebSocket event, status endpoint).

## When to Use
- Adding "apply settings to running system" features
- Hot-reloading configs on ML models, indicator pipelines, or stateful engines
- Any feature that replaces an object instance at runtime
- Designing runtime config update APIs for long-running processes
