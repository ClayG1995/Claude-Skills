---
trigger: "when persisting state or data files in trading bot (JSON, config, snapshots)"
confidence: 0.88
domain: "code-style"
created: "2026-02-23T00:00:00.000Z"
source: "observation"
---

# Atomic File Persistence Pattern

## Action
When writing critical state files, ALWAYS use atomic write pattern:
1. Write to temporary file (e.g., `tmp.json`)
2. Call `fsync()` to ensure disk write
3. Call `os.replace(tmp, target)` for atomic rename

Never write directly to target file. Prevents corruption on crash/shutdown.

## Evidence
- Pattern used in session for: JWT revocation list, pipeline snapshots, settings cache
- Appeared 4+ times in fixes (C6, C8, C10)
- Example: `tempfile -> fsync -> os.replace` in auth token revocation
- Example: Settings cache validation with temp + replace
- Pattern prevents race conditions and file corruption
