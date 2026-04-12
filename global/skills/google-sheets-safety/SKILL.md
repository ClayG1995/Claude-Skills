---
name: google-sheets-safety
description: Google Sheets API safety patterns -- tab name quoting, trailing space handling, merged cell protection, template row immutability, serial API calls, sheetId vs spreadsheetId, formula injection prevention, and batch update best practices.
---

# Google Sheets Safety -- Prevent Silent API Failures

## When to Use

Reference this skill when:
- Writing any code that reads from or writes to Google Sheets
- Building range strings with tab names (A1 notation)
- Populating template spreadsheets
- Using `findReplace`, `updateCells`, or `batchUpdate`
- Working with the Google API Python client in async code

---

## Problem

Google Sheets API failures are frequently **silent**. A misspelled tab name returns empty data instead of an error. A trailing space in a tab name causes HTTP 400 with a generic message. Writing to a merged cell destroys adjacent data. These bugs are invisible during development and only surface in production with user data.

---

## Invariants

### 1. Tab names with spaces MUST be quoted in A1 notation

```python
# BAD: Unquoted tab name with spaces -- API returns error or wrong data
range_str = f"{tab_name}!A1:L500"
# If tab_name = "Yamaha CL5", this produces: Yamaha CL5!A1:L500  (invalid)

# GOOD: Always quote tab names
def _quote_tab(tab_name: str) -> str:
    """Wrap tab name in single quotes for A1 notation (handles spaces and special chars)."""
    escaped = tab_name.replace("'", "''")
    return f"'{escaped}'"

range_str = f"{_quote_tab(tab_name)}!A1:L500"
# Produces: 'Yamaha CL5'!A1:L500
```

### 2. Tab name constants MUST include trailing spaces that exist in the live template

```python
# BAD: Trailing space stripped -- targets non-existent tab, API fails silently
TAB_COMMS = "Comms List"       # Live tab is "Comms List " (trailing space!)
TAB_CREW = "Full Crew list"    # Live tab is "Full Crew list " (trailing space!)

# GOOD: Exact match including trailing spaces
TAB_COMMS = "Comms List "      # Trailing space preserved
TAB_CREW = "Full Crew list "   # Trailing space preserved
TAB_LODGING = "Lodging "       # Trailing space preserved
TAB_FLIGHTS = "Flights "       # Trailing space preserved

# BEST: Define constants from ONE source module, import everywhere
# src/flow_ai/constants/tab_names.py -- single source of truth
# Never hardcode tab names inline in other files
```

### 3. Never clear or overwrite template header/formatting rows

```python
# BAD: Clears row 1-2 which contain merged cells and formatting
await sheets.clear_range(spreadsheet_id, f"{tab}!A1:L500")
await sheets.update_range(spreadsheet_id, f"{tab}!A1", data)
# Result: Merged cells destroyed, header formatting lost

# GOOD: Only clear data rows, leave template rows intact
FIRST_DATA_ROW = 3  # Rows 1-2 are headers/formatting
await sheets.clear_range(spreadsheet_id, f"{tab}!A{FIRST_DATA_ROW}:L500")
await sheets.update_range(spreadsheet_id, f"{tab}!A{FIRST_DATA_ROW}", data)
# Template rows 1-2 preserved
```

### 4. Never write a plain value into a merged cell's first cell

```python
# BAD: Writing "#" to the first cell of a 6-column merge fills the entire merge
data = [["#", "Name", "Role", "Email", "Phone", "Notes"]]
# If A2:F2 is merged, writing "#" to A2 destroys B2-F2

# GOOD: Skip merged cells, or unmerge first, or write to cells outside the merge
# Check template merge info with get_grid_data() before writing
```

### 5. sheetId (int) vs spreadsheetId (string) -- never confuse them

```python
# BAD: Using the URL's alphanumeric spreadsheet ID where a numeric tab ID is needed
await sheets.batch_update(spreadsheet_id, [{
    "updateSheetProperties": {
        "properties": {"sheetId": spreadsheet_id},  # WRONG! This is a string
        "fields": "title"
    }
}])

# GOOD: Get numeric sheetId from sheet metadata
metadata = await sheets.get_metadata(spreadsheet_id)
sheet_id = next(
    s["properties"]["sheetId"]
    for s in metadata["sheets"]
    if s["properties"]["title"] == tab_name
)
# sheet_id is an int like 123456789
```

### 6. Serial API calls only -- no asyncio.gather for Google Sheets

```python
# BAD: Parallel calls hit per-user rate limits (429 errors)
results = await asyncio.gather(
    sheets.update_range(sid, "Tab1!A1", data1),
    sheets.update_range(sid, "Tab2!A1", data2),
    sheets.update_range(sid, "Tab3!A1", data3),
)

# GOOD: Serial calls, or batch into single API request
# Option A: Serial
for tab, data in updates:
    await sheets.update_range(sid, f"{_quote_tab(tab)}!A1", data)

# Option B: Single batchUpdate (preferred for multiple writes to same spreadsheet)
requests = [build_update_request(tab, data) for tab, data in updates]
await sheets.batch_update(sid, requests)
```

### 7. Use `valueInputOption="USER_ENTERED"` for formula support

```python
# BAD: Formulas treated as literal strings
await sheets.update_range(sid, range_str, [["=SUM(B4:B5)"]])
# Cell shows the literal text "=SUM(B4:B5)"

# GOOD: USER_ENTERED interprets formulas
await sheets.update_range(
    sid, range_str, [["=SUM(B4:B5)"]],
    value_input_option="USER_ENTERED"
)
```

### 8. Sanitize ALL user/AI data before writing -- prevent formula injection

```python
# BAD: User input written directly
await sheets.update_range(sid, range_str, [[user_input]])
# If user_input = "=IMPORTRANGE(...)" -- formula injection!

# GOOD: Pass through sanitize_cell_value()
from flow_ai.utils.sanitization import sanitize_cell_value
safe_value = sanitize_cell_value(user_input)
await sheets.update_range(sid, range_str, [[safe_value]])
# Dangerous prefixes (=, +, -, @) are escaped
# Dates matching mm-dd-yyyy get apostrophe prefix
```

### 9. Google API Python client is synchronous -- always use run_in_executor

```python
# BAD: Blocking the async event loop
result = service.spreadsheets().values().get(
    spreadsheetId=sid, range=range_str
).execute()

# GOOD: Wrap in executor
loop = asyncio.get_running_loop()
result = await loop.run_in_executor(
    None,
    lambda: service.spreadsheets().values().get(
        spreadsheetId=sid, range=range_str
    ).execute()
)
```

### 10. Re-apply header formatting after batch writes

```python
# After any writes that might affect row 1:
# Header row 1: CENTER/MIDDLE alignment, 18pt font
# This is a CLAUDE.md hard rule -- always re-apply
await sheets.format_header_row(spreadsheet_id, sheet_id)
```

---

## Related Skills

- `template-population-pipeline/` -- Execution ordering for template writes
- `error-surface-contract/` -- Surfacing write failures to users
