---
trigger: "when implementing settings cache with schema evolution"
confidence: 0.8
domain: "code-style"
created: "2026-02-23T00:00:00.000Z"
source: "observation"
---

# Lazy Comparison Against Defaults Pattern

## Action
For settings cache with schema evolution:
- Store full settings object in cache (not deltas)
- At call-time, lazy compare against defaults using deep-merge
- Do NOT track "what changed"—let comparison be stateless
- Allows schema to evolve without migration burden

Pattern: `get_*_from_settings()` functions that call defaults, merge loaded cache, then return.

## Evidence
- Observed in settings-cache-propagation.md skill extraction
- Session fixed C5 (settings cache) using this pattern
- Alternative (tracking deltas) failed: requires pre-migration of old caches
- Lazy approach: simpler, schema-forward-compatible, caller-transparent
- Reduces bugs around cache invalidation
