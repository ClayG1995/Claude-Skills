---
id: nan-guard-locked-state
trigger: "when writing update methods that store computed values"
confidence: 0.8
domain: "reliability"
source: "session-observation"
created: "2026-02-10"
---

# Guard Against NaN/Inf Poisoning Locked State

## Action
When a method computes a value and stores it (like a locked stop price), validate inputs for NaN/Inf at the top of the method. Return the previously stored value on invalid input. NaN comparisons always return False, so once NaN enters locked state, no transitions can ever occur — the state is permanently poisoned.

## Evidence
- Phase 5 review found NaN/Inf vulnerability in StopStateMachine.update()
- `math.isnan(close) or math.isinf(close)` guard added at method entry
- Returns `self._locked_stop` (previous good value) instead of poisoning
- Same risk exists anywhere persistent state is derived from external inputs
