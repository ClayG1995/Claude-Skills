---
name: convention-enforcement-tests
description: Patterns for writing tests that mechanically enforce coding conventions -- AST inspection, import health, tech-debt detection, source-level invariant checks, and factory-over-fixture testing patterns.
---

# Convention Enforcement Tests -- Automated Style Police

## When to Use

Reference this skill when:
- Adding a new coding convention or project rule
- Writing tests for a Python project with strict style requirements
- Wanting to prevent rule drift as the codebase grows
- Setting up a new test suite or test infrastructure
- Any rule that can be verified by inspecting source code (not just runtime behavior)

---

## Problem

Coding conventions documented in README files or CLAUDE.md are advisory -- developers (and AI agents) forget them. The only conventions that survive are the ones enforced mechanically by the test suite. AST inspection tests catch violations at CI time, not in production. This project uses this pattern extensively and it has prevented dozens of regressions.

---

## Invariants

### 1. Use `inspect.getsource()` + AST to enforce code-level rules

```python
import ast
import inspect

class TestTemperatureZero:
    """Every Claude API messages.create() call MUST include temperature=0."""

    def test_all_create_calls_have_temperature_zero(self):
        from flow_ai.services import rider_parser
        source = inspect.getsource(rider_parser)
        tree = ast.parse(source)

        for node in ast.walk(tree):
            if (
                isinstance(node, ast.Call)
                and isinstance(node.func, ast.Attribute)
                and node.func.attr == "create"
            ):
                kwarg_names = [kw.arg for kw in node.keywords]
                assert "temperature" in kwarg_names, (
                    f"Line {node.lineno}: messages.create() missing temperature=0"
                )
                temp_kw = next(kw for kw in node.keywords if kw.arg == "temperature")
                assert isinstance(temp_kw.value, ast.Constant) and temp_kw.value.value == 0
```

### 2. Enforce `X | None` over `Optional[X]` via import scanning

```python
class TestPersonnelTypeAnnotations:
    """Enforces X | None syntax -- no Optional imports allowed."""

    def test_no_optional_import(self):
        import flow_ai.services.personnel_populator as mod
        source = inspect.getsource(mod)
        # Check no "from typing import Optional" or "Optional[" in source
        assert "Optional[" not in source, (
            "Use 'X | None' instead of 'Optional[X]'"
        )
        assert "from typing import Optional" not in source
```

### 3. Enforce specific exception types -- no bare `except Exception`

```python
class TestSlackEventsSpecificExceptions:
    """Every except block must catch a specific type, not bare Exception."""

    def test_no_bare_exception_handlers(self):
        from flow_ai.slack import events
        source = inspect.getsource(events)
        tree = ast.parse(source)

        for node in ast.walk(tree):
            if isinstance(node, ast.ExceptHandler):
                if node.type is None:
                    pytest.fail(f"Line {node.lineno}: bare 'except:' -- use specific type")
                if isinstance(node.type, ast.Name) and node.type.id == "Exception":
                    pytest.fail(
                        f"Line {node.lineno}: 'except Exception' -- use specific type "
                        f"(SlackApiError, ValueError, ValidationError, etc.)"
                    )
```

### 4. Enforce `%s` logger format -- no f-strings in logger calls

```python
class TestLoggerFormatting:
    """Logger calls must use %s formatting, not f-strings."""

    def test_no_fstring_in_logger(self):
        from flow_ai.slack import commands
        source = inspect.getsource(commands)
        tree = ast.parse(source)

        for node in ast.walk(tree):
            if (
                isinstance(node, ast.Call)
                and isinstance(node.func, ast.Attribute)
                and node.func.attr in ("debug", "info", "warning", "error", "exception")
            ):
                # First arg should be a plain string, not an f-string
                if node.args and isinstance(node.args[0], ast.JoinedStr):
                    pytest.fail(
                        f"Line {node.lineno}: logger.{node.func.attr}() uses f-string. "
                        f"Use %s formatting instead."
                    )
```

### 5. Factory functions over pytest fixtures

