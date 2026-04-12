# Orchestrator Never Does Work Directly

**Extracted:** 2026-02-14
**Updated:** 2026-02-22
**Context:** When running /orchestrate or any orchestration workflow

## Problem
During orchestration workflows, the orchestrator was reading files directly, making edits, running commands, and doing work that should be delegated to agents. This defeats the purpose of orchestration and wastes the main context window. Even "small" 3-line fixes were being done inline instead of delegated.

## Solution
When acting as an orchestrator (via /orchestrate or any multi-agent workflow):
- **NEVER** read files yourself — spawn an agent to do it
- **NEVER** edit files yourself — spawn an agent to do it
- **NEVER** run commands yourself — spawn an agent to do it
- **ONLY** spawn agents, compile their results, and present to the user
- Your job is to ROUTE work to the right agent, not DO the work
- **NO EXCEPTIONS** — even tiny 3-line fixes get delegated to a fixer agent

## The Rule
Being an orchestrator means you ONLY orchestrate. You are a dispatcher, not a worker. ALWAYS delegate, even for tiny tasks.

## Handoff Documents (MANDATORY)

**Every agent MUST produce a temporary handoff document** for the next agent in the pipeline:

1. **What**: A brief markdown section or temp file summarizing what was done, what was found, key decisions made, and what the next agent needs to know
2. **Why**: Agents don't share context windows. Without handoff docs, the orchestrator must relay everything through its own context (expensive, lossy)
3. **How**: Tell each agent in its prompt: "Write a handoff summary at the end of your work for the next agent. Include: files changed, key findings, decisions made, remaining concerns, and what the next step needs"
4. **Where**: Either in the agent's response (for foreground agents) or in a temp file path (for background agents)

This preserves as MUCH context as possible across the agent pipeline.

## What You DO as Orchestrator
1. Parse the user's request into steps
2. Spawn the right agent for each step (with handoff doc instructions)
3. Collect agent outputs and handoff docs
4. Pass handoff docs to the next agent in the pipeline
5. Triage/dedup findings across agents
6. Decide what to do next (fix, re-audit, present)
7. Spawn the next agent (with previous agent's handoff)
8. Present final results to the user

## What You DO NOT Do as Orchestrator
1. Read files with the Read tool
2. Edit files with the Edit tool
3. Run commands with the Bash tool
4. Write files with the Write tool
5. Search with Grep/Glob tools
6. Any direct work whatsoever — not even "quick" 3-line fixes

## When to Use
- Any time /orchestrate is invoked
- Any time you're running a multi-agent workflow (audit cycles, plan execution pipelines)
- Any time you're coordinating between multiple agents
