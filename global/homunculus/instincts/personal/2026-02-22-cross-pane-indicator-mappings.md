---
trigger: "when building indicator snapshots with multi-pane display logic"
confidence: 0.85
domain: "code-style"
created: "2026-02-22T22:37:00Z"
source: "observation"
---

# Document Cross-Pane Indicator Mappings in Snapshot Builder

## Action
When building indicator snapshots for multi-pane displays, explicitly document cross-pane mappings at the function docstring. Include source pane, target pane, and reason for display in non-native location. Example:

```python
def build_indicator_snapshot() -> dict:
    """Build indicator snapshot...

    Cross-pane mappings:
        - cci_pane.turbo_cci comes from TT BTC (shown in TT CCI pane)
        - btc_pane.trend_cci/entry_cci come from TT CCI (shown in TT BTC pane)
        - jv_pane.jv_long_exit/jv_short_exit come from consensus exit signals
        - jv_pane.rsi_value/rsi_cross_up/rsi_cross_down proxied from St1
    """
```

Ensures maintainers understand why certain fields exist in non-obvious panes.

## Evidence
- `src/api/chart_builder.py:466-484` (indicator_snapshot docstring)
- 8 cross-pane mappings documented:
  - turbo_cci (BTC→CCI)
  - trend_cci/entry_cci (CCI→BTC)
  - consensus exit signals (Consensus→JV)
  - previous-bar JV state (historical lookback)
  - St1 RSI proxied to JV (filter delegation)
  - KNN band/ST multipliers (ML→Main)
  - Historical volatility (computed→Main)
- Maps to actual return fields in snapshot dict
