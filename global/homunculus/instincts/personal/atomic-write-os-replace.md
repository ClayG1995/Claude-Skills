---
id: atomic-write-os-replace
trigger: "when writing files that must survive crashes"
confidence: 0.9
domain: "reliability"
source: "session-observation"
created: "2026-02-10"
---

# Use os.replace() for Atomic Writes

## Action
When writing files that must survive crashes (state files, persistence, cache), use the pattern: write to temporary file, then `os.replace(tmp, final)`. Never use `unlink() + shutil.move()` (race condition on Windows). `os.replace()` is atomic on both POSIX and Windows.

## Evidence
- Phase 5 security review caught non-atomic write in state_persistence.py
- Original: `path.unlink()` then `shutil.move()` — crash between them loses state
- Fixed: `os.replace(str(tmp_path), str(path))` — single atomic operation
- Same pattern already used in `src/data/cache.py` (Parquet atomic writes from Phase 2)
