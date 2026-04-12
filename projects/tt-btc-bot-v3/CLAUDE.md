# CLAUDE.md

TT-BTC-BOT V3: minimal BTC trading system, < 15,000 LOC. Trades BTCUSD spot (TastyTrade SDK) and IBIT ETF options on 8H candles. DXLink streaming, custom indicator pipeline, FastAPI + React dashboard.

## Commands

```bash
python -m venv venv && venv\Scripts\activate && pip install -r requirements.txt  # Setup (core)
pip install -r requirements-dev.txt && pre-commit install                        # Setup (dev tools + hooks)
pytest                                                # All tests
pytest tests/path/test_file.py -k "test_name"         # Single test
pytest --cov=src --cov-report=term-missing             # Coverage
python scripts/run_custom_backtest.py                                # Run custom backtester
python scripts/run_custom_backtest.py --capital 50000 --slippage 0.01  # Custom capital/slippage
python scripts/run_custom_backtest.py --parity                       # Run with parity check
python scripts/verify_trade_parity.py                                # Trade parity vs Pine Script CSV (577 trades)
python scripts/verify_trade_parity.py --pine-csv path/to/trades.csv  # Custom Pine CSV path
python scripts/start_all.py                            # Start all services (bot + API + frontend)
python scripts/run_bot.py                              # Start live trading bot (DXLink streaming)
python scripts/start_api.py                            # Start FastAPI server (http://localhost:8000)
python -m mypy src/                                    # Type checking

# Frontend (React dashboard)
cd frontend && npm install                             # Install frontend dependencies
cd frontend && npm run dev                             # Dev server (http://localhost:5173)
cd frontend && npm run build                           # Production build (output: frontend/dist/)
cd frontend && npx vitest run                          # Run frontend tests (53 test files)
cd frontend && npx vitest run --coverage               # Frontend coverage report
cd frontend && npx playwright test                     # Run E2E tests (10 tests, 4 specs)
cd frontend && npx playwright test --headed            # E2E tests with visible browser
cd frontend && npx playwright show-report              # View last E2E test report

# Pre-commit hooks (code quality on every commit)
pre-commit run --all-files                             # Run all hooks on entire codebase
git commit --no-verify -m "msg"                        # Bypass hooks (emergency only, CI is gate)

# Deployment (production VPS)
sudo bash scripts/setup_vps.sh                         # Initial VPS provisioning
sudo bash scripts/deploy.sh                            # Deploy/update with health checks
sudo systemctl status tt-btc-bot                       # Check bot service status
sudo systemctl status tt-api                           # Check API service status
sudo journalctl -u tt-btc-bot -f                       # Follow bot logs
sudo journalctl -u tt-api -f                           # Follow API logs
```

## Architecture

```
src/
  core/        # Config, constants (WARMUP_BARS=342), bot orchestration, health checker
  data/        # TastyTrade/Polygon pipeline, Parquet cache, 342-bar gate, CSV loader
  strategy/    # Signal generation
    indicators/  # TT CCI, TT BTC, dev lines, ML predictor, ATR, JV, StochRSI, consensus
  execution/   # TastyTrade SDK order execution
  options/     # Black-Scholes Greeks, IBIT viability scoring, model registry, retrain, drift tracker
  experiment/  # Walk-forward, Monte Carlo, regime detection, KNN modulation
  backtest/    # Custom backtester: config, portfolio, stop checker, bar replay, parity adapter
  pipeline/    # Indicator pipeline: orchestrator, precomputed O(1) lookups, types, state
  alerts/      # Slack notifications, heartbeat, watchdog, daily P&L
  gui/         # Dashboard data providers: snapshots, presets, parity, sweep storage
  api/         # FastAPI REST + WebSocket backend
    routes/    # 10 route modules
    ws/        # WebSocket manager + feed endpoint
frontend/      # React 19 + TypeScript dashboard (Vite, Tailwind CSS v4)
  src/
    api/         # HTTP client + endpoint wrappers + Zod-validated types
    components/  # chart/ (LWC v5 multi-pane), info/ (7 InfoTables), layout/, panels/
    hooks/       # useWebSocket, useChartData, useChartInstance, useCountdown, useSweepData, etc.
    pages/       # 8 routes: Chart, Sweep, Optimize, TradeLog, Equity, Parity, BS, Settings
    schemas/     # Zod schemas for WebSocket, sweep, presets, optimize, retrain
    store/       # Zustand store (WsState + ChartState slices)
```

