# Agent Role Separation in GSD Execution

**Extracted:** 2026-02-15
**Context:** GSD plan execution workflow — Explorer, Architect, TDD, Audit agents

## Problem
When orchestrating multi-agent workflows, agents bleed into each other's roles. The Explorer produces architectural analysis (structured reports, design recommendations, gotcha summaries) leaving the Architect with nothing to do but rubber-stamp. This wastes the Architect's capabilities and produces shallow architectural review.

## Solution
Each agent does ONLY its job. The handoff is raw data, not pre-digested conclusions.

### Explorer (Explore agent)
- **Job**: Find and READ files. Report what exists.
- **Output**: File paths, function signatures, class definitions, import chains — RAW facts
- **Does NOT**: Analyze, recommend, summarize gotchas, produce structured reports with verdicts
- **Prompt pattern**: "Read these files and report what you find. List function signatures, field names, return types. Do not analyze or recommend."

### Architect (architect agent)
- **Job**: Analyze the raw data from Explorer + the plan. Make architectural decisions.
- **Output**: Design concerns, edge cases, type system soundness, downstream impact analysis, verdict
- **Receives**: Explorer's raw findings + plan file paths
- **Prompt pattern**: "Here are the raw codebase facts from the explorer. Read the plan at [path]. Analyze the architecture, identify concerns, and provide your verdict."

### TDD (tdd-guide agent)
- **Job**: Write tests first, implement to pass, commit
- **Receives**: Plan file path + architect's concerns to incorporate
- **Does NOT**: Re-explore the codebase or re-analyze architecture

### Audit Team (5 parallel agents)
- **Job**: Review implemented code from their specialist perspective
- **Receives**: List of files changed + plan context
- **Does NOT**: Re-implement or re-architect

## Key Principle
**Downstream agents do the thinking. Upstream agents provide the data.**

Explorer → raw facts → Architect → design decisions → TDD → code → Audit → findings → Fix

## When to Use
- Any time you're spawning a chain of agents in GSD execution
- Any time an Explorer prompt starts including words like "analyze", "recommend", "summarize gotchas"
- Any time an Architect prompt says "review the explorer's analysis" instead of "analyze these files"
