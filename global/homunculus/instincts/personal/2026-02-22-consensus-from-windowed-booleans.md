---
trigger: "when deriving single signal from multiple windowed boolean states"
confidence: 0.8
domain: "code-style"
created: "2026-02-22T22:37:00Z"
source: "observation"
---

# Derive Signal from Windowed Booleans with Priority

## Action
When converting multiple windowed boolean states into a single string signal, use priority ordering with else-if chain: bull takes precedence over bear, both default to neutral. Pattern:

```python
consensus = bundle.consensus
if consensus is not None and consensus.windowed_bull_consensus:
    _signal = "bull"
elif consensus is not None and consensus.windowed_bear_consensus:
    _signal = "bear"
else:
    _signal = "neutral"
```

Test all three cases: bull-true, bear-true, and neutral (both false), plus edge case where both are true.

## Evidence
- `src/api/chart_builder.py:569-576` (feat commit 4d1d6f7)
- Main pane signal field derived from `ConsensusResult.windowed_bull_consensus` + `windowed_bear_consensus`
- Test suite covers 4 cases: bull, bear, neutral, and priority (both true)
- Pattern avoids ambiguous OR logic by making precedence explicit
