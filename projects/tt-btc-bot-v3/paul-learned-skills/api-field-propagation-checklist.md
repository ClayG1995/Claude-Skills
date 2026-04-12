# API Field Propagation Checklist

**Extracted:** 2026-04-11
**Context:** FastAPI + WebSocket hybrid API with REST polling fallback

## Problem
Adding a new field to a response object that's served via multiple code paths (REST endpoint, WebSocket snapshot, WebSocket broadcast) results in the field appearing in some paths but missing in others. The frontend receives inconsistent data, causing UI bugs that are hard to diagnose.

## Solution
When adding a new field to any API response that's served via multiple paths, update ALL paths atomically:

1. **Pydantic response model** — Add the field with a default
2. **REST endpoint** — Pass the field from the data source
3. **WebSocket snapshot** (on-connect) — Include in the snapshot dict
4. **WebSocket broadcast** (live updates) — Include in the broadcast payload
5. **Frontend type** — Add to the TypeScript interface
6. **Frontend schema** — Add to the Zod validation schema (if used)

## Example
```
# Grep for all places that construct the response:
grep -rn "bot_state.*{" src/api/
# Update every match, not just the one you found first.
```

## When to Use
- Adding any new field to a response that's served via both REST and WebSocket
- Debugging "field sometimes present, sometimes missing" bugs
- Any API with polling fallback alongside push-based updates
