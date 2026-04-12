---
name: template-population-pipeline
description: Execution ordering for template population -- duplication before fill, placeholder longest-first replacement, template audit before code, label-cell preservation, and belt-and-suspenders placeholder handling.
---

# Template Population Pipeline -- Never Corrupt Source Blocks

## When to Use

Reference this skill when:
- Writing code that duplicates template sections (rows, blocks, tabs)
- Writing code that replaces `[PLACEHOLDER]` tokens in spreadsheets
- Building or modifying any `MetadataPopulator`, `SheetDuplicator`, or population service
- Adding new placeholder tokens to `PLACEHOLDER_REPLACEMENTS`
- Populating label + value cells in pre-formatted templates

---

## Problem

Template population has a strict execution order. Violating it causes cascading failures that are nearly impossible to debug: placeholder tokens get overwritten before duplication copies them, shorter tokens corrupt longer tokens via substring matching, and label cells lose their prefixes. These bugs appeared across Phases 4, 6, 6.1, 7, and 8.

---

## Invariants

### 1. Execution order: Duplication -> Placeholder Fill -> Metadata Propagation

```python
# BAD: Metadata first -- destroys placeholders before duplication copies them
await metadata_populator.propagate(event)  # Fills [SHOW DATE] with "03-15-2026"
await sheet_duplicator.duplicate(event)    # Copies blocks, but placeholders are gone!
# Result: All duplicated blocks have the SAME date

# GOOD: Strict order
# Step 1: Duplicate source blocks (placeholders still intact in source)
await sheet_duplicator.duplicate(event)

# Step 2: Fill placeholders in ALL copies (including duplicated ones)
await sheet_duplicator.fill_placeholders(event)

# Step 3: Propagate metadata to fixed cells (headers, etc.)
await metadata_populator.propagate(event)
```

### 2. Sort placeholder replacements LONGEST-FIRST before applying

```python
# BAD: Short tokens corrupt longer tokens via substring matching
PLACEHOLDER_REPLACEMENTS = [
    ("[EVENT]", event_name),           # Matches inside [EVENT NAME]!
    ("[EVENT NAME]", event_name),
    ("[SHOW DATE]", show_date),        # Matches inside [SHOW START DATE]!
    ("[SHOW START DATE]", start_date),
]
# findReplace with matchEntireCell=False does substring matching
# "[EVENT]" in "[EVENT NAME]" -> "[UFC Fight Night NAME]"

# GOOD: Always sort longest-first
PLACEHOLDER_REPLACEMENTS = sorted(
    [
        ("[EVENT NAME]", event_name),
        ("[EVENT]", event_name),
        ("[SHOW START DATE]", start_date),
        ("[SHOW DATE]", show_date),
    ],
    key=lambda pair: len(pair[0]),
    reverse=True,  # LONGEST FIRST
)
# Now [SHOW START DATE] is replaced before [SHOW DATE] can match it
```

### 3. Audit ALL template cells for placeholders BEFORE writing population code

```python
# BAD: Assumed cell positions without checking the template
# Phase 6 wrote population code assuming B2 = event name
# Phase 6.1 found 8 cell position mismatches

# GOOD: Parse the live template first
# Step 1: Read live template structure
grid_data = await sheets.get_grid_data(template_id)
# Step 2: Find every cell containing "[" or "-DATE-" patterns
placeholders = find_all_placeholders(grid_data)
# Step 3: Map each placeholder to its exact (tab, row, col) position
# Step 4: THEN write the population code using discovered positions
```

### 4. Never overwrite label prefixes in template cells

```python
# BAD: Label cell had "Event Name: " but code wrote just the value
await sheets.update_cell(sid, "Tab!B2", event_name)
# Template showed "Event Name: UFC Fight Night" -> now shows just "UFC Fight Night"
# The "Event Name: " label is destroyed

# GOOD: Preserve the label prefix
label_prefix = "Event Name: "
await sheets.update_cell(sid, "Tab!B2", f"{label_prefix}{event_name}")

# BETTER: Read the cell first to detect the label
current = await sheets.read_cell(sid, "Tab!B2")
if current and ":" in current:
    label = current.split(":")[0] + ": "
    await sheets.update_cell(sid, "Tab!B2", f"{label}{event_name}")
```

### 5. Belt-and-suspenders: handle placeholders in BOTH population paths

```python
# GOOD: New placeholders handled by both findReplace AND fill pass
# Path 1: MetadataPopulator findReplace (global across all tabs)
PLACEHOLDER_REPLACEMENTS = [
    ("[SHOW DATE]", show_date),
    ("[DAY N DATE]", day_date),
]

# Path 2: SheetDuplicator _fill_placeholders (per-duplicated-block)
def _fill_placeholders(self, block, show):
    block.replace("[SHOW DATE]", show.formatted_date)
    block.replace("[DAY N DATE]", show.day_date)

# If one path is skipped (e.g., duplication disabled), the other catches it
```

### 6. Match the template's exact casing when replacing text

```python
# BAD: Case mismatch with template text
# Template has "CONVENIENCE" (uppercase)
# Code generates "Convenience" (title case)
# findReplace with matchCase=True misses it; matchCase=False corrupts other cells

# GOOD: Match the template exactly
placeholder_value = "CONVENIENCE"  # Matches template casing
```

### 7. Non-travel day filtering for date tokens

```python
# BAD: Using show_dates for day enumeration (includes travel days)
dates = show.show_dates  # Includes load-in, travel, off days

# GOOD: Use day_assignments filtered by DayType
non_travel_dates = [
    da.date for da in schedule.day_assignments
    if da.day_type != DayType.TRAVEL
]
# Labor Call Sheet and Catering Numbers use non_travel_dates
# Production Schedule uses calendar_days (all days including travel)
```

### 8. Single-date display truncation

```python
# BAD: Redundant range display
date_display = f"{start_date} - {end_date}"
# If start == end: "03-15-2026 - 03-15-2026" (ugly, confusing)

# GOOD: Single date for same start/end
if start_date == end_date:
    date_display = start_date
else:
    date_display = f"{start_date} - {end_date}"
```

### 9. Auto-populate immediately after scaffolding

```python
# BAD: Templates cloned but placeholders left as-is until manual modal submission
await scaffolder.clone_templates(event)
# User opens spreadsheet and sees "[EVENT NAME]" everywhere -- looks broken

# GOOD: Run initial metadata propagation right after scaffolding
await scaffolder.clone_templates(event)
await metadata_populator.propagate(event, initial=True)
# At minimum, event name is filled in all templates
```

---

## Related Skills

- `google-sheets-safety/` -- Tab name quoting, merged cells, API patterns
- `error-surface-contract/` -- Surfacing population failures to users