```python
# BAD: Shared fixtures that hide test setup
@pytest.fixture
def event():
    return Event(name="test", event_type=EventType.CONCERT)

def test_something(event):  # Where does `event` come from? What's in it?
    ...

# GOOD: Explicit factory functions called inline
def _make_event(**overrides) -> Event:
    defaults = {
        "name": "test-event",
        "event_type": EventType.CONCERT,
        "venue_count": 1,
    }
    defaults.update(overrides)
    return Event(**defaults)

def test_something():
    event = _make_event(venue_count=3)  # Clear, explicit, customizable
    ...
```

### 6. No `conftest.py` -- keep helpers local to test files

```python
# This project's convention: no shared conftest.py
# Each test file defines its own _make_* factories and helpers
# This avoids hidden magic and makes each test file self-contained
# Trade-off: some duplication, but tests are easier to understand and maintain
```

### 7. Import health checks after multi-agent or parallel work

```python
class TestImportHealth:
    """Verify all package imports resolve without errors."""

    def test_all_modules_importable(self):
        import importlib
        import pkgutil
        import flow_ai

        errors = []
        for importer, modname, ispkg in pkgutil.walk_packages(
            flow_ai.__path__, prefix="flow_ai."
        ):
            try:
                importlib.import_module(modname)
            except Exception as exc:
                errors.append(f"{modname}: {exc}")

        assert not errors, f"Import failures:\n" + "\n".join(errors)
```

### 8. Tech-debt detection tests

```python
class TestTechDebt:
    """Flag known anti-patterns that should not spread."""

    def test_no_print_statements(self):
        """All output must use logger.*, never print()."""
        source = _read_all_source_files("src/flow_ai/")
        # Exclude __main__.py which legitimately prints
        for filepath, content in source:
            if "__main__" in filepath:
                continue
            tree = ast.parse(content)
            for node in ast.walk(tree):
                if isinstance(node, ast.Call) and _is_print_call(node):
                    pytest.fail(f"{filepath}:{node.lineno}: print() found -- use logger")

    def test_no_hardcoded_years(self):
        """No hardcoded year values like '2025', '2026'."""
        source = _read_all_source_files("src/flow_ai/")
        for filepath, content in source:
            for i, line in enumerate(content.splitlines(), 1):
                if re.search(r'\b20[2-3]\d\b', line) and "regex" not in line.lower():
                    pytest.fail(f"{filepath}:{i}: hardcoded year -- use dynamic year")
```

### 9. Fix broken tests immediately -- never accumulate

```python
# ANTI-PATTERN discovered across Phases 4-8:
# "2 pre-existing failures (stub Google Sheets test, app_env config test)"
# appeared in EVERY quick plan summary for 5 consecutive tasks
# Neither was ever fixed -- broken windows effect

# RULE: If a test is broken, either fix it or delete it in the SAME phase.
# Never carry forward "known failing" tests.
# If a test can't be fixed yet, mark it with:
@pytest.mark.skip(reason="Blocked by #123 -- Google Sheets stub needs update")
def test_something_broken():
    ...
# This is visible in test output and creates accountability
```

### 10. Machine-parseable Markdown audit tables + coverage-gate tests

The AST-inspection pattern extends naturally to human-curated Markdown source-of-truth tables (failure inventories, risk registers, feature-coverage matrices). The key: keep the table strictly formatted so it parses deterministically, then write a convention test that enforces structure + cross-references rows against real test nodes.

**Design:**

```markdown
<!-- .paul/phases/11-cascade-resilience/FAILURE-MODES.md -->

| ID | Mode | Risk | Coverage | Test Node | Category | Notes |
|----|------|------|----------|-----------|----------|-------|
| FM-01 | Read timeout on fetch_ohlcv counts as breaker failure | HIGH | covered | tests/data_feeds/test_circuit_breaker_timeouts.py::TestX::test_y | network | Closed by Plan 11-01 |
| FM-02 | ... | HIGH | uncovered | n/a | concurrency | Needs test |
| FM-26 | Slow-drip TCP hang | HIGH | deferred-to-11-05 | n/a | network | Needs Toxiproxy |
```

**Coverage-gate test** enforces invariants and cross-checks:

