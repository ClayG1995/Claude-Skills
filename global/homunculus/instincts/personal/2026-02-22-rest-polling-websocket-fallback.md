---
trigger: "when frontend must display live state that WebSocket won't populate (bot-down scenario)"
confidence: 0.8
domain: "tooling"
created: "2026-02-22T22:37:00Z"
source: "observation"
---

# Implement REST Polling as WebSocket Fallback for Bot-Down State

## Action
Create coexisting polling and WebSocket strategies:

1. **usePolling(callback, intervalMs)** - Generic interval hook
   - Calls callback immediately on mount (no delay)
   - Re-calls after each interval
   - Clears on unmount

2. **useRestPolling()** - Specific polling for bot state
   - bot-status: 10s interval (frequent updates during intrabar stops)
   - indicator-snapshot: 30s interval (less volatile)
   - bs-viability/history: 30s interval on BSPage

3. **Coexistence strategy**
   - WebSocket events take priority when bot is running
   - REST fallback keeps UI populated when bot stops
   - Both can operate simultaneously without conflict

Test pattern: mock timers with vitest fake timers, advance time, verify callback counts.

## Evidence
- `frontend/src/hooks/usePolling.ts` (generic interval hook)
- `frontend/src/hooks/useRestPolling.ts` (endpoint-specific polling)
- `frontend/src/components/layout/AppShell.tsx` (both hooks called at root)
- Commit 93e2619: "add REST polling to frontend for bot-down state"
- Test suite covers immediate call, interval re-invocation, cleanup on unmount
- Differentially timed endpoints: 10s vs 30s reflects data volatility
