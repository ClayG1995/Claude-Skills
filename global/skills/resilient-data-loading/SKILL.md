````skill
---
name: resilient-data-loading
description: Patterns for loading persisted data without catastrophic loss -- skip-and-log bad records, bounded in-memory collections, pre-write backups, size-before-buffer, and queue backpressure.
---

# Resilient Data Loading -- Never Lose Good Data

## When to Use

Reference this skill when:
- Loading JSON/file-based data stores into memory
- Building or modifying any `_load()` or `_load_from_file()` method
- Working with in-memory caches, sets, or dicts that grow with usage
- Accepting external file uploads or downloads
- Using `asyncio.Queue` for work distribution
- Any code path where a single bad record could affect unrelated good records

---

## Problem

All-or-nothing load patterns are the most common source of catastrophic data loss in this codebase. A single malformed JSON record wipes the entire in-memory cache. An unbounded set grows forever on long-running deployments. A 500 MB file gets fully buffered into memory before anyone checks its size. These bugs are invisible during development (small datasets, short runtimes, trusted inputs) and only surface in production under real-world conditions.

---

## Invariants

### 1. Never wipe valid data because of one bad record

```python
# BAD: All-or-nothing -- one malformed record blanks the entire cache
def _load(self) -> None:
    try:
        raw = json.loads(self.data_file.read_text())
        self._cache = {
            eid: Event.model_validate(data) for eid, data in raw.items()
        }
    except Exception as e:
        logger.warning("Failed to load: %s", e)
        self._cache = {}  # <-- ALL records lost if ONE is bad

# GOOD: Skip-and-log bad records, keep all valid ones
def _load(self) -> None:
    try:
        raw = json.loads(self.data_file.read_text())
    except (json.JSONDecodeError, OSError) as e:
        logger.error("Cannot read data file %s: %s", self.data_file, e)
        self._cache = {}
        return

    loaded: dict[str, Event] = {}
    errors: list[str] = []
    for eid, data in raw.items():
        try:
            loaded[eid] = Event.model_validate(data)
        except (ValidationError, ValueError) as e:
            errors.append(f"Skipped event {eid}: {e}")
            logger.warning("Skipped malformed event %s: %s", eid, e)

    self._cache = loaded  # Good records preserved
    if errors:
        logger.warning("Loaded %d events, skipped %d bad records", len(loaded), len(errors))
```

### 2. Parse each record independently -- isolate failures

```python
# BAD: Single loop where one bad enum crashes the whole batch
members = []
for entry in raw:
    entry["role"] = CrewRole(entry["role"])  # ValueError on unknown role kills ALL
    members.append(CrewMember(**entry))
return members  # Never reached if any entry is bad

# GOOD: Try each record independently
members = []
for i, entry in enumerate(raw):
    try:
        entry["role"] = CrewRole(entry.get("role", ""))
        if entry.get("position"):
            entry["position"] = RadioPosition(entry["position"])
        members.append(CrewMember(**entry))
    except (ValueError, KeyError, TypeError) as e:
        logger.warning("Skipped crew member at index %d: %s", i, e)
return members  # Returns all valid members
```

### 3. Bound in-memory collections -- add eviction or max-size caps

```python
# BAD: Set grows forever, no eviction
class FileWatcher:
    def __init__(self):
        self._known_files: set[str] = set()  # Only grows, never shrinks

    async def _check(self, event):
        for f in files:
            self._known_files.add(f"dropbox:{event.event_id}:{f}")
        # Archived events' keys stay forever -- memory leak over months

# GOOD: Prune stale entries periodically
class FileWatcher:
    def __init__(self):
        self._known_files: set[str] = set()

    async def _prune_known_files(self, active_event_ids: set[str]) -> None:
        """Remove tracked files for events no longer active."""
        stale = {k for k in self._known_files
                 if k.split(":")[1] not in active_event_ids}
        self._known_files -= stale
        if stale:
            logger.info("Pruned %d stale file keys", len(stale))

# ALSO GOOD: Use a bounded dict with LRU eviction
from collections import OrderedDict

class BoundedSet:
    def __init__(self, max_size: int = 10_000):
        self._items: OrderedDict[str, None] = OrderedDict()
        self._max = max_size

    def add(self, key: str) -> None:
        self._items[key] = None
        self._items.move_to_end(key)
        while len(self._items) > self._max:
            self._items.popitem(last=False)  # Evict oldest
```

