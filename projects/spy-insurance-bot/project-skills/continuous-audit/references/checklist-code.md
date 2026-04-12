# Code Reviewer Checklist

Used by the `code-reviewer` auditor in `/audit` sessions.
**Update this file after every session with new patterns found.**

## Structure & Complexity
- [ ] Functions >50 lines — split them
- [ ] Files >800 lines — split them
- [ ] Nesting depth >4 levels — refactor
- [ ] Cyclomatic complexity >10 — simplify
- [ ] God objects / classes doing too many things

## Code Quality
- [ ] DRY violations — duplicated logic that should be extracted
- [ ] Inconsistent naming (snake_case for Python, consistent prefixes)
- [ ] Magic numbers / hardcoded values that should be constants
- [ ] Leftover debug output (`print()`, `console.log`, `pdb`)
- [ ] Dead code — unreachable branches, unused variables/imports
- [ ] Missing type hints in function signatures

## Error Handling
- [ ] Bare `except:` clauses — always catch specific exceptions
- [ ] Swallowed exceptions — errors caught but not logged or re-raised
- [ ] Missing error messages — generic errors without context
- [ ] Error messages that leak internal implementation details

## Testing
- [ ] New code without corresponding tests
- [ ] Tests that only test the happy path
- [ ] Tests with no assertions
- [ ] Mocked tests that don't cover real integration paths

## Documentation
- [ ] Public functions missing docstrings
- [ ] Complex logic without inline comments
- [ ] Outdated comments that don't match the code

---
*Last updated: 2026-04-08 — initial checklist*