```python
# tests/chaos/test_failure_mode_coverage.py
import re
import subprocess
import sys
from pathlib import Path

MIN_COVERAGE_RATIO = 0.90
MIN_ENUMERATED_MODES = 20
VALID_RISKS = frozenset({"CRITICAL", "HIGH", "MEDIUM", "LOW"})
VALID_COVERAGE = frozenset({"covered", "uncovered", "deferred-to-11-05"})

def _parse_table(path: Path) -> list[dict]:
    """Parse the primary Markdown table by ID prefix."""
    rows, header = [], None
    for line in path.read_text().splitlines():
        if not line.strip().startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        # Skip separator rows (all dashes)
        if all(re.fullmatch(r"-+", c) for c in cells if c):
            continue
        if header is None and "ID" in cells:
            header = cells
            continue
        if header is None or len(cells) != len(header):
            continue
        row = dict(zip(header, cells))
        if row.get("ID", "").startswith("FM-"):
            rows.append(row)
    return rows

class TestCoverageGate:
    def test_minimum_modes(self, modes):
        assert len(modes) >= MIN_ENUMERATED_MODES

    def test_monotonic_ids(self, modes):
        """FM-01, FM-02, ... with no gaps. Catches silent deletes."""
        ids = [r["ID"] for r in modes]
        expected = [f"FM-{i:02d}" for i in range(1, len(ids) + 1)]
        assert ids == expected

    def test_valid_enums(self, modes):
        for row in modes:
            assert row["Risk"] in VALID_RISKS
            assert row["Coverage"] in VALID_COVERAGE

    def test_coverage_ratio(self, modes):
        local = [r for r in modes if r["Coverage"] != "deferred-to-11-05"]
        covered = sum(1 for r in local if r["Coverage"] == "covered")
        ratio = covered / len(local) if local else 0
        assert ratio >= MIN_COVERAGE_RATIO

    def test_every_covered_row_resolves_to_real_test(self, modes):
        """Cross-reference Test Node against pytest --collect-only output."""
        covered_nodes = [
            r["Test Node"].strip() for r in modes if r["Coverage"] == "covered"
        ]
        result = subprocess.run(
            [sys.executable, "-m", "pytest", "--collect-only", "-q"],
            capture_output=True, text=True,
        )
        collected = result.stdout + result.stderr
        missing = [n for n in covered_nodes if n not in collected]
        assert not missing, f"Doc references non-existent test nodes: {missing}"
```

**Why this works:**

- **Monotonic IDs catch silent deletions.** If someone removes FM-07, the ID list becomes non-contiguous and the test fails with a specific diff, forcing a conscious decision.
- **Valid-enum checks catch typos.** `covered-to-11-05` typo → fail fast instead of silent mis-categorization.
- **Coverage ratio is a one-way gate.** Once it crosses the threshold, backsliding fails CI.
- **The subprocess cross-reference prevents lying.** A row can't claim `covered` without a real test node; pytest's own collection is the ground truth.
- **`deferred-to-*` is an explicit escape hatch.** Separates "genuinely can't test here" from "forgot to test" — critical for multi-plan phases.

**When this pattern fits:**
- Failure-mode inventories (cascade risks, attack surfaces).
- Feature-coverage matrices (every user-facing capability → test pointer).
- Architectural-risk registers (long-term debt items with owner + review-trigger columns).
- Any curated list where the list ITSELF is a load-bearing artifact and drift between the list and reality would erode trust.

**Ratcheting + documentation:** include a "How to add a new row" section and a "Ratcheting principle" paragraph in the Markdown file itself. The coverage-gate test is the mechanical enforcement; the prose is the social contract.

### 11. Convention tests for curated Markdown are NOT a replacement for AST inspection of source code

Invariant 10 is additive, not substitutive. Use AST inspection (Invariants 1-9) for rules that live in code (decorators, function signatures, import patterns). Use Markdown parsing (Invariant 10) for curated human inventories. A project can and often should have both — the distinction is "mechanical rule over source" vs "audited claim over inventory."

---

## Related Skills

- `defensive-model-evolution/` -- Model rules that these tests enforce
- `tdd-workflow/` -- Write tests first, enforce conventions mechanically
- `contract-tdd-tsc-exclusion/` (under `learned/`) -- Uses the same ratcheting/subprocess-cross-reference technique for OpenAPI codegen drift