### 4. Size-check BEFORE buffering -- use streaming or Content-Length

```python
# BAD: Download entire file, then check size
file_bytes = await download_file(url)  # 500 MB fully in memory
if len(file_bytes) > max_bytes:
    raise ValueError("Too large")  # Memory already consumed

# GOOD: Check Content-Length header first, stream with cap
async def download_file_bounded(url: str, max_bytes: int) -> bytes:
    async with httpx.AsyncClient() as client:
        async with client.stream("GET", url) as response:
            content_length = response.headers.get("content-length")
            if content_length and int(content_length) > max_bytes:
                raise ValueError(f"File too large: {content_length} bytes")

            chunks = []
            total = 0
            async for chunk in response.aiter_bytes(chunk_size=65536):
                total += len(chunk)
                if total > max_bytes:
                    raise ValueError(f"File exceeded {max_bytes} byte limit during download")
                chunks.append(chunk)

            return b"".join(chunks)
```

### 5. Use bounded queues with backpressure

```python
# BAD: Unbounded queue -- if worker stalls, jobs pile up forever
rider_queue: asyncio.Queue = asyncio.Queue()

# GOOD: Bounded queue with explicit maxsize
MAX_PENDING_JOBS = 50
rider_queue: asyncio.Queue = asyncio.Queue(maxsize=MAX_PENDING_JOBS)

# Producer must handle full queue
try:
    rider_queue.put_nowait(job)
except asyncio.QueueFull:
    logger.warning("Rider parse queue full (%d jobs) -- rejecting %s", MAX_PENDING_JOBS, job.file_name)
    await notify_user("Rider parsing is busy. Please try again in a few minutes.")
```

### 6. Pre-write backup for critical data stores

```python
# BAD: Overwrite in place -- no recovery if write corrupts
def _persist(self) -> None:
    tmp = self.data_file.with_suffix(".tmp")
    tmp.write_text(json.dumps(data))
    tmp.replace(self.data_file)  # Atomic, but no backup of previous version

# GOOD: Copy current file before overwriting
import shutil
from datetime import datetime

def _persist(self) -> None:
    if self.data_file.exists():
        backup_dir = self.data_file.parent / "backups"
        backup_dir.mkdir(exist_ok=True)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup = backup_dir / f"{self.data_file.stem}_{timestamp}.json"
        shutil.copy2(self.data_file, backup)
        # Optional: prune backups older than 7 days
        _prune_old_backups(backup_dir, max_age_days=7)

    tmp = self.data_file.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2))
    tmp.replace(self.data_file)
```

### 7. Load must return data + errors, never silently degrade

```python
# BAD: Returns fallback data with no indication of failure
def _load_from_file(self, path: Path) -> list[CrewMember]:
    try:
        ...
    except Exception:
        return list(DEFAULT_CREW)  # Caller has no idea this is fallback data

# GOOD: Return a result object that carries error context
@dataclass
class LoadResult(Generic[T]):
    data: T
    errors: list[str]
    used_fallback: bool = False

def _load_from_file(self, path: Path) -> LoadResult[list[CrewMember]]:
    try:
        members, errors = self._parse_entries(raw)
        return LoadResult(data=members, errors=errors)
    except (json.JSONDecodeError, OSError) as e:
        logger.error("Cannot read %s: %s — using defaults", path, e)
        return LoadResult(
            data=list(DEFAULT_CREW),
            errors=[str(e)],
            used_fallback=True,
        )
```

---

## Related Skills

- `defensive-model-evolution/` -- Backward-compatible model changes and JSON format handling
- `async-reliability-patterns/` -- Concurrency locks on file stores, delivery tracking
- `trust-boundary-enforcement/` -- Size validation for external inputs

````
