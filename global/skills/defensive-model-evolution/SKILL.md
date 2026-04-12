---
name: defensive-model-evolution
description: Patterns for evolving Pydantic models, enums, and JSON schemas without breaking existing data -- backward-compatible defaults, enum-before-consumer, co-created models, intentional field suppression, and defensive JSON loaders.
---

# Defensive Model Evolution -- Never Break Existing Data

## When to Use

Reference this skill when:
- Adding new fields to Pydantic models
- Adding new values to `str, Enum` classes
- Changing the shape of JSON data stores
- Creating new models for a new feature phase
- Any model field might be consumed by downstream code
- Loading JSON files that may have legacy or modern formats

---

## Problem

Models evolve across phases. New fields, new enum values, restructured nested objects. Every change risks breaking existing serialized data (JSON stores, event files), import-time crashes (`ValueError` for unknown enum values), and silent data loss (upstream populates a field that no downstream consumer reads). These bugs appeared across Phases 1, 4, 6, 8, 8.1, 8.2, and 14.

---

## Invariants

### 1. New fields MUST have defaults -- never require them on existing models

```python
# BAD: Adding a required field to an existing model
class Event(BaseModel):
    name: str
    event_type: EventType  # Required! Existing events without this field crash on load

# GOOD: New fields always have defaults
class Event(BaseModel):
    name: str
    event_type: EventType = EventType.CONCERT  # Safe default
    venue_count: int = 1                        # Safe default
    schedule: EventSchedule | None = None       # Optional, None default

# For new list fields, use empty list default
class EventSchedule(BaseModel):
    venues: list[Venue] = []
    day_assignments: list[DayAssignment] = []   # Empty list, not None
```

### 2. Extend enums BEFORE any code references the new values

```python
# BAD: Consumer code references new enum value before it's added
# File: crew_manager.py (added in Phase 8, Task 3)
if member.role == CrewRole.FOLLOW_SPOT:  # ValueError if FOLLOW_SPOT not in enum!
    ...

# File: enums.py (added in Phase 8, Task 5 -- TOO LATE)
class CrewRole(str, Enum):
    FOLLOW_SPOT = "FOLLOW_SPOT"

# GOOD: Add enum values in Task 1 of the phase, before any consumer code
# Phase 8, Task 1: Extend enums
class CrewRole(str, Enum):
    AUDIO = "AUDIO"
    LIGHTING = "LIGHTING"
    FOLLOW_SPOT = "FOLLOW_SPOT"  # Added first

# Phase 8, Task 3: Now safe to reference
if member.role == CrewRole.FOLLOW_SPOT:
    ...
```

### 3. Co-create models with their consuming service -- not speculatively

```python
# BAD: Creating models "for later use" without a consumer
# models/population.py created in Phase 4 but not used until Phase 6
# By Phase 6, the model shape was wrong for the actual consumer

# GOOD: Create models in the same PR as the service that uses them
# Phase 6: CrewPopulationService + PopulationResult model in same commit
class PopulationResult(BaseModel):
    tab_name: str
    rows_written: int
    errors: list[str] = []

class CrewPopulationService:
    async def populate(self, event: Event) -> PopulationResult:
        ...
```

### 4. Document why extracted fields are intentionally suppressed

```python
# BAD: Field extracted but silently dropped -- looks like a bug
parsed_data = extract_from_rider(pdf)
# parsed_data has doors_time, show_time, curfew
# But population code skips them with no explanation

# GOOD: Explicit suppression with documentation
_EVENT_ONLY_FIELDS = {
    "doors_time",   # Event-level field -> column B from Slack modal, not rider
    "show_time",    # Event-level field -> column B from Slack modal, not rider
    "curfew",       # Event-level field -> column B from Slack modal, not rider
}

for field, value in parsed_data.items():
    if field in _EVENT_ONLY_FIELDS:
        continue  # Intentionally suppressed: these come from Slack modal, not riders
    await self._write_artist_column(field, value)
```

### 5. Defensive JSON loaders -- handle both legacy and modern formats

```python
# BAD: Assumes one specific JSON structure
def _load_from_file(self, path: Path) -> list[dict]:
    data = json.loads(path.read_text())
    return data["crew"]  # KeyError if legacy format is a flat list!

# GOOD: Handle both formats
def _load_from_file(self, path: Path) -> list[dict]:
    data = json.loads(path.read_text())
    if isinstance(data, list):
        # Legacy format: flat array of crew members
        return data
    elif isinstance(data, dict) and "crew" in data:
        # Modern format: {"crew": [...], "radioChannels": {...}}
        return data["crew"]
    else:
        logger.warning("Unknown JSON format in %s, returning empty", path)
        return []
```

### 6. Use `X | None` syntax, never `Optional[X]`

```python
# BAD: Optional import
from typing import Optional
schedule: Optional[EventSchedule] = None

# GOOD: Union syntax (enforced by test_no_optional_import)
schedule: EventSchedule | None = None
```

### 7. Model objects flowing through pipelines MUST have all downstream fields populated

```python
# BAD: Show object created with only name -- downstream code needs dates
show = Show(name=show_name, venue_index=venue_idx)
# Later: _count_copies(show) checks show.show_dates -- it's empty!
# Result: Zero copies, entire duplication system silently broken

# GOOD: Populate ALL fields needed by downstream consumers
show = Show(
    name=show_name,
    venue_index=venue_idx,
    show_dates=parsed_dates,     # Needed by _count_copies
    loadin_date=loadin_date,     # Needed by schedule builder
)

# BEST: Add a validation method at pipeline boundaries
def validate_for_duplication(show: Show) -> None:
    """Assert all fields needed by the duplication pipeline are populated."""
    assert show.show_dates, f"Show '{show.name}' has no show_dates"
    assert show.venue_index is not None, f"Show '{show.name}' has no venue_index"
```

### 8. Single canonical model -- no per-phase duplicates

```python
# BAD: Event defined differently in Phase 1, 2, and 4
# phase_01/models.py: Event with 5 fields
# phase_02/models.py: Event with 8 fields (different names!)
# phase_04/models.py: Event with 20 fields

# GOOD: One canonical Event model in src/flow_ai/models/event.py
# Phase 1 creates it, subsequent phases extend it with new fields (with defaults)
# All phases import from the same location
```

### 9. All domain enums extend `str, Enum` for JSON serialization

```python
# BAD: Plain Enum -- not JSON-serializable
class DayType(Enum):
    SHOW = "SHOW"

# GOOD: str + Enum -- values are strings, JSON-safe
class DayType(str, Enum):
    SHOW = "SHOW"
    TRAVEL = "TRAVEL"
    LOAD_IN = "LOAD_IN"
    OFF = "OFF"

# Values in SCREAMING_SNAKE_CASE for Flutter compatibility
```

---

## Related Skills

- `convention-enforcement-tests/` -- Tests that mechanically enforce model rules
- `template-population-pipeline/` -- How models flow through the population pipeline
