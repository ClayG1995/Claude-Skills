---
name: Universal TDD — non-negotiable for all source code
description: MANDATORY — every source code change (feature, bugfix, refactor) requires failing test FIRST, red→green→refactor. Applies to ALL work, not just GUI/API.
type: feedback
originSessionId: 506a3dd5-76b8-4d13-99d9-4ef654e4b66d
---
**The rule (non-negotiable):**

Every source code change in this project MUST follow test-first development. The rule applies universally:
- New features (any layer) → failing test first
- Bug fixes → write a test that reproduces the bug, then fix
- Refactors → existing tests must pass before and after

**Exceptions (narrow):** pure configuration changes, documentation, dependency version bumps. Everything else gets a test companion.

**Why:**

User explicitly stated: "100% enforce paul doing tdd for work as well, regardless of UI contracts." This is a deliberate mandate to extend the contract-TDD rule to ALL work, not just GUI/API.

The cost of TDD per feature is roughly 10-20% extra time. The cost of shipping untested code in a real-money trading system is undetected regressions that surface during market stress. The trade-off is not close.

**How to apply:**

1. Before writing ANY implementation code, identify the test file and the test function name
2. Write the test that describes what the code should do
3. Run the test — confirm RED (fails for the right reason, not for missing imports)
4. Write the minimum implementation to make it pass
5. Confirm GREEN
6. Refactor if needed; tests stay green
7. Commit implementation + test together (atomic)

**Mechanical enforcement:**

- `~/.claude/hooks/tdd-reminder.js` — pre-tool hook fires on every source file edit
- `.paul/SPECIAL-FLOWS.md` — `tdd-workflow` declared `required (UNIVERSAL)`
- PAUL UNIFY audits invocation and logs deviations on untested commits
- Phase 12 CI will enforce 80% coverage (build breaks if new code drops coverage)

**Pair with:** `feedback_frontend_first_contracts.md` — GUI/API work additionally requires the frontend-first contract pattern on top of universal TDD.

**Anti-patterns (do not do):**

- "It's just a small change, I'll add the test later"
- "The logic is obviously correct, no test needed"
- "I'll write the test after I see it working"
- Skipping TDD because the user is impatient — the rule is the rule

If a source change feels too trivial for a test, it is likely still testable and the test is still cheap to write. Write it.
