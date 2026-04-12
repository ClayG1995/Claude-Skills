````skill
---
name: graceful-partial-failure
description: Patterns for multi-step operations that partially succeed -- per-step error collection, conditional persistence, partial success reporting, idempotent retries, and sanitization at every write boundary.
---

# Graceful Partial Failure -- Never Silently Half-Succeed

## When to Use

Reference this skill when:
- Writing multi-step pipelines (scaffolding, population, duplication)
- Any operation that writes to multiple external systems (Sheets, Drive, Dropbox)
- Code that persists state after a sequence of operations
- Operations that should be retryable/idempotent
- Adding deduplication logic (known-file tracking, processed-job tracking)
- Any function that returns a result object with an `errors` list

---

## Problem

Multi-step operations that partially succeed are worse than operations that fully fail. A full failure is obvious -- the user sees an error and retries. A partial success looks like a success but leaves the system in an inconsistent state: folders created but no sheets inside them, events saved as "scaffolded" but missing all their templates, deduplication markers set before the handler actually succeeds. These bugs produce phantom data and confused users.

---

## Invariants

### 1. Collect errors per step -- never stop on first non-critical failure

```python
# BAD: First failure aborts the entire pipeline
async def scaffold_event(self, event: Event) -> ScaffoldResult:
    folder_id = await self._create_drive_folder(event)  # If this fails...
    sheets = await self._clone_templates(event, folder_id)  # ...this never runs
    docs = await self._create_documents(event, folder_id)   # ...neither does this
    return ScaffoldResult(folder_id=folder_id, sheets=sheets, documents=docs)

# GOOD: Try all steps, collect errors, report partial results
async def scaffold_event(self, event: Event) -> ScaffoldResult:
    errors: list[str] = []

    # Phase 1: Drive folder (critical -- downstream depends on it)
    folder_id = ""
    try:
        folder_id = await self._create_drive_folder(event)
    except Exception as e:
        errors.append(f"Drive folder failed: {e}")
        logger.error("Phase 1 failed for %s: %s", event.event_id, e)

    # Phase 2: Templates (depends on folder_id)
    sheets: list[ClonedSheet] = []
    if folder_id:
        try:
            sheets = await self._clone_templates(event, folder_id)
        except Exception as e:
            errors.append(f"Template cloning failed: {e}")

    # Phase 3: Documents (independent of Phase 2)
    docs: list[CreatedDoc] = []
    if folder_id:
        try:
            docs = await self._create_documents(event, folder_id)
        except Exception as e:
            errors.append(f"Document creation failed: {e}")

    return ScaffoldResult(
        folder_id=folder_id,
        sheets=sheets,
        documents=docs,
        errors=errors,
    )
```

### 2. Callers MUST check partial-failure results before persisting state

```python
# BAD: Save event as scaffolded regardless of errors
result = await scaffolder.scaffold_event(event)
event.gdrive_folder_id = result.folder_id
event.status = EventStatus.SCAFFOLDED
await event_store.save(event)  # Saved as "scaffolded" even if sheets are empty!

# GOOD: Check errors before marking as complete
result = await scaffolder.scaffold_event(event)
if result.errors:
    logger.warning("Scaffold partial failure for %s: %s", event.event_id, result.errors)
    # Option A: Don't persist -- let user retry
    await notify_user(f"Event setup had errors:\n" + "\n".join(result.errors))
    return

    # Option B: Persist partial state with explicit status
    event.status = EventStatus.SCAFFOLD_PARTIAL
    event.scaffold_errors = result.errors
    await event_store.save(event)
    await notify_user(f"Event partially set up. Missing: {result.errors}")
    return

# Only mark complete if truly complete
event.status = EventStatus.SCAFFOLDED
await event_store.save(event)
```

### 3. Mark deduplication AFTER handler success, not before

```python
# BAD: File marked as known before processing completes
for f in new_files:
    file_key = f"dropbox:{event_id}:{f['path']}"
    self._known_files.add(file_key)      # Marked as processed
    await self._process_file(event, f)   # If this crashes, file is "known" but never processed

# GOOD: Mark as known only after successful processing
for f in new_files:
    file_key = f"dropbox:{event_id}:{f['path']}"
    try:
        await self._process_file(event, f)
        self._known_files.add(file_key)  # Only after success
    except Exception as e:
        logger.error("Failed to process %s: %s -- will retry next cycle", f['path'], e)
        # file_key NOT added -- will be retried on next poll
```

