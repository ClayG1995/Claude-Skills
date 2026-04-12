---
id: doc-update-from-planning
trigger: "when updating documentation after phase completion"
confidence: 0.8
domain: "documentation"
source: "session-observation"
created: "2026-02-10"
---

# Use GSD Planning Docs as Source Material for Doc Updates

## Action
When updating the 6 allowed docs (README, CHANGELOG, CLAUDE, AGENTS, ARCHITECTURE, DEPLOYMENT), read `.planning/STATE.md`, `.planning/ROADMAP.md`, and phase VERIFICATION/SUMMARY files as the source of truth. Planning docs are read-only source material — never modify them during doc updates.

## Evidence
- Successfully updated all 6 docs from planning state after Phase 5 completion
- STATE.md contains the most complete artifact list, decisions, and metrics
- ROADMAP.md has requirement coverage and phase completion status
- Pattern: planning docs accumulate detail that the 6 user-facing docs summarize
