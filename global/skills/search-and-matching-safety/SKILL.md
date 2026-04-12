---
name: search-and-matching-safety
description: Patterns to prevent silent data corruption from substring collisions -- exact match first, longest-first replacement, minimum query length, normalization before comparison, and case-preserving content extraction.
---

# Search and Matching Safety -- Never Corrupt via Substring

## When to Use

Reference this skill when:
- Implementing any search/find/filter by name or identifier
- Implementing find-and-replace on templates or documents
- Processing user text input for matching (`/event-update`, `/delete-event`, etc.)
- Extracting content from text using keyword markers
- Any code that uses `in` operator for string matching

---

## Problem

Substring matching is the source of some of the most insidious bugs in this codebase. `[SHOW DATE]` corrupts `[SHOW START DATE]`. `"a"` matches every event. `"UAT-Test"` matches both `"UAT-Test"` and `"UAT-Test-Event"`. Text is lowercased for comparison but then the lowercased version is used for content extraction, destroying the original casing. These bugs are hard to test for because they only appear with specific data combinations.

---

## Invariants

### 1. Check exact match FIRST, fall through to substring only if needed

```python
# BAD: Substring matching returns ambiguous results
def _find_event(query: str, events: list[Event]) -> Event | list[Event]:
    matches = [e for e in events if query in e.name]
    if len(matches) == 1:
        return matches[0]
    elif len(matches) > 1:
        return matches  # "UAT-Test" matches both "UAT-Test" and "UAT-Test-Event"

# GOOD: Exact match first, then substring fallback
def _find_event(query: str, events: list[Event]) -> Event | list[Event]:
    normalized_query = _normalize(query)

    # Step 1: Exact match (fast path)
    exact = [e for e in events if _normalize(e.name) == normalized_query]
    if len(exact) == 1:
        return exact[0]

    # Step 2: Substring match (only if no exact match)
    partial = [e for e in events if normalized_query in _normalize(e.name)]
    if len(partial) == 1:
        return partial[0]
    elif len(partial) > 1:
        return partial  # Let caller handle ambiguity

    return []  # No matches
```

### 2. Enforce minimum query length for substring matching

```python
# BAD: Single character matches everything
query = "a"
matches = [e for e in events if query in e.name]
# Every event with "a" in its name matches -- nearly all of them

# GOOD: Minimum length guard
MIN_QUERY_LENGTH = 3

def _find_event(query: str, events: list[Event]) -> Event | list[Event]:
    if len(query.strip()) < MIN_QUERY_LENGTH:
        raise ValueError(
            f"Search query must be at least {MIN_QUERY_LENGTH} characters"
        )
    ...
```

### 3. Normalize BOTH query AND target before comparison

```python
# BAD: User types "UAT Test" but event is stored as "uat-test"
query = command["text"]  # "UAT Test"
matches = [e for e in events if query in e.name]  # No match!

# GOOD: Normalize both sides
def _normalize(text: str) -> str:
    return text.lower().strip().replace(" ", "-")

matches = [
    e for e in events
    if _normalize(query) in _normalize(e.name)
]
```

### 4. Sort replacements LONGEST-FIRST to prevent substring corruption

```python
# BAD: Short token processed first corrupts longer token
replacements = [
    ("[EVENT]", "UFC Fight Night"),        # Substring of [EVENT NAME]
    ("[EVENT NAME]", "UFC Fight Night"),
    ("[SHOW DATE]", "03-15-2026"),         # Substring of [SHOW START DATE]
    ("[SHOW START DATE]", "03-15-2026"),
]
for old, new in replacements:
    text = text.replace(old, new)
# "[EVENT NAME]" becomes "[UFC Fight Night NAME]"

# GOOD: Sort by length descending
replacements.sort(key=lambda pair: len(pair[0]), reverse=True)
for old, new in replacements:
    text = text.replace(old, new)
# "[SHOW START DATE]" replaced first, "[SHOW DATE]" can't corrupt it
```

### 5. Check longer keyword markers BEFORE shorter overlapping ones

```python
# BAD: "add to notes:" checked before "add to show notes:"
if "add to notes:" in message.lower():
    note = extract_after(message, "add to notes:")
elif "add to show notes:" in message.lower():
    show_note = extract_after(message, "add to show notes:")
# "add to show notes: mic check" matches "add to notes:" first!
# Content extracted as "show notes: mic check" -- WRONG

# GOOD: Check the longer/more-specific marker first
if "add to show notes:" in message.lower():
    show_note = extract_after(message, "add to show notes:")
elif "add to notes:" in message.lower():
    note = extract_after(message, "add to notes:")
```

### 6. Never extract content from lowercased text -- preserve original casing

```python
# BAD: Lowercase for matching, then extract from lowered text
clean = text.lower()
if "add to show notes:" in clean:
    idx = clean.index("add to show notes:") + len("add to show notes:")
    note = clean[idx:]  # Lowercased content! "MIC CHECK AT FOH" -> "mic check at foh"

# GOOD: Use case-insensitive regex on original text
import re
match = re.search(r"add to show notes:\s*(.*)", text, re.IGNORECASE)
if match:
    note = match.group(1)  # Preserves original casing: "MIC CHECK AT FOH"
```

### 7. Never use hardcoded year values as stop words

```python
# BAD: Breaks in 2027
stop_words = {"2025", "2026", "rider", "technical"}

# GOOD: Dynamic year matching
import re
def is_year_token(word: str) -> bool:
    return bool(re.match(r"^20\d{2}$", word))

stop_words = {"rider", "technical"}
# Filter: word not in stop_words and not is_year_token(word)
```

---

## Related Skills

- `template-population-pipeline/` -- Placeholder replacement ordering
- `google-sheets-safety/` -- findReplace substring behavior