### 4. Multi-axis operations must cover ALL copies, not just the first

```python
# BAD: Secondary axis duplication only applied to original venue block
async def _duplicate_tab_dual_axis(self, ...):
    # Duplicate rows for shows (primary axis) -- correct for all venues
    for show_idx in range(num_shows):
        await self._copy_block(source_range, target_range)

    # Expand columns for venues (secondary axis) -- BUG: only expands first block
    if venue_count > 1:
        await self._expand_columns(original_venue_range)  # Only row 1's venue block!
    # Result: Shows 2-N have no venue column expansion

# GOOD: Apply secondary axis expansion to every duplicated block
async def _duplicate_tab_dual_axis(self, ...):
    # Phase 1: Primary axis (rows for shows)
    show_offsets = []
    for show_idx in range(num_shows):
        offset = await self._copy_block(source_range, target_range)
        show_offsets.append(offset)

    # Phase 2: Secondary axis (columns for venues) -- for EVERY show block
    if venue_count > 1:
        for offset in show_offsets:
            adjusted_range = self._offset_range(original_venue_range, offset)
            await self._expand_columns(adjusted_range)
```

### 5. Sanitize at EVERY write boundary -- not just some

```python
# BAD: RiderPopulator sanitizes, but PersonnelPopulator doesn't
# rider_populator.py
safe = sanitize_cell_value(rider_data[field])
await sheets.update_range(sid, range_str, [[safe]])  # ✓ Sanitized

# personnel_populator.py
rows.append([i, title, member.name, member.phone])   # ✗ Raw values!
await sheets.update_range(sid, range_str, rows)       # Formula injection risk

# GOOD: Sanitize at every write boundary, no exceptions
from flow_ai.utils.sanitization import sanitize_cell_value

def _build_crew_list_data(self, members: list[CrewMember]) -> list[list]:
    rows = []
    for i, member in enumerate(members, 1):
        rows.append([
            i,
            sanitize_cell_value(member.role_title),
            sanitize_cell_value(member.name),
            sanitize_cell_value(member.phone or ""),
            sanitize_cell_value(member.email or ""),
            "",
            "",
            sanitize_cell_value(member.notes or ""),
        ])
    return rows

# BEST: Add a convention-enforcement test
def test_all_sheets_writes_sanitized():
    """Every Sheets write call must pass through sanitize_cell_value."""
    source = inspect.getsource(personnel_populator)
    assert "sanitize_cell_value" in source, (
        "personnel_populator.py writes to Sheets without sanitize_cell_value"
    )
```

### 6. Pipeline results must distinguish partial from full success

```python
# BAD: Boolean success flag hides partial failure
@dataclass
class PipelineResult:
    success: bool          # True even if 3 of 5 steps failed?
    errors: list[str]

# GOOD: Explicit status enum
class PipelineStatus(str, Enum):
    FULL_SUCCESS = "full_success"       # All steps completed
    PARTIAL_SUCCESS = "partial_success" # Some steps failed, some succeeded
    FULL_FAILURE = "full_failure"       # All steps failed or critical step failed

@dataclass
class PipelineResult:
    status: PipelineStatus
    completed_steps: list[str]
    failed_steps: list[str]
    errors: list[str]

    @property
    def has_errors(self) -> bool:
        return len(self.errors) > 0
```

### 7. Idempotent operations: safe to retry without double-applying

```python
# BAD: Retry creates duplicate rows in spreadsheet
async def populate_crew(self, event: Event) -> None:
    rows = self._build_rows(event.crew)
    await sheets.append_rows(sid, tab, rows)  # Retry = double rows!

# GOOD: Clear-then-write for idempotent population
async def populate_crew(self, event: Event) -> None:
    rows = self._build_rows(event.crew)
    await sheets.clear_range(sid, f"{tab}!A{FIRST_DATA_ROW}:H500")
    await sheets.update_range(sid, f"{tab}!A{FIRST_DATA_ROW}", rows)
    # Retry produces same result -- idempotent
```

---

## Related Skills

- `error-surface-contract/` -- Surfacing partial failures to users via Slack
- `template-population-pipeline/` -- Correct ordering for multi-step population
- `resilient-data-loading/` -- Load-path resilience for data stores

````
