# Settings Cache -> System Propagation Pattern

**Extracted:** 2026-02-23
**Context:** When UI settings need to propagate to multiple backend consumers (bot, chart builder, backtest, etc.)

## Problem
UI settings (indicator configs, scoring thresholds, stop multipliers) are stored in a backend cache but downstream consumers (live bot, chart builder, backtest runner) use hardcoded defaults. Changes in the settings page have no effect on actual behavior.

Common anti-pattern: each consumer instantiates its own `Config()` with defaults instead of reading from the shared settings cache.

## Solution
Create `get_*_from_settings()` helper functions that lazily compare the settings cache against defaults at call-time:

```python
def get_indicator_overrides_from_settings() -> IndicatorOverrides | None:
    """Compare settings cache against defaults, return overrides or None."""
    settings = get_settings_cache()

    # For each indicator section, compare against default config
    tt_cci = _try_build_override("tt_cci", TTCCIConfig, TTCCIConfig(), settings)
    tt_btc = _try_build_override("tt_btc", TTBTCConfig, TTBTCConfig(), settings)
    # ...

    # None means all-defaults (no override needed)
    if all(v is None for v in [tt_cci, tt_btc, ...]):
        return None
    return IndicatorOverrides(tt_cci=tt_cci, tt_btc=tt_btc, ...)

def _try_build_override(section_key, cls, default, settings):
    """Compare section against default, return new config or None."""
    section = settings.get(section_key, {})
    overrides = {}
    for field in dataclasses.fields(default):
        val = section.get(field.name)
        if val is not None and val != getattr(default, field.name):
            overrides[field.name] = val
    return dataclasses.replace(default, **overrides) if overrides else None
```

Key design decisions:
1. **Lazy comparison at call-time** -- no "what changed" metadata to maintain
2. **None means all-defaults** -- callers keep their existing `overrides=None` default path
3. **Bot fallback** -- wrap API imports in try/except so bot works standalone
4. **Cache invalidation** -- invalidate TTL caches when settings change (via `invalidate_snapshot_cache()`)

Wire into all consumers:
```python
# chart_builder.py
overrides = get_indicator_overrides_from_settings()
pipeline = PrecomputedPipeline(close, high, low, overrides=overrides)

# bot.py (with fallback)
try:
    from src.api.routes.config import get_options_config_from_settings
    config = get_options_config_from_settings()
except ImportError:
    config = OptionsConfig()  # standalone bot without API
```

## When to Use
- Adding a settings/config UI that needs to affect live system behavior
- Any time you see `Config()` hardcoded in a consumer that should respect user settings
- When preset loading should immediately affect downstream consumers
- When multiple disconnected subsystems need the same config source of truth
