---
id: powershell-no-multiline-python
trigger: "when running Python one-liners on Windows"
confidence: 0.9
domain: "workflow"
source: "session-observation"
created: "2026-02-10"
---

# PowerShell Cannot Handle Multi-Line Python -c Commands

## Action
On Windows (PowerShell), never use `python -c "..."` with multi-line Python code. It will fail with syntax errors. Instead, write the code to a temporary .py file and execute that.

## Evidence
- Repeatedly failed during Phase 3-5 development when trying inline Python
- Workaround: write temp script, execute, delete
- This only affects Windows; Linux/Mac handle multi-line `-c` fine
