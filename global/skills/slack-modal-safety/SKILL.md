---
name: slack-modal-safety
description: Slack Block Kit modal hard limits (private_metadata 3000 chars, 100 blocks, date validation) and patterns to prevent silent data loss in wizard/multi-page flows.
---

# Slack Modal Safety Invariants

## When to Use

Reference this skill when:
- Building or modifying any Slack modal view
- Setting `private_metadata` via `json.dumps`
- Generating blocks dynamically from user data (dates, venues, items)
- Using a `plain_text_input` value as a loop counter
- Building multi-page wizard flows with `response_action="update"`

---

## Problem

Slack modals have three hard limits that are easy to hit in wizard/multi-page flows:
1. **`private_metadata` max 3000 characters** -- `json.dumps(meta)` of accumulated wizard state silently breaches this with 3+ entities carrying addresses/names/dates
2. **100 blocks per modal view** -- dynamically generated blocks (e.g., 3 blocks per date in a range) overflow with 34+ items in a single group
3. **No intra-group splitting** -- splitting logic that only breaks between groups (not within) lets a single large group blow past the limit

When any limit is hit, the Slack API rejects the payload. If the handler catches the exception with a bare `await ack()` fallback, the modal closes silently -- user loses all entered data with zero feedback.

---

## Invariants (ALWAYS enforce when building Slack modals)

### 1. Guard `private_metadata` size before every `json.dumps`

```python
# MANDATORY before any ack(response_action="update", view=...)
serialized_meta = json.dumps(meta)
if len(serialized_meta) > 3000:
    # Option A: Strip non-essential keys and retry
    # Option B: Store full state server-side, pass only a lookup key
    # Option C: Return response_action="errors" telling user to reduce input
    raise ValueError(f"private_metadata overflow: {len(serialized_meta)} chars")
```

### 2. Count blocks before returning any modal view

```python
_SLACK_BLOCK_LIMIT = 100  # Hard limit for modals
_SLACK_MESSAGE_BLOCK_LIMIT = 50  # Hard limit for messages

blocks = build_blocks(data)
if len(blocks) > _SLACK_BLOCK_LIMIT:
    # Must split into pages or truncate with user feedback
    raise ValueError(f"Block overflow: {len(blocks)} blocks")
```

### 3. Split WITHIN groups, not just between them

```python
# BAD: Only splits between venues -- one large venue overflows
if blocks and len(blocks) + venue_blocks > LIMIT:
    break  # Skips this venue, but what if it's the first?

# GOOD: Split within the group if needed
for chunk in _chunk_blocks(venue_blocks, max_per_page=90):
    pages.append(chunk)
```

### 4. Validate numeric inputs from `plain_text_input` before using in loops

```python
# BAD: User types "999" -> generates 999 x 3 = 2997 blocks
venue_count = int(venue_count_str)

# GOOD: Clamp to safe maximum
MAX_VENUES = 8
MAX_SHOWS_PER_VENUE = 20
venue_count = min(max(1, int(venue_count_str)), MAX_VENUES)
```

### 5. Validate date order before generating date-range blocks

```python
# BAD: start > end -> while loop produces 0 iterations, silent data loss
while current <= last:
    blocks.append(...)

# GOOD: Check order and surface error
if start > end:
    return ack(response_action="errors", errors={
        f"v{idx}_show_end_block": "End date must be on or after start date"
    })
```

### 6. Wrap `datetime.strptime` in try/except during block building

```python
# BAD: Crashes the entire modal render
first = datetime.strptime(date_str, "%Y-%m-%d")

# GOOD: Graceful fallback
try:
    first = datetime.strptime(date_str, "%Y-%m-%d")
except ValueError:
    logger.error("Invalid date format: %s", date_str)
    # Return error to user or skip with logged warning
```

### 7. For large wizard state, use server-side storage instead of private_metadata

```python
# BAD: Entire 3-page wizard state in private_metadata
"private_metadata": json.dumps(meta)  # Grows with every page

# GOOD: Store state server-side, pass only a key
wizard_id = str(uuid4())
await wizard_store.save(wizard_id, meta)
"private_metadata": json.dumps({"wizard_id": wizard_id})  # Always ~60 chars
```

---

## Related Skills

- `async-reliability-patterns/` - Retry, delivery guarantees, concurrency locks
- `error-surface-contract/` - Never-silent-failure patterns for Slack handlers
