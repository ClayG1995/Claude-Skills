---
trigger: "when fixing data integrity issues in trading bot (timestamp, NaN, float/Decimal conversion)"
confidence: 0.85
domain: "code-style"
created: "2026-02-23T00:00:00.000Z"
source: "observation"
---

# Dual-Layer Fixes for Data Integrity

## Action
For data integrity issues, implement fixes at BOTH layers: backend (data source/API) and frontend (UI display).

Examples from session:
- **Timestamp dedup**: backend deduplication + frontend duplicate-key filtering
- **NaN stripping**: backend None/NaN filtering before JSON serialization + frontend Zod schema validation
- **Float/Decimal**: backend Decimal→float boundary conversion + frontend number formatting safety

## Evidence
- Session fixed C1 (timestamp dedup), C2 (NaN stripping) with backend+frontend work
- Pattern repeated for multiple data integrity issues
- Backend fix prevents bad data flow; frontend safety catch prevents edge cases
- Result: no data leaks to UI, clean data pipeline, robust UI display
- Prevents cascading failures downstream
