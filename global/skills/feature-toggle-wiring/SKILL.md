# Feature Toggle Wiring

## Problem

Features are implemented in business logic but never wired to their activation mechanism. A function exists but no CLI flag enables it. A config option is defined but defaults to `False` with no way to set it `True` without editing source code. A backend field is computed but never rendered in the UI. The feature is "complete" by code coverage metrics but unreachable by users.

## When to Read

- Adding a new feature with an enable/disable toggle
- Adding CLI arguments to scripts
- Adding configuration options (env vars, YAML, Pydantic settings)
- Implementing a feature across multiple layers (backend + frontend)
- Reviewing feature completeness before shipping

## Invariants

1. **Every feature toggle must be reachable from outside the code**
   - CLI scripts: `argparse` flag or config file entry
   - API: query parameter, request body field, or header
   - Config: environment variable or settings file key
   - NEVER: "edit the source code to change the default"

2. **Trace every feature end-to-end before marking complete**
   - User action → config/flag → business logic → output/UI
   - If ANY link in the chain is missing, the feature is not complete
   - Checklist per feature:
     - [ ] Activation mechanism (flag/config/button) exists
     - [ ] Business logic reads the toggle
     - [ ] Output is visible (UI render, CLI output, API response)
     - [ ] At least one test exercises the full chain

3. **Default values must make the feature discoverable**
   - If feature defaults to `False`/disabled, the `--help` text must mention it
   - Error messages when prerequisites are missing should reference the flag
   - Example: "No options cache found. Did you mean to run with `--options`?"

4. **Config defaults must match the most common use case**
   - If 90% of users want the feature ON, default to `True`
   - If the feature is experimental, default to `False` BUT add `--help` documentation
   - Document WHY the default was chosen

5. **Feature flag inventory**
   - Maintain a list of all feature toggles (in README, CLAUDE.md, or dedicated doc)
   - Each entry: flag name, default, where it's consumed, when to enable
   - Audit quarterly: remove flags for fully-shipped features

## Anti-Patterns

```python
# BAD: Feature exists but is unreachable
class BacktestConfig:
    options_enabled: bool = False  # No CLI flag sets this to True

def main():
    config = BacktestConfig()  # Always False
    run_backtest(config)

# GOOD: Feature wired to CLI
parser.add_argument("--options", action="store_true",
                    help="Enable IBIT options backtest overlay")
config = BacktestConfig(options_enabled=args.options)
```

```python
# BAD: Backend computes field, frontend ignores it
# API response: {"last_retrain_time": "2025-01-01T00:00:00Z", ...}
# Frontend component: renders name, version, accuracy — NOT last_retrain_time

# GOOD: Frontend renders every field it receives (or explicitly filters)
<InfoRow label="Last Retrain" value={formatDate(data.last_retrain_time)} />
```

```python
# BAD: Feature with prerequisite, no guidance
def get_options_chain(date):
    cache_dir = Path("data/options_cache")
    if not cache_dir.exists():
        return pd.DataFrame()  # Silent empty result

# GOOD: Pre-flight check with actionable error
def get_options_chain(date):
    cache_dir = Path("data/options_cache")
    if not cache_dir.exists():
        raise FileNotFoundError(
            f"Options cache not found at {cache_dir}. "
            f"Run `python scripts/fetch_options_cache.py` to populate it."
        )
```

```python
# BAD: Config field with no activation path
class Settings(BaseModel):
    experimental_feature: bool = False
    # Never mentioned in CLI, docs, env vars, or UI

# GOOD: Config field with full wiring
class Settings(BaseModel):
    experimental_feature: bool = Field(
        default=False,
        description="Enable X. Set via TT_EXPERIMENTAL_FEATURE=true or --experimental flag.",
    )
# Plus: env var in .env.example, CLI flag in argparse, docs in README
```

## Checklist

- [ ] Every feature toggle has an external activation mechanism (CLI flag, env var, config key, UI button)
- [ ] End-to-end trace verified: activation → logic → output
- [ ] Default value documented with rationale
- [ ] `--help` text mentions disabled-by-default features
- [ ] Prerequisites have pre-flight validation with actionable error messages
- [ ] At least one test exercises the toggle in BOTH states (enabled AND disabled)
- [ ] Feature flag inventory updated (README, CLAUDE.md, or dedicated doc)
- [ ] Backend fields consumed by frontend (or explicitly marked backend-only)

## Real-World Failures (from this project)

1. **`options_enabled=False` with no CLI flag**: Options backtest engine fully built. Config defaulted to `False`. `run_custom_backtest.py` never passed `True`. Feature unreachable without editing source.

2. **`last_retrain_time` backend-only**: Field computed, serialized in API response, stored in metadata. Frontend `MLHealthPage.tsx` never rendered it. Users couldn't see when model was last trained.

3. **Empty cache = empty DataFrame**: `data/options_cache/` didn't exist. `get_chain_or_empty()` returned empty DataFrame. No error, no warning, no suggestion to run the cache script.

4. **Settings checkbox depends on page visit**: Settings config only fetched on MLConfigPage mount. Sweep page checkbox permanently disabled if user navigated there first.
