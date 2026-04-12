# Global Claude Code Instructions

## Skills

Skills are stored in `~/.claude/skills/`. Each contains a `SKILL.md` with invariants, code examples, and anti-patterns. **Read the full SKILL.md before starting work** when a task falls within a skill's domain.

### Skill Reference

| Skill | Path | When to Read |
|-------|------|-------------|
| `slack-modal-safety` | `~/.claude/skills/slack-modal-safety/SKILL.md` | Building/modifying Slack Block Kit modals, wizards, `private_metadata`, `view_submission` handlers |
| `async-reliability-patterns` | `~/.claude/skills/async-reliability-patterns/SKILL.md` | `asyncio.create_task`, fire-and-forget work, retry logic, `asyncio.Lock`, service availability checks |
| `error-surface-contract` | `~/.claude/skills/error-surface-contract/SKILL.md` | Writing error handlers, `try/except` in handlers, `response_action="errors"`, destructive commands |
| `google-sheets-safety` | `~/.claude/skills/google-sheets-safety/SKILL.md` | Any Google Sheets API read/write, tab names, A1 notation, `findReplace`, `batchUpdate`, formula injection |
| `template-population-pipeline` | `~/.claude/skills/template-population-pipeline/SKILL.md` | Template duplication, placeholder replacement, metadata propagation, `[TOKEN]` patterns |
| `defensive-model-evolution` | `~/.claude/skills/defensive-model-evolution/SKILL.md` | Adding fields to Pydantic models, extending enums, changing JSON schemas, model migration |
| `convention-enforcement-tests` | `~/.claude/skills/convention-enforcement-tests/SKILL.md` | Writing convention-enforcement tests, AST inspection, import health, tech-debt detection |
| `search-and-matching-safety` | `~/.claude/skills/search-and-matching-safety/SKILL.md` | Substring search, find-and-replace, user query matching, text extraction by keyword |
| `resilient-data-loading` | `~/.claude/skills/resilient-data-loading/SKILL.md` | Loading JSON/file stores, in-memory caches, `_load()` methods, file downloads, `asyncio.Queue`, bounded collections |
| `trust-boundary-enforcement` | `~/.claude/skills/trust-boundary-enforcement/SKILL.md` | Webhook handlers, auth config, API key validation, `.env` precedence, file uploads, AI input validation |
| `graceful-partial-failure` | `~/.claude/skills/graceful-partial-failure/SKILL.md` | Multi-step pipelines, scaffolding, population, partial success reporting, idempotent retries, dedup tracking |
| `sdk-contract-verification` | `~/.claude/skills/sdk-contract-verification/SKILL.md` | SDK upgrades, API response object access, mock creation for SDK types, "works in tests fails in prod" |
| `numeric-domain-validation` | `~/.claude/skills/numeric-domain-validation/SKILL.md` | Financial computations, price parameters across instruments, percentage/fraction conversion, calibration constants |
| `long-running-operation-safety` | `~/.claude/skills/long-running-operation-safety/SKILL.md` | Batch API fetching, ML training, background tasks, progress indicators, cancel/abort functionality |
| `cross-layer-integration` | `~/.claude/skills/cross-layer-integration/SKILL.md` | Features spanning backend+frontend, new API fields, state initialization, error display patterns |
| `data-pipeline-path-integrity` | `~/.claude/skills/data-pipeline-path-integrity/SKILL.md` | Multi-step ETL/ML pipelines, file handoff between steps, cache invalidation, pipeline path constants |
| `feature-toggle-wiring` | `~/.claude/skills/feature-toggle-wiring/SKILL.md` | New feature toggles, CLI flags, config options, feature completeness verification |

### Auto-Read Rules

Always read the relevant skill **before writing any code** when:
1. The task involves Slack modals or Block Kit → read `slack-modal-safety`
2. The task involves Google Sheets API → read `google-sheets-safety`
3. The task involves template population or placeholder tokens → read `template-population-pipeline`
4. The task involves async background tasks or retry → read `async-reliability-patterns`
5. The task involves error handling in handlers → read `error-surface-contract`
6. The task adds/changes Pydantic models or enums → read `defensive-model-evolution`
7. The task involves search, matching, or find-replace → read `search-and-matching-safety`
8. The task adds convention enforcement tests → read `convention-enforcement-tests`
9. The task involves loading/parsing persisted data or file downloads → read `resilient-data-loading`
10. The task involves auth, webhooks, env config, or external input validation → read `trust-boundary-enforcement`
11. The task involves multi-step operations or pipelines that can partially fail → read `graceful-partial-failure`
12. The task involves SDK/API client upgrades, response object access, or mock creation → read `sdk-contract-verification`
13. The task involves financial computations, price params, or calibration constants → read `numeric-domain-validation`
14. The task involves batch fetching, ML training, or background tasks >1 minute → read `long-running-operation-safety`
15. The task spans backend + frontend, or adds new API fields → read `cross-layer-integration`
16. The task involves multi-step data pipelines or file handoff between steps → read `data-pipeline-path-integrity`
17. The task adds feature toggles, CLI flags, or config options → read `feature-toggle-wiring`

If a task spans multiple domains, read all applicable skills before starting.

## Coding Standards

- Immutability: create new objects, never mutate existing ones
- Small files: 200-400 lines typical, 800 max
- Small functions: <50 lines, no deep nesting (>4 levels)
- Always catch and handle errors with descriptive messages
- Validate at system boundaries (user input, external APIs)
- No hardcoded values — use constants or config
- No leftover debug output (print/console.log)

## Git Workflow

Commit format: `<type>: <description>` — types: feat, fix, refactor, docs, test, chore, perf, ci
