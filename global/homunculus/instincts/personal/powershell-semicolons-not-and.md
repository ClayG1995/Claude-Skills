---
id: powershell-semicolons-not-and
trigger: "when writing multi-command shell scripts for Windows/PowerShell"
confidence: 0.95
domain: "tooling"
source: "session-observation"
created: "2026-03-01"
---

# PowerShell: Semicolons Not && for Command Chaining

## Action
In PowerShell, `&&` is NOT a valid command separator (unlike bash). Use `;` for sequential commands or `; if ($LASTEXITCODE -eq 0)` for conditional chaining.

```powershell
# WRONG (bash syntax)
cd "C:\Projects\foo" && git add . && git commit -m "msg"

# CORRECT (PowerShell)
Set-Location "C:\Projects\foo"; git add .; git commit -m "msg"

# CORRECT with error checking
Set-Location "C:\Projects\foo"
if ($LASTEXITCODE -eq 0) { git add .; git commit -m "msg" }
```

## Evidence
- Session 2026-03-01: Used `&&` in exec command → `ParserError: InvalidEndOfLine` with "The token '&&' is not a valid statement separator"
- Clay's machine: Windows 11, PowerShell (not bash)
