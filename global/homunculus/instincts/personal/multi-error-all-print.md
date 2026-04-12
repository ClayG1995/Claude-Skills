---
id: multi-error-all-print
trigger: "when writing error handling, try/except blocks, or validation logic"
confidence: 0.9
domain: "debugging"
source: "session-observation"
created: "2026-03-01"
---

# Multiple Errors → All Must Print, Not Just First

## Action
Error handling must never short-circuit after the first error. Collect and surface ALL errors:
- Python: Use a `errors = []` accumulation pattern, not bare `raise` on first hit
- FastAPI responses: Return structured error list `{"errors": [...]}` not just first message
- Frontend: Render all error states in UI, not just first encountered
- Logging: Each distinct error must produce its own log line with context (what failed, where, why, what the system was doing)

## Evidence
- Clay spec 2026-03-01: "if multiple errors occur, then multiple things are printed, not just 1st error encountered"
- This is especially critical for the options engine and backtest pipeline where multiple independent components can fail simultaneously
- Verbose error display with structured context enables faster diagnosis of compound failures