**Data Flow**: Market Data -> DXLink -> `src/core/bot.py` -> `src/pipeline/` -> `src/execution/` -> `src/alerts/`

**Live Bot Flow**: DXLink 8H candle -> `_process_closed_bar()` (8-step loop) -> `dispatch_signals()` -> BTCSpotExecutor -> TastyTrade SDK -> fill confirmation -> state update

**Intrabar Flow**: DXLink Quote -> `_check_intrabar_stops()` (Decimal-to-float at boundary) -> BTCSpotExecutor.execute_exit() -> fill confirmation -> state clear (NEVER blocked by circuit breaker)

**Custom Backtest Flow**: `CustomBacktestConfig` -> `run_custom_backtest()` (bar replay) -> `PrecomputedPipeline` (O(1) lookups) -> `PortfolioState` + `StopStateMachine` -> `parity_adapter.extract_custom_signals()` -> `compare_signals()`

### Key Patterns
- **Indicators**: frozen Config -> frozen State/Result -> `compute_*()` accepting `pd.Series`, returning `List[State]`
- **Config**: constructor args -> env vars (`TT_` prefix, `__` nesting) -> `config/settings.yaml`. All frozen (Pydantic/dataclass). `BotSettings` mutable (pydantic-settings requires it).
- **Data pipeline**: frozen `OHLCVBar` dataclasses, PyArrow schema, atomic Parquet writes.
- **Custom backtester**: frozen `CustomBacktestConfig` (19 fields, 12 validators), event-driven bar replay with 8-step loop (Fill -> Active Stop -> ATR Stop -> Pipeline -> Update Stops -> Borrow -> Equity -> Queue). `PrecomputedPipeline` O(1) per-bar lookups. `stop_checker.py` pure functions.
- **Live bot loop**: 8-step bar loop mirroring backtester. DXLink streaming. Intrabar active stop via Quote events. `asyncio.Lock` for concurrency. Reconnect with exponential backoff (2s->5min cap). `_pending_settings` at Step 0. Model hot-swap callback. Graceful restart -> exit code 1 -> systemd.
- **JWT auth**: PyJWT with aud/iss claims, jti revocation, in-memory + atomic JSON persistence, `TT_AUTH_DISABLED=true` for dev.
- **Alerts**: Fire-and-forget Slack via `safe_notify()`. Heartbeat 8H, watchdog 2H (threshold 16H), daily P&L 21:00 UTC.
- **Logging**: Dual-format (text console + JSON file). Daily rotation, gzip, 90-day retention.
- **Live execution**: Position state ONLY updates on confirmed fill. Circuit breaker blocks entries ONLY -- never stop exits.
- **GTC stops**: Place-new-before-cancel-old. Day-order fallback. Re-placed at 8H bar boundaries.
- **Stop series**: `chart_builder` emits stop line series with `options.stopType` key and `fsmState` per data point. Frontend `applyStopData()` finds series by scanning `stopType` (not hardcoded index).
- **CCI pullback entry**: `TTCCIState.pullback_long/pullback_short` flags a cross-back toward zero after CCI extension. Entry path `cci_pullback` fires on the return cross. ConquerTrades methodology — extension first, then reversal toward zero.
- **TradingView signal source**: TT_SIGNAL_SOURCE toggle ("internal"|"tradingview"). In TV mode, Step 8 _queue_signals skips internal pipeline signals; only webhook-injected signals execute. Pipeline still runs for dashboard/stops. Webhook: body-level secret auth (TV cannot send JWT). 6 messages: ENTER LONG/SHORT CONFIRMED, CLOSE LONG/SHORT CONFIRMED, EXIT LONG/SHORT.

