# LWC v5 NaN/None Data Stripping

**Extracted:** 2026-02-23
**Context:** Any time chart data is sent to Lightweight Charts v5 (LWC) frontend

## Problem
Lightweight Charts v5 throws hard assertions when series data contains NaN or null values:
```
Assertion failed: Line series item data value must be between -90071992547409.91 and 90071992547409.91, got=number, value=NaN
```

This happens when backend `_safe_float()` returns `None` for NaN/Inf values -> JSON serializes as `null` -> JS receives `NaN` in LWC.

Also triggers: `data must be asc ordered by time` when duplicate Unix-second timestamps exist.

## Solution
Apply a universal strip filter to ALL series data before returning from chart builders:

```python
def _strip_none_values(data: list[dict]) -> list[dict]:
    """Remove data points with None values from series data."""
    cleaned = []
    for point in data:
        if "value" in point and point["value"] is None:
            continue
        if any(point.get(k) is None for k in ("open", "high", "low", "close")):
            continue
        cleaned.append(point)
    return cleaned

# Apply to ALL series in ALL panes before returning
for pane_series_list in panes.values():
    for series in pane_series_list:
        series["data"] = _strip_none_values(series["data"])
```

For timestamp uniqueness, deduplicate on the backend (replace last entry if same-second) AND add a defensive frontend filter:
```typescript
.filter((p, i, arr) => i === arr.length - 1 || p.time !== arr[i + 1].time)
```

## Dynamic Series Management by Metadata Key

When a chart has variable numbers of series (e.g., stop lines per position), avoid hardcoded series indices. Use a metadata key on each series and scan for it at render time:

**Backend** — emit an `options` field with a semantic key per series:
```python
{"type": "line", "data": [...], "options": {"stopType": "active_long"}}
```

**Frontend** — find series by scanning the key, not by array position:
```typescript
// BAD: hardcoded index — breaks when series count changes
const stopSeries = pane.series[3];

// GOOD: scan for metadata key
const stopSeries = pane.series.find(s => s.options?.stopType === "active_long");
```

Also: when rendering per-position segments (stop lines that restart at each new position), split data at gap markers (`{time: N}` with no `value`) into separate LineSeries rather than trying to connect across position boundaries.

## When to Use
- Building any chart data endpoint that feeds LWC v5
- Any `_safe_float()` or similar NaN->None conversion in chart pipelines
- Time-series data where rapid updates can produce same-second timestamps
- After adding new indicator series to chart builders
- Any time series count is dynamic (variable number of stop lines, regime overlays, etc.)
