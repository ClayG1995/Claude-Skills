---
name: async-reliability-patterns
description: Async reliability patterns for Python/Slack bots -- retry with backoff, delivery tracking for fire-and-forget tasks, concurrency locks on file stores, service availability guards, and reverse indexing.
---

# Async Reliability & Delivery Guarantees

## When to Use

Reference this skill when:
- Using `asyncio.create_task()` anywhere
- Making direct Slack API calls (`chat_postMessage`, `chat_postEphemeral`, `views_open`)
- Working with file-based persistence stores (`json.dumps` -> `write_text` -> `replace`)
- Using the `getattr(app, "_service", None)` pattern
- Calling `list_all()` + iterate on hot paths (event handlers)
- Building multi-page modal flows where post-completion error feedback needs a channel

---

## Problem

Multiple reliability anti-patterns compound to make failures invisible:
1. **Fire-and-forget `asyncio.create_task()`** -- exceptions are logged but user is never notified; task reference is lost; app shutdown cancels silently
2. **No retry/backoff on Slack API sends** -- transient 429/5xx errors permanently lose notifications
3. **No concurrency lock on file-based stores** -- parallel async handlers corrupt JSON persistence (one has `asyncio.Lock`, another doesn't)
4. **`getattr(app, "_service", None)` with silent None skip** -- missing service attachment silently skips entire code paths with no log or error
5. **O(n) linear scan per event** -- `list_all()` + iterate on every incoming Slack event, no index by channel_id

---

## Invariants

### 1. Never fire-and-forget without delivery tracking

```python
# BAD: Exception vanishes, user never knows
asyncio.create_task(do_work())

# GOOD: Track the task and surface failures
task = asyncio.create_task(do_work())
task.add_done_callback(_on_task_done)

def _on_task_done(t: asyncio.Task):
    if t.cancelled():
        return
    exc = t.exception()
    if exc:
        logger.error("Background task failed: %s", exc)
        # Queue a user notification about the failure
        asyncio.create_task(notify_user_of_failure(channel_id, str(exc)))
```

### 2. All Slack sends go through a gateway with retry

```python
# BAD: Direct single-shot send
await client.chat_postMessage(channel=ch, text=msg)

# GOOD: Gateway with retry for retryable errors
async def send_with_retry(client, *, channel, text, blocks=None, max_retries=3):
    for attempt in range(max_retries):
        try:
            return await client.chat_postMessage(
                channel=channel, text=text, blocks=blocks
            )
        except SlackApiError as e:
            error = e.response.get("error", "")
            status = e.response.status_code
            if status == 429 or status >= 500:
                wait = (2 ** attempt) + random.uniform(0, 1)
                logger.warning("Slack retry %d/%d after %s", attempt+1, max_retries, error)
                await asyncio.sleep(wait)
            else:
                raise  # Non-retryable (channel_not_found, etc.)
    raise SlackApiError("Max retries exceeded", e.response)
```

### 3. Every async file-based store MUST use `asyncio.Lock`

```python
# BAD: No lock -- concurrent saves corrupt file
async def save(self):
    tmp.write_text(json.dumps(data))
    tmp.replace(self.path)

# GOOD: Atomic write behind lock
async def save(self):
    async with self._lock:
        tmp.write_text(json.dumps(data))
        tmp.replace(self.path)
```

### 4. Service availability: fail loudly or guard explicitly

```python
# BAD: Silently skip entire feature if service missing
populator = getattr(app, "_populator", None)
if populator is not None:
    await populator.propagate(event, metadata)
# (if populator is None, nothing happens, no log, no error)

# GOOD: Log a warning at minimum, or fail if service is required
populator = getattr(app, "_populator", None)
if populator is None:
    logger.warning("MetadataPopulator not attached -- skipping propagation for %s", event.event_id)
else:
    await populator.propagate(event, metadata)

# BEST: For required services, fail fast
populator = app._populator  # AttributeError if not attached = immediate, obvious failure
```

### 5. Index frequently-queried fields instead of scanning

```python
# BAD: O(n) on every incoming event
async def is_event_channel(channel_id, store):
    events = await store.list_all()
    return any(e.slack_channel_id == channel_id for e in events)

# GOOD: Maintain a reverse index
class EventStore:
    def __init__(self):
        self._by_channel: dict[str, Event] = {}

    async def save(self, event):
        async with self._lock:
            self._cache[event.event_id] = event
            if event.slack_channel_id:
                self._by_channel[event.slack_channel_id] = event
            self._persist()

    async def get_by_channel(self, channel_id) -> Event | None:
        return self._by_channel.get(channel_id)
```

### 6. Never store user-facing feedback channel only in wizard metadata

```python
# BAD: channel_id is available in the command but never stored
meta = {"event_id": event_id}  # Where does channel_id go?

# GOOD: Always propagate feedback channel through wizard state
meta = {"event_id": event_id, "channel_id": command["channel_id"]}
```

---

## Related Skills

- `slack-modal-safety/` - Block Kit hard limits and metadata overflow prevention
- `error-surface-contract/` - Never-silent-failure patterns for Slack handlers
