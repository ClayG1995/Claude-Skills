# Programmatic Tool Calling

Reference: https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling

## What It Is
Claude can write code that calls tools programmatically within a code execution container, instead of requiring model round-trips per tool invocation. Reduces latency and token consumption for multi-tool workflows.

## Model Compatibility
- Claude Opus 4.6 (`claude-opus-4-6`)
- Claude Sonnet 4.6 (`claude-sonnet-4-6`)
- Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929`)
- Claude Opus 4.5 (`claude-opus-4-5-20251101`)
- Tool version: `code_execution_20260120`

## Key Concepts

### `allowed_callers` Field
Controls who can invoke a tool:
- `["direct"]` — Only Claude directly (default)
- `["code_execution_20260120"]` — Only from code execution
- `["direct", "code_execution_20260120"]` — Both (pick one per tool for clarity)

### `caller` Field in Responses
Every tool_use block includes `caller` indicating how it was invoked:
- Direct: `{"type": "direct"}`
- Programmatic: `{"type": "code_execution_20260120", "tool_id": "srvtoolu_abc123"}`

### Container Lifecycle
- New container per session unless reused via `container` ID
- Expires ~4.5 min of inactivity
- Tool results from programmatic calls NOT added to Claude's context (only final code output)

## Setup Pattern

```python
tools=[
    {"type": "code_execution_20260120", "name": "code_execution"},
    {
        "name": "my_tool",
        "description": "...",
        "input_schema": {...},
        "allowed_callers": ["code_execution_20260120"],
    },
]
```

## When to Use
- Processing large datasets needing only aggregates
- Multi-step workflows with 3+ dependent tool calls
- Operations requiring filtering/sorting/transformation of tool results
- Parallel operations across many items (e.g., checking 50 endpoints)
- Tasks where intermediate data shouldn't consume context

## When NOT to Use
- Single tool calls with simple responses
- Tools needing immediate user feedback
- Very fast operations where code execution overhead outweighs benefit

## Constraints
- `strict: true` (structured outputs) not supported with programmatic calling
- Cannot force via `tool_choice`
- `disable_parallel_tool_use: true` not supported
- MCP connector tools cannot be called programmatically (yet)
- Tool result responses must contain ONLY `tool_result` blocks (no text)

## Token Efficiency
- Tool results from programmatic calls don't count toward input/output tokens
- Only final code execution result + Claude's response count
- 10 tools programmatically ~ 1/10th the tokens of 10 direct calls
