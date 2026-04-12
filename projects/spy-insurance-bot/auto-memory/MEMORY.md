# Memory Index

## User
- [user_trading_context.md](user_trading_context.md) — Retail SPY protective put trader on TastyTrade, correctness-first values

## Feedback
- [feedback_agent_team_dm_protocol.md](feedback_agent_team_dm_protocol.md) — Agent teams must use TeamCreate + SendMessage, notify team-lead of all peer DMs
- [feedback_claude_skills_branch.md](feedback_claude_skills_branch.md) — claude-skills branch is orphan with ONLY ~/.claude/skills/, not a repo mirror
- [feedback_frontend_first_contracts.md](feedback_frontend_first_contracts.md) — **MANDATORY**: any GUI/API work requires failing frontend test FIRST, backend greens it; build breaks on contract drift
- [feedback_universal_tdd.md](feedback_universal_tdd.md) — **MANDATORY UNIVERSAL**: every source code change (feature, bugfix, refactor) requires failing test FIRST; no exceptions except config/docs/deps
- [feedback_always_push_planning_docs.md](feedback_always_push_planning_docs.md) — Always commit+push .paul/, .planning/, CLAUDE.md with code changes
- [feedback_paul_apply_explorer_first.md](feedback_paul_apply_explorer_first.md) — On /paul:apply with multi-task/multi-file plans, dispatch Explore agent for consolidated context report before direct file reads

## Project
- PAUL is sole workflow framework (GSD retired 2026-04-12). Historical: `project_gsd_initialized.md` — 66 requirements, 5 phases, correctness-first (archived).
- [project_single_command_startup.md](project_single_command_startup.md) — Must start via 1 command, will integrate into tt-btc-bot on DigitalOcean VPS
- [project_phase32_status.md](project_phase32_status.md) — Phase 32 executed with 30+ hotfixes, DualCache integration still pending
- [project_ctm_spec_v5.md](project_ctm_spec_v5.md) — CTM basket spec was v5 for Phase 3 (now superseded by v7)
- [project_ctm_spec_v7.md](project_ctm_spec_v7.md) — CTM spec upgraded to v7: DSP filters, state machines, AND/OR trees, 19 tickers
- [project_v8_synthetic_data_issue.md](project_v8_synthetic_data_issue.md) — v8 research used synthetic H/L from Close, must re-research with real OHLCV
- [project_v3_milestone_complete.md](project_v3_milestone_complete.md) — v3.0 complete: billing, GUI, security, allocation, v9 signals all shipped
- [project_contract_tdd_decision.md](project_contract_tdd_decision.md) — CDC adopted via OpenAPI codegen + integration tests; Phase 12.5 is foundation; mechanical enforcement via SPECIAL-FLOWS + CI
