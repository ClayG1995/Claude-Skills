---
name: error-surface-contract
description: Patterns to prevent silent failures in async handlers -- enforcing error wrapper usage, eliminating bare ack() fallbacks, matching error block IDs to current page, and ensuring crash feedback channels are always reachable.
---

# Error Surface Contract -- Never Silent Failures

## When to Use

Reference this skill when:
- Writing or modifying any Slack command handler
- Writing or modifying any `view_submission` handler
- Writing or modifying any error wrapper / context manager
- Any time a `try/except` block calls `await ack()` in the except path
- Any time a handler imports a utility it doesn't use
- Any destructive operation (delete, archive, rename)

---

## Problem

The most dangerous pattern: error handling code *exists* but is *never applied*. Users see blank modal closes, missing notifications, and phantom data loss with zero feedback. Specific anti-patterns:

1. **Imported but unused error wrappers** -- `from handler_utils import async_command_error_handler` appears in imports, but no handler actually uses `async with async_command_error_handler(...)`
2. **Bare `await ack()` as exception fallback** -- when a modal transition (`response_action="update"`) fails, the `except` block does `await ack()` which closes the modal without any error message
3. **Error handler hardcodes wrong block IDs** -- `response_action="errors"` references `{"event_name_block": "..."}` but that block doesn't exist on Pages 2 or 3
4. **Post-ack crash handler has no channel to reach** -- `_feedback_channel = meta.get("channel_id", "")` is always empty because `channel_id` was never stored in metadata

---

## Invariants

### 1. Every handler MUST use its error wrapper -- enforce via convention

```python
# BAD: Wrapper imported but not used
from handler_utils import async_command_error_handler

@app.command("/my-command")
async def handle(ack, command, client):
    await ack()
    # ... bare code, exception escapes silently ...

# GOOD: Every handler body wrapped
@app.command("/my-command")
async def handle(ack, command, client):
    await ack()
    async with async_command_error_handler(
        client, command["channel_id"], command["user_id"], "/my-command", logger
    ):
        # ... all handler logic inside the wrapper ...
```

### 2. Modal transition `except` MUST use `response_action="errors"`, never bare `ack()`

```python
# BAD: Silent modal close -- user loses all data
try:
    page2 = build_page2(meta)
    await ack(response_action="update", view=page2)
except Exception:
    logger.exception("Failed to build Page 2")
    await ack()  # MODAL CLOSES. USER SEES NOTHING.

# GOOD: Keep modal open with inline error
try:
    page2 = build_page2(meta)
    await ack(response_action="update", view=page2)
except Exception:
    logger.exception("Failed to build Page 2")
    await ack(
        response_action="errors",
        errors={FIRST_REQUIRED_BLOCK_ON_THIS_PAGE: "Something went wrong. Please try again."}
    )
```

### 3. Error block IDs must match the CURRENT page's blocks

```python
# BAD: Hardcoded block that only exists on Page 1
errors={"event_name_block": "Error"}  # Pages 2 & 3 don't have this block

# GOOD: Error handler accepts the block ID for the current page
@contextlib.asynccontextmanager
async def transition_error_handler(ack, error_block_id, logger):
    try:
        yield
    except Exception as exc:
        logger.error("Transition failed: %s", exc, exc_info=True)
        await ack(response_action="errors", errors={
            error_block_id: "An error occurred. Please try again."
        })
```

### 4. Audit rule: if a module imports an error wrapper, grep for its usage

```python
# AUDIT CHECK: For every `from X import error_handler`:
#   1. Count how many functions in the file use `async with error_handler`
#   2. Count how many handler functions exist in the file
#   3. If usage_count < handler_count -> BUG: unprotected handlers exist
```

### 5. Never define a user-notification path that depends on data you don't propagate

```python
# BAD: Tries to notify user but channel_id was never stored
_feedback_channel = meta.get("channel_id", "")
if _feedback_channel and user_id:
    await client.chat_postEphemeral(channel=_feedback_channel, ...)
# Result: condition is always False, error is always invisible

# GOOD: Either propagate the channel through the entire flow, or use a different mechanism
# Option A: Store channel_id in meta on Page 1
meta["channel_id"] = command["channel_id"]

# Option B: Look up the event's channel from the event store
event = await event_store.get(event_id)
if event and event.slack_channel_id:
    await client.chat_postEphemeral(channel=event.slack_channel_id, ...)
```

### 6. Delete/destructive commands need confirmation or undo

```python
# BAD: Immediate irreversible action on a mistyped event name
@app.command("/delete-event")
async def handle(ack, command, client):
    await ack()
    match = await _find_event(query, app, command, client)
    await archive_channel(match)  # Done. No confirmation. No undo.

# GOOD: Confirmation step or soft-delete with recovery window
@app.command("/delete-event")
async def handle(ack, command, client):
    await ack()
    match = await _find_event(query, app, command, client)
    await client.chat_postEphemeral(
        channel=command["channel_id"],
        user=command["user_id"],
        text=f"Are you sure you want to archive *{match.name}*?",
        blocks=[confirm_button_block(match.event_id)]
    )
```

---

## Related Skills

- `slack-modal-safety/` - Block Kit hard limits and metadata overflow prevention
- `async-reliability-patterns/` - Retry, delivery guarantees, concurrency locks
