# pytest + Deploy Gate Speedup Playbook

**Extracted:** 2026-04-12
**Context:** Existing pytest suite that's gating a VPS/CI deploy and taking many minutes per run

## Problem

A full test suite that takes 30–60+ minutes as a deploy gate is an expensive
source of friction: flaky tests burn deploy windows, the operator can't
distinguish "CI stuck" from "code broken," and hot fixes wait for slow runs.
Root causes are almost always a stacking combination of small oversights:
per-test fixture rebuilds, redundant disk I/O, serial execution on parallel
hardware, heavy files not tagged `slow`, and over-broad deploy-gate scope.

## Solution — ordered by ROI

Apply these in order; stop when the suite hits your target wall time. Each is
independent and measurable. Benchmark before/after each change.

### 1. Parallelize with pytest-xdist

Add `pytest-xdist>=3.5.0` to dev deps and enable in `pyproject.toml`:

```toml
[tool.pytest.ini_options]
addopts = "-v --tb=short -n auto --dist worksteal --durations=30"
```

- `-n auto` uses all CPUs
- `--dist worksteal` rebalances when one worker finishes early (vs `loadfile`
  which leaves workers idle)
- `--durations=30` surfaces the slowest 30 tests every run — ongoing visibility
- See companion skill **xdist-deploy-timeout-worksteal** for the deploy-gate
  `timeout` wrapper that handles xdist session-teardown hangs

Expected: 3–4× speedup on 4-core hardware.

### 2. Session-scope expensive fixtures

Audit `conftest.py` files for function-scoped fixtures that build heavy state
(FastAPI apps, DB engines, parsed CSVs, ML models). Split into:

- Session-scoped inner (`_session_foo`)
- Autouse cleanup that resets mutable state per test
- Function-scoped alias (`foo`) that yields the session instance

See companion skill **session-scoped-fastapi-test-app** for the complete
pattern on FastAPI apps.

For data loaders called directly (not via fixture) — e.g. a `load_csv()`
function — add an `mtime`-keyed process-level cache inside the loader:

```python
_CSV_CACHE: dict[tuple[str, float], pd.DataFrame] = {}

def load_csv(path: Path) -> pd.DataFrame:
    key = (str(path.resolve()), path.stat().st_mtime)
    cached = _CSV_CACHE.get(key)
    if cached is not None:
        return cached.copy()
    df = pd.read_csv(path)
    _CSV_CACHE[key] = df
    return df.copy()
```

Expected: 30s–minutes saved depending on file count × parse cost.

### 3. Tag heavy modules `@pytest.mark.slow`

For suites that legitimately need heavy tests (walk-forward optimizer, full
backtest parity, sweep engines), tag at module level:

```python
# tests/api/test_optimize_walk_forward.py
import pytest

pytestmark = pytest.mark.slow
```

With `addopts = "... -m 'not slow'"` (already best-practice), these skip by
default. Run nightly via `pytest -m slow`.

### 4. Narrow the deploy-gate scope

Not every test is runtime-critical. Separate:

- **Deploy gate (must pass before stop service):** api, core, integration,
  options, strategy — tests that exercise runtime wiring
- **Full suite (nightly / manual):** + backtest, experiment, gui, pipeline,
  execution — correctness/invariant tests that don't gate ship safety

```bash
# scripts/deploy.sh
venv/bin/python -m pytest --tb=short -q \
    tests/api tests/core tests/integration tests/options tests/strategy
```

Expected: 30–50% reduction depending on how much of the suite is
correctness-only.

### 5. Deploy-gate timeout + exit-code distinction

Wrap pytest in `timeout` and distinguish exit codes for operator clarity.
See **xdist-deploy-timeout-worksteal** skill.

## Example: measured results

In `tt-btc-bot` on a 4-vCPU VPS:

| Stage | Full suite wall-time |
|-------|----------------------|
| Baseline (serial) | 52 min |
| + xdist `-n auto` (loadfile) | ~19 min |
| + session-scoped FastAPI app | tests/api: 14 min → 2m 40s |
| + `--dist worksteal` + timeout | deploy-gate reliability fixed |
| + narrowed gate scope | further ~30% off gate |

## When to use

- Test suite walls > 5 min and slowing deploy cadence
- Operator can't tell "tests hung" from "tests failed"
- One test file dominates runtime (check `--durations` output)
- Per-test app/fixture creation times visible in `--durations=30` setup column

## Anti-patterns

- Adding `@pytest.mark.slow` to tests that actually catch bugs on every run —
  split into tagged vs un-tagged **files** instead, not mixed within one file
- Turning on `-p no:cacheprovider` to "fix" stale state — symptom of a fixture
  cleanup gap; fix the fixture
- Session-scoping fixtures without an autouse cleanup — produces phantom
  passes and cross-test leakage
- Running `pytest --no-header -q` with no `--durations` — no telemetry for the
  next iteration
- Skipping tests in the deploy gate to make it fast rather than fixing the
  slow tests — moves the problem to production

## Companion skills

- **session-scoped-fastapi-test-app** — concrete pattern for item 2 on
  FastAPI apps
- **xdist-deploy-timeout-worksteal** — concrete pattern for item 5
