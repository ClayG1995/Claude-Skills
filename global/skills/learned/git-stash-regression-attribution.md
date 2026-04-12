# Git-Stash Differential for Regression Attribution

**Extracted:** 2026-04-12
**Context:** When test failures appear after your change in a codebase with
significant pre-existing uncommitted drift, distinguish "my change broke
this" from "this was already broken" in seconds, not minutes.

## Problem

You land a code change. Run the test suite. See failures. But the working
tree has dozens of unrelated uncommitted files modified (WIP work from
other plans, stale code, accumulated drift). You can't tell from the raw
failure list:

- Did my specific change cause these?
- Were they already failing?
- How many new failures vs pre-existing?

Walking each failure to see if it mentions code you touched is slow. Running
the suite on `master` ignores the broader drift and can show different
results. Creating a fresh worktree is heavyweight.

## Solution

`git stash` **only the files your change touched**. Run the same test
selection. Compare counts + specific failures. Un-stash to restore.

```bash
# 1. Identify the files your change actually modified:
git diff --name-only HEAD  # or just the specific files you edited

# 2. Stash only those (leaves all OTHER uncommitted drift in place):
git stash push -- src/foo.py src/bar.py tests/test_foo.py

# 3. Re-run the same test selection:
pytest tests/ -q --tb=no | tail -3

# 4. Restore:
git stash pop

# 5. Compare baseline pass/fail counts to "with my change" counts.
#    Same failures on both = pre-existing.
#    New failures only on second run = yours.
#    Fewer failures on second run = your change FIXED pre-existing bugs.
```

The stash isolates YOUR change against the same uncommitted baseline as
everything else. That's the comparison the operator actually needs.

## Example

From the session:

```bash
# Current branch: 132 failures in tests/ctm/
# Stash just my 3 files:
git stash push -- src/ctm/signals/composer.py src/ctm/signals/academic.py \
                  src/ctm/signals/ticker_specs.py

# Rerun:
pytest tests/ctm/ -q --tb=no
# → 128 failures

# Pop and compare:
git stash pop
```

Result: 132 with my change, 128 without. Delta = 4 "new" failures — but
examining them showed they were WORSE on baseline (128) because my uncommitted
file changes happened to depend on each other. The actual "new failures my
code caused" was **zero**. All visible deltas were pre-existing drift.

Without this technique you'd chase 4 phantom regressions for 30+ minutes.

## When to Use

Use this when:

1. Your working tree has significant uncommitted drift (`git status` shows
   many unrelated files)
2. You just landed a code change and see test failures
3. You want to confirm the failures are attributable to YOUR change vs
   pre-existing

Don't use this when:

- The working tree is clean (just run the tests normally)
- The change spans dozens of files (the stash invocation becomes unwieldy —
  use a worktree instead)
- The failing tests depend on uncommitted state outside your change that
  would misleadingly "pass" without context (rare — usually the tests are
  self-contained)

## Invariants

- **Stash by explicit file list, not by default `git stash`.** Default stash
  moves ALL uncommitted changes, destroying the baseline you want to compare
  against.
- **Restore with `git stash pop`.** Always match every stash push with a pop
  so the session doesn't accumulate stashes.
- **Run the SAME test selection both times.** Don't vary the test invocation
  between baseline and with-change runs.
- **Report the differential, not the raw counts.** "132 failed / 128 baseline
  / net 4 new" is informative. "Tests are failing" is not.

## Related

- `git worktree` for bigger isolation (different directory, independent
  working tree) — use when the stash approach becomes unwieldy
- `git bisect` for attributing a regression across many commits — different
  use case (within committed history, not uncommitted state)
