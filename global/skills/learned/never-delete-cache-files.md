# Never Delete Cache Files on Read Errors

**Extracted:** 2026-04-08
**Context:** Any disk cache layer that stores expensive-to-recompute data (options chains, API responses, ML training data)

## Problem
Cache read error handlers that delete "corrupt" files cause catastrophic cache loss. A single transient error (missing import, permission issue, NameError) triggers deletion of every file the code touches. In this session, a missing `import time as _time` caused the TTL check to throw `NameError`, which was caught by `except Exception`, which called `path.unlink()` — deleting hundreds of cached chain files.

## Solution
**Never `unlink()` in a cache read error handler.** Instead:
```python
# BAD — deletes cache on any error including transient ones
except Exception as e:
    LOGGER.warning("Corrupt file %s, deleting: %s", path, e)
    path.unlink(missing_ok=True)
    disk_path = None

# GOOD — skips without deleting, preserves cache for retry
except Exception as e:
    LOGGER.warning("Error reading %s: %s (skipping, not deleting)", path, e)
    disk_path = None  # Fall through to API fetch
```

For TTL expiry, same principle:
```python
# BAD — deletes stale file
if age > ttl:
    path.unlink()
    disk_path = None

# GOOD — skips stale file, keeps as fallback
if age > ttl:
    disk_path = None  # Refetch, but old file remains as backup
```

## When to Use
- Writing cache read/write code for any expensive data source
- Reviewing error handlers in cache layers
- Any `except` block near a `path.unlink()` or `os.remove()`
- `data_feeds/dual_cache.py` exists for proper cache hardening with CRC32 + failover