## Critical Rules

### 342-Bar Warmup (Non-Negotiable)
```python
from src.core.constants import WARMUP_BARS  # 342
```
TT BTC CCI uses 333-period + 9-bar buffer for signal stability.

### Pine Script Parity
- CCI source: CLOSE, NOT typical price `(H+L+C)/3`
- Mean deviation: population divisor (N), not sample (N-1)
- TT BTC "CCI14": actually 332 periods
- ATR: Wilder's RMA, not SMA
- Hull MA: `math.round()` for halfLen/sqrtLen
- Tolerance: 0.01 for CCI, 0.1 for deviation lines

### Stop Loss Architecture
- **Active Stop**: ANY price touching stop = instant exit (intrabar)
- **ATR Stop**: Bar must CLOSE on other side
- CSV columns: `atr_stop_loss_price_*`, `active_stop_from_price_*`, `active_stop_at_price_*`

### TastyTrade SDK (v11 -- OAuth)
Always use SDK, never raw REST. `Session(client_secret, refresh_token)`, NOT username/password.

### Live Bot Loop
`_process_closed_bar()` follows the same 8-step ordering as `custom_runner.py` bar replay. Do NOT reorder steps.

### Filter Votes
Use string votes: `"bull"`, `"bear"`, `"neutral"` from `src/core/constants.py`.

### ML Dev Lines Predictor
- 20 features must match exact order in `ML_FEATURE_NAMES` -- reordering breaks predictions
- KF_Acceleration at indices 2 AND 15 intentionally (matches training pipeline)
- Model files: `Reverse-engineering-files/archive/{long,short}_dev_chart_{gb,rf}_model.pkl` -- must be committed

### Dashboard Architecture
- **7-pane layout**: Main (HD Bands), Dev Lines, TT CCI, TT BTC, JV/BTC Strat, St1, St2 -- matches Pine Script pane order
- **Per-pane info tables**: 7 tables (8/11/11/5/14/4/4 rows) update via WebSocket `indicator_snapshot` events
- **Status bar**: 8H countdown using `BAR_HOURS=[0,8,16]`, bot state, position, last signal, restart button (position-aware confirmation)
- **Sweep**: Max 400 runs (20x20 grid), 6 metrics, BoundedSemaphore(3)
- **Optimizer**: Optuna TPE, 9 param sections (46 params), 10-500 trials, BoundedSemaphore(1)
- **Model management**: `model_registry.py` (timestamped dirs, manifest.json, 5-version retention), `retrain_orchestrator.py` (FETCH->LABEL->TRAIN->DEPLOY), `drift_tracker.py` (JSONL, rolling accuracy, alerts)
- **Bot restart**: Dashboard button -> `bot.stop()` -> exit code 1 -> systemd `Restart=on-failure`. Position-aware confirmation.

### FastAPI Backend
- **App factory**: `create_app()` in `src/api/app.py`, lifespan manages ThreadPoolExecutor + ConnectionManager + HealthChecker
- **Auth**: JWT Bearer on all tenant-scoped routes. `TT_AUTH_DISABLED=true` for dev. Health exempt.
- **Rate limiting**: slowapi (auth 5/min, settings-apply 2/min, parity-run 1/min, retrain/rollback/restart 1/min)
- **Tenant routing**: `/api/v1/{tenant}/...`, only "default" accepted
- **WebSocket**: `/ws/v1/{tenant}/feed` -- JWT query param auth, snapshot-on-connect, max 50 connections, 5s per-client timeout
- **TradingView webhook**: POST /api/v1/{tenant}/tradingview/webhook -- secret-based auth (not JWT), 6 TV message mappings to EntryExitSignal. Only active when TT_SIGNAL_SOURCE=tradingview.
- **Settings propagation**: `POST /settings/apply-to-bot` -> stop multipliers only (indicator overrides cannot be hot-swapped)
- **Error format**: `{error: {code: str, message: str}}` via `APIError`

