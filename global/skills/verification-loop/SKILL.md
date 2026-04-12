# Verification Loop Skill

A comprehensive verification system for Claude Code sessions.

## When to Use

Invoke this skill:
- After completing a feature or significant code change
- Before creating a PR
- When you want to ensure quality gates pass
- After refactoring

## Stop criteria — when is verification "done"

A verification run is complete **only** when all of the following hold. Missing any one means keep iterating, not ship:

1. **Build:** exit code 0. No transient "works on retry" — flakes are failures.
2. **Types:** zero errors. Warnings acceptable only if pre-existing (snapshot the baseline in `.planning/type-baseline.txt` and assert the count has not grown).
3. **Lint:** zero new violations vs baseline. Same ratchet pattern as types.
4. **Tests:** 100% pass rate on changed files' associated tests; 80% coverage floor project-wide; no test skipped without a tracking issue referenced in the skip reason.
5. **Security scan:** zero hits on `sk-`, `api_key`, `password`, or bearer tokens in diff. One `grep -rnE '(sk-[a-zA-Z0-9]{20,}|password\s*=\s*["\x27])'` on staged files.
6. **Diff review:** every `git diff --name-only` entry either (a) has an associated test in the same PR, or (b) is explicitly justified as untested in the PR description.

**Critical = anything in this list.** Do not ship "works for me; types fail on CI" — that is a critical failure.

## Verification Phases

### Phase 1: Build Verification
```bash
# Check if project builds
npm run build 2>&1 | tail -20
# OR
pnpm build 2>&1 | tail -20
```

If build fails, STOP and fix before continuing.

### Phase 2: Type Check
```bash
# TypeScript projects
npx tsc --noEmit 2>&1 | head -30

# Python projects
pyright . 2>&1 | head -30
```

Report all type errors. Fix critical ones before continuing.

### Phase 3: Lint Check
```bash
# JavaScript/TypeScript
npm run lint 2>&1 | head -30

# Python
ruff check . 2>&1 | head -30
```

### Phase 4: Test Suite
```bash
# Run tests with coverage
npm run test -- --coverage 2>&1 | tail -50

# Check coverage threshold
# Target: 80% minimum
```

Report:
- Total tests: X
- Passed: X
- Failed: X
- Coverage: X%

### Phase 5: Security Scan
```bash
# Check for secrets
grep -rn "sk-" --include="*.ts" --include="*.js" . 2>/dev/null | head -10
grep -rn "api_key" --include="*.ts" --include="*.js" . 2>/dev/null | head -10

# Check for console.log
grep -rn "console.log" --include="*.ts" --include="*.tsx" src/ 2>/dev/null | head -10
```

### Phase 6: Diff Review
```bash
# Show what changed
git diff --stat
git diff HEAD~1 --name-only
```

Review each changed file for:
- Unintended changes
- Missing error handling
- Potential edge cases

## Output Format

After running all phases, produce a verification report:

```
VERIFICATION REPORT
==================

Build:     [PASS/FAIL]
Types:     [PASS/FAIL] (X errors)
Lint:      [PASS/FAIL] (X warnings)
Tests:     [PASS/FAIL] (X/Y passed, Z% coverage)
Security:  [PASS/FAIL] (X issues)
Diff:      [X files changed]

Overall:   [READY/NOT READY] for PR

Issues to Fix:
1. ...
2. ...
```

## Continuous Mode

For long sessions, run verification every 15 minutes or after major changes:

```markdown
Set a mental checkpoint:
- After completing each function
- After finishing a component
- Before moving to next task

Run: /verify
```

## Integration with Hooks

This skill complements PostToolUse hooks but provides deeper verification.
Hooks catch issues immediately; this skill provides comprehensive review.

## Anti-patterns

1. **"All green on my machine; shipping"** — your machine is not CI. Always run the same command CI runs.
2. **`|| true` appended to any check** — hides failures. Banned from this skill.
3. **Skipping lint because "it's just warnings"** — use the ratchet (baseline snapshot); never-growing is the contract.
4. **Coverage at 79.9% with "one tiny file excluded"** — excluded files must be justified in `.coveragerc` with a comment. No silent exclusions.
5. **"Types pass if I delete this file"** — deleting unreferenced code is fine; silencing a type error by deletion while callers still exist is a regression.
6. **Reporting the verification as text summary only** — the raw tool output must be linked/attached. Future sessions may need to diff against it.

## Machine-readable output

The verification report, once complete, should also be emitted as JSON at `.planning/verification-<ISO8601>.json`:

```json
{
  "timestamp": "2026-04-12T19:30:00Z",
  "build": {"status": "pass", "duration_s": 42},
  "types": {"status": "pass", "errors": 0, "warnings": 3, "baseline": 3},
  "lint": {"status": "pass", "new_violations": 0},
  "tests": {"passed": 487, "failed": 0, "skipped": 2, "coverage_pct": 83.4},
  "security": {"secrets_found": 0},
  "diff": {"files_changed": 7, "untested_files_justified": 1},
  "overall": "ready"
}
```

This enables a `/gsd:verify` or CI job to consume the report programmatically rather than re-parsing the text.
