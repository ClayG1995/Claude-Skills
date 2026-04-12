# Claude Code PTY Session Management

**Extracted:** 2026-03-01
**Context:** Running Claude Code (or any TUI coding agent) from OpenClaw/a controlling agent

## Problem
Claude Code requires a PTY (pseudo-terminal) to render its TUI correctly. Without PTY, output is garbled or the process hangs. Sending multi-line messages via stdin can cause truncation or premature submission.

## Solution

### Starting a session
```
exec pty=true workdir="C:\Projects\<project>" background=true yieldMs=8000 command="claude"
# Returns sessionId e.g. "clear-crustacean"
```

### Sending a message
```
process write sessionId="clear-crustacean" data="your message\n"
# OR for multi-line:
process paste sessionId="clear-crustacean" bracketed=true text="multi\nline\nmessage"
process send-keys sessionId="clear-crustacean" keys=["Enter"]
```

### Approving edits / prompts
- Option `1` = Yes (this one)
- Option `2` = Yes, allow ALL edits this session (do this to remove per-file interrupts)
- Option `3` = No
```
process send-keys keys=["2"]  # allow all edits
```

### Handling bash permission prompts
- Option `2` = Yes, and don't ask again for this command

### Checking status
```
process log sessionId="clear-crustacean" limit=50
process poll sessionId="clear-crustacean" timeout=30000
```

### Context kill (SIGKILL)
Sessions die when context limit is hit. Keep briefs concise — point to spec files rather than pasting content. A 400-line spec adds ~2k tokens to context unnecessarily.

## When to Use
Every time Claude Code is used from OpenClaw. Always `pty=true`. Always `background=true` for tasks > 30 seconds.
