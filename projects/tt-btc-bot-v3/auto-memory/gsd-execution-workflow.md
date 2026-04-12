# GSD Phase Execution Workflow

## Per Plan (Step) Execution
1. **Explorer** — Explore codebase context relevant to the plan
2. **Architect** — Review plan against codebase, identify integration points
3. **gsd-executor & tdd-guide** (parallel) — Execute plan + enforce TDD

## Post-Phase Audit (after ALL plans complete)
4. **code-reviewer + quant + security-reviewer** (parallel) — Full audit of all new code

## Fix Loop (repeat until clean)
5. **gsd-executor & tdd-guide** — Fix findings from audit
6. **code-reviewer + quant + security-reviewer** — Re-audit
7. Repeat 5-6 until 0 CRITICAL, 0 HIGH findings

## Key Rules
- Explorer and Architect run BEFORE execution (per plan)
- gsd-executor and tdd-guide run in PARALLEL (per plan)
- Audit agents run in PARALLEL (post-phase)
- Fix loop continues until all agents approve