### React Frontend
- **Stack**: Vite 7 + React 19 + TypeScript 5.9 + Tailwind CSS v4 + Zustand 5 + Zod 4
- **8 routes**: `/` (Chart), `/sweep`, `/optimize`, `/trade-log`, `/equity`, `/parity`, `/bs-scoring`, `/settings`
- **Chart**: LWC v5 multi-pane with `ShapeMarkerPrimitive` canvas plugin + `createSeriesMarkers` for divergence markers
- **State**: Zustand (WsState + ChartState). `useWebSocket` singleton with Zod validation + auto-reconnect.
- **Tests**: 53 Vitest files + 10 Playwright E2E tests (4 specs, fully mocked backend)

## Testing

- Real OHLCV data from fixtures, not synthetic. 80% coverage minimum.
- Parity tests: V3 vs V2 reference signals. Ground truth CSV: `Reverse-engineering-files/gt-csvs/GT_master_chart_data.csv` (created by Phase 38 Plan 02)
- CSV TrendCCI exported with CCI(70), not default 68
- CSV loader: `src/data/csv_loader.py` -> `load_ground_truth_csv()`

## Documentation Rules

6 docs max: README, CHANGELOG, CLAUDE, AGENTS, ARCHITECTURE, DEPLOYMENT. `.paul/` exempt. Legacy `.planning/` is historical archive (GSD retired); no new files there.

## Environment Variables

```
TT_TASTYTRADE__CLIENT_SECRET, TT_TASTYTRADE__REFRESH_TOKEN, TT_TASTYTRADE__ACCOUNT_ID
MASSIVE_API_KEY
TT_SLACK_WEBHOOK_URL (optional)
TT_API_PORT=8000 (optional, FastAPI server port, range 1024-65535)
TT_API_DEBUG=false (optional, enables /docs /redoc /openapi.json)
TT_JWT_SECRET (required for API auth, minimum 32 chars)
TT_ADMIN_USER (required for API auth)
TT_ADMIN_PASSWORD_HASH (required, bcrypt hash)
TT_CORS_ORIGINS (optional, comma-separated, default: localhost:3000,5173)
TT_AUTH_DISABLED=false (optional, dev only -- fails if TT_ENV=production)
TT_DRY_RUN=false (optional, signal-only mode)
STATE_ENCRYPTION_KEY_FILE=/etc/tt-bot/state.key (production: /etc/tt-bot/state.key, dev: local path)
TT_LOGGING__LOG_DIR=/var/log/tt-btc-bot (systemd service sets this)
TT_API_LOG_DIR=/var/log/tt-btc-api (optional, API JSON logs, default: logs/api)
TT_QUOTE_SAMPLE_INTERVAL_SECONDS=5 (optional, intrabar stop check interval when GTC active)
TT_SIGNAL_SOURCE=tradingview (optional, "internal" or "tradingview")
TT_WEBHOOK_SECRET (required when signal_source=tradingview, shared secret for TV webhook auth)
```

## Security & Reliability Guardrails

These rules are derived from the AEGIS audit (Phase 49) and encode invariants that must never be violated, even under time pressure.

### Authentication & Authorization

**RULE (F-SEC-001)**: Never add a webhook endpoint without timestamp + nonce replay protection. The `_check_replay()` function in `webhook.py` is mandatory for all external signal injection paths.

**RULE (F-SEC-005)**: Never provision a user from an external auth provider (Google OAuth etc.) without an explicit email allowlist (`TT_GOOGLE_ALLOWED_EMAILS`). If unset, all OAuth provisioning must be rejected. Default-deny.

**RULE (F-SEC-006)**: Every API endpoint returning trading state, signals, or configuration must require JWT auth (`Depends(require_auth)`). Only exceptions: `/health` and `/docs` (debug mode only). Document the exception reason in a comment.

