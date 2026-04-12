# pytest-xdist Deploy Gate: timeout + worksteal

**Extracted:** 2026-04-12
**Context:** CI/CD scripts running pytest-xdist as a pre-deploy test gate

## Problem

`pytest -n auto --dist loadfile` occasionally hangs at session teardown — all
tests complete but the master process never exits. In a deploy script this
burns the deploy window and creates ambiguity between "tests hung" and "tests
failed." Naive `if ! pytest; then exit 1` treats a hang identically to a
failure.

`--dist loadfile` also produces worker imbalance when one file runs much
longer than others (observed: one worker busy 40min while three finish in 5min).

## Solution

Wrap pytest in GNU `timeout` with distinct exit codes for hang vs fail, and
switch to `--dist worksteal` for better worker utilization.

## Example

```bash
# scripts/deploy.sh
set +e
timeout --signal=KILL --kill-after=30 1500 \
    venv/bin/python -m pytest --tb=short -q \
        --dist worksteal \
        tests/path1 tests/path2
TEST_EXIT=$?
set -e

if [ "$TEST_EXIT" -eq 124 ] || [ "$TEST_EXIT" -eq 137 ]; then
    echo "TESTS HUNG (exit=${TEST_EXIT}) -- aborting. Service STILL RUNNING."
    echo "Debug: pytest -n 0 <likely_file>"
    exit 1
fi
if [ "$TEST_EXIT" -ne 0 ]; then
    echo "TESTS FAILED (exit=${TEST_EXIT}) -- aborting. Rollback: git checkout ..."
    exit 1
fi
```

## When to Use

- Deploy-gate pytest running on shared/limited-wall-clock infrastructure
- `--dist loadfile` used for fixture-sharing safety but worker imbalance seen
- Need to distinguish "CI stuck" from "code broken" in operator-facing output

## Key exit codes

- `0`   — all pass
- `1-99` — pytest failures
- `124` — `timeout` fired SIGTERM (process respected it)
- `137` — `timeout --kill-after` escalated to SIGKILL

## Caveats

- `--dist worksteal` still requires workers to not share mutable module state.
  If you moved to `loadfile` for that reason, worksteal will re-expose the
  race; keep the session-scoped fixtures that made `loadfile` unnecessary first.
- Set the timeout to ~1.5× the observed clean run-time. Too tight and flaky
  tests burn deploy attempts; too loose and real hangs waste time.
