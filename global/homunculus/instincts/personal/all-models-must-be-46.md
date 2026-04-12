---
id: all-models-must-be-46
trigger: "when writing or reviewing agent definitions, subagent calls, or model configuration"
confidence: 0.95
domain: "workflow"
source: "session-observation"
created: "2026-03-01"
---

# All Claude Model Calls Must Use *-4-6 Versions

## Action
Any time a model string is written, configured, or passed to an agent/subagent, it must be a 4.6 version:
- ✅ **Orchestrator**: ALWAYS `claude-opus-4-6` — NO EXCEPTIONS
- ✅ Sub-agents / workers: `claude-sonnet-4-6` (alias: `sonnet`)
- ❌ `claude-sonnet-4-5`, `claude-3-5-sonnet`, or any older version
- Audit model strings in: agent .md files, config.json, /orchestrate invocations, any hardcoded model params in Python/TS code

## Evidence
- Clay spec 2026-03-01: "AI model calls are using 4.6 versions of claude"
- Clay spec 2026-03-01 (explicit): "orchestrator should always use opus 4.6 or latest opus, no exceptions"
- Orchestrator = claude-opus-4-6; workers/sub-agents = claude-sonnet-4-6
- This applies to all /orchestrate chains, GSD agents, and any direct claude API calls in the codebase