**RULE (F-APP-007)**: For high-privilege operations (bot restart, user management, settings apply), always re-query the DB to verify `is_admin` — never trust the JWT claim alone. JWT can be up to 30 minutes stale.

**RULE (F-SEC-010)**: `TT_ENV` must always be one of `{"development", "staging", "production"}`. A missing or invalid value must cause startup failure, not a silent fallback.

### State Files

**RULE (F-DATA-001, F-ARC-003)**: Every JSON state file under `user/` must: (1) be written only through `_atomic_json_write()` with `_state_file_lock`, (2) include a `schema_version: int` field, (3) be listed in the `deploy.sh` backup section, (4) have permissions ≤ 0o600.

**RULE (F-ARC-003)**: When adding a new field to any JSON state file, you MUST increment `CURRENT_SCHEMA_VERSION` and add a migration case in `_migrate_state()`. Never add a field without a migration path.

**RULE (F-DATA-005)**: Files matching `user/**/*.bak`, `user/default/revoked_jtis.json`, and `user/default/webhook_trades.csv` must never be committed to git. Verify `.gitignore` before any commit touching `user/`.

### Deploy Safety

**RULE (F-SRE-002)**: `scripts/deploy.sh` backup section must include ALL files in `user/default/` containing critical runtime state. When adding a new state file, add it to the backup section in the same PR.

**RULE (F-COMP-004)**: `TT_API_DEBUG=true` combined with `TT_ENV=production` must cause `deploy.sh` to exit with code 1. Swagger docs must never be exposed in production.

**RULE (F-SRE-001)**: Never deploy without checking bot position. The deploy script must verify position == "flat" before stopping the service. Use `FORCE_WITH_POSITION=true` only when risk is explicitly accepted.

### Execution Safety

**RULE (F-APP-002)**: GTC stop replacement must always follow place-new → record-in-progress → update-state → cancel-old. Never cancel-old before place-new succeeds.

**RULE (F-APP-003)**: `entry_price` must be stored as `Decimal`, not `float`. All stop price calculations must use `Decimal` arithmetic. Convert to `float` only at the TastyTrade SDK boundary.

**RULE (F-APP-008)**: The pipeline warmup gate (`bar_count >= WARMUP_BARS`) must be enforced as an `assert` in `PipelineOrchestrator.process_bar()`. Never bypass the warmup gate.

### Circuit Breaker Invariant

**RULE (F-APP-004)**: The circuit breaker MUST block entries ONLY. `execute_exit()`, the intrabar stop check, the kill switch, and the GTC cancel path must NEVER check `circuit_breaker.is_open()`. Enforced by `tests/integration/test_circuit_breaker_invariant.py`.

### Process and Resource Limits

**RULE (F-ARC-001, F-PERF-002)**: The `tt-unified.service` unit must always define `MemoryMax` and `CPUQuota`. Review these values when adding new long-running API workloads.

**RULE (F-PERF-002)**: The sweep `BoundedSemaphore` must never be set higher than 1 on the production 4-vCPU VPS. Higher throughput requires process separation, not higher concurrency in the trading process.

### Integration Test Coverage

**RULE (F-TEST-001, F-TEST-002, F-TEST-003)**: The following integration tests must exist and pass on every CI run:
1. `tests/integration/test_webhook_execution.py` — webhook-to-signal injection path
2. `tests/integration/test_circuit_breaker_invariant.py` — circuit breaker never blocks exits
3. `tests/integration/test_bar_loop_sequence.py` — 8-step loop fires in correct order

If any of these tests is deleted or skipped, treat it as a P0 incident.

### Logging

**RULE (F-SEC-003, F-SEC-009)**: JWT tokens must never appear in log files. The `TokenRedactionFilter` in `src/core/logging_config.py` must be applied to all handlers. Verify log output does not include raw token values when adding auth-related log statements.
