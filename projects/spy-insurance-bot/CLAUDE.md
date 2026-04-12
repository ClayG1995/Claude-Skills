# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## MANDATORY — Universal TDD for All Source Code

**Non-negotiable rule (v3.1 onward):**

Every source code change MUST follow test-first development. Write the failing test, confirm it fails, then write the minimum implementation to make it pass. This applies to:
- New features (any layer)
- Bug fixes (write test that reproduces the bug BEFORE fixing)
- Refactors (existing tests must pass before AND after — they are the safety net)
- Any source file in `src/` or `frontend/src/` that is not a test file, `__init__.py`, or pure barrel

**The only exceptions:** pure configuration changes, documentation, dependency version bumps.

**Before writing any implementation code:**
1. Read `~/.claude/skills/tdd-workflow/SKILL.md` (or `test-driven-development`)
2. Check `.paul/SPECIAL-FLOWS.md` — `tdd-workflow` is declared `required (UNIVERSAL)`; PAUL UNIFY audits invocation
3. Write the test that describes what you are about to build
4. Run it. Confirm RED.
5. Write minimum code to go GREEN.
6. Refactor if needed; tests stay green.

**Why universal TDD:** the cost of TDD per feature is ~10-20% more time. The cost of shipping untested code is regressions that emerge weeks/months later in market-critical code paths. For a real-money trading system, this trade-off is not close.

**Mechanical enforcement (live as of 12.5-03):**
- `~/.claude/hooks/tdd-reminder.js` — pre-tool hook fires on every source file edit with a RED/GREEN/REFACTOR reminder
- `.paul/SPECIAL-FLOWS.md` declares `tdd-workflow` required UNIVERSAL
- PAUL UNIFY checks test-companion pattern and logs deviations in STATE.md
- `.github/workflows/ci.yml` — CI runs `pytest tests/ --cov-fail-under=80` on every push; drops under 80% break the build
- Convention tests in `tests/api/` and `tests/frontend/` run as part of the same pytest invocation; new violations fail the build

---

## MANDATORY — Contract TDD for All GUI/API Work

**Non-negotiable rule (v3.1 onward):**

Any change that touches the GUI, a frontend component, an API response shape, a Pydantic model, a new endpoint, or user interaction MUST start with a failing frontend test. Backend changes only go green once that test passes. The build must break on frontend-backend contract drift.

**Before writing any code for GUI/API work:**
1. Read `~/.claude/skills/frontend-backend-contract-tdd/SKILL.md` in full
2. Check `.paul/SPECIAL-FLOWS.md` — the skill is declared required; PAUL UNIFY audits invocation
3. Follow the pattern: failing frontend test → types.ts → backend greens it → verify in browser → atomic commit

**Why this rule exists:** the pattern has been repeatedly missed. AEGIS audit (2026-04-11) confirmed the drift empirically (F-01-004). The user's explicit framing: *"We 100% only interact with GUI. If changes have remotely anything to do with anything anywhere in the GUI/frontend OR user interaction, we MUST ensure frontend/backend congruency."*

**Mechanical enforcement (live as of 12.5-03):**
- `.paul/SPECIAL-FLOWS.md` declares the skill required for GUI/API work types
- `frontend/src/api/types.generated.ts` is auto-generated from the backend `/openapi.json` via `openapi-typescript`; `frontend/src/api/types.ts` re-exports from it
- `tests/api/test_contract_conventions.py` — every FastAPI route must declare `response_model=` or be in the ratcheting `KNOWN_RESPONSE_MODEL_GAPS` allowlist (allowlist can only shrink)
- `tests/api/test_no_future_annotations_in_routes.py` — no FastAPI route file may use `from __future__ import annotations` (breaks Pydantic v2 ForwardRef resolution, blocks codegen)
- `tests/frontend/test_generated_types_integrity.py` — `types.generated.ts` must retain its openapi-typescript header and contain no TODO/FIXME/hand-edit markers
- `.github/workflows/ci.yml` `contract-enforcement` job — boots the backend, runs `npm run codegen:types:check` (fails on drift between committed types and fresh codegen) and `npm run test:integration`
- Integration contract tests (`frontend/src/api/*.integration.test.ts`) validate real HTTP responses via `zod` + `expectTypeOf` against generated types
- Backend-side contract tests (`tests/api/test_*_contract.py`) introspect route `response_model` and runtime `model_validate` to pin the shape on the Python side
- PAUL UNIFY logs skill invocations per phase in STATE.md Deviations

**Reference:** `.aegis/report/AEGIS-REPORT.md`, `.paul/PROJECT.md` Key Decisions, `.paul/SPECIAL-FLOWS.md`.

---

## Quick Start Commands

### Build/Install
```bash
# Start everything (auto-installs Python + frontend deps on first run)
python scripts/start_all.py --api-only

# Verify installation (if needed separately)
python -c "import src; print('Ready')"
```

### Testing
```bash
# Run all tests
pytest tests/ -v

# Run with coverage
pytest tests/ --cov

# Run specific test file
pytest tests/spy_put_insurance/test_dte_utils.py -v

# Run single test
pytest tests/spy_put_insurance/test_dte_utils.py::test_calculate_dte -v
```

### Network-Layer Chaos Tests (optional, requires Docker — Plan 11-05)
```bash
# Bring up Toxiproxy for TCP-layer chaos (FM-26, FM-27). DNS/TLS tests
# (FM-28, FM-29) use socket-level monkeypatching and need nothing extra.
docker compose -f docker-compose.chaos.yml up -d toxiproxy

# Run the full chaos suite. Sandbox E2E (FM-30) auto-SKIPs without creds.
pytest tests/chaos/ -v -m chaos

docker compose -f docker-compose.chaos.yml down

# FM-30 broker 429 cascade runs only in the nightly-sandbox GitHub workflow
# (.github/workflows/nightly-sandbox.yml). It reads POLYGON_SANDBOX_KEY and
# TASTYTRADE_SANDBOX_USER/PASS from GitHub Secrets; fork-guarded, repo-scoped.
```

### Code Quality
```bash
# Format code
black src/ tests/ scripts/

# Lint check
flake8 src/ tests/

# Type checking
mypy src/
```

### Running the Application
```bash
# Interactive GUI (React frontend + FastAPI backend on http://localhost:8050)
python scripts/run_spy_insurance_gui.py

# CLI analysis
python scripts/run_spy_insurance.py live
python scripts/run_spy_insurance.py backtest
python scripts/run_spy_insurance.py status

# Advanced Bayesian optimization (1000+ iterations)
python scripts/run_optimizer_cli.py
```

## High-Level Architecture

### System Design Pattern

The codebase follows a **layered modular architecture** with clear separation of concerns:

```
GUI & Entry Points (scripts/, spy_insurance_gui.py)
           ↓
Strategy Orchestrator (insurance_strategy.py)
           ↓
Core Logic Modules (put_valuation.py, rollover_optimizer.py, backtester.py)
           ↓
Shared Utilities (dte_utils.py, safe_math.py, options_engine/)
           ↓
Data Adapters (data_feeds/massive_adapter.py, historical_cache.py)
```

### Core Module Responsibilities

1. **insurance_strategy.py** - Main orchestrator
   - Maintains continuous put coverage at ~60 DTE (days to expiration)
   - Tracks Position state (NO_POSITION, ACTIVE, PENDING_ROLL, ROLLING)
   - Decides entry, management, and exit timing
   - Key class: `InsuranceStrategy`

2. **put_valuation.py** - Option selection and scoring
   - Scores puts using institutional metrics (mispricing, liquidity, VRP, skew)
   - Composite score: 0-100 based on 5 weighted factors
   - Key class: `PutValuationEngine`

3. **rollover_optimizer.py** - Roll decision logic
   - Determines when to roll positions (~30 DTE)
   - 5 roll reasons: TIME, VALUE, GREEKS, PROTECTION, EMERGENCY
   - Key class: `RolloverOptimizer`

4. **backtester.py** - Historical simulation
   - Simulates strategy on real market data
   - Calculates performance metrics and risk analytics
   - Key class: `InsuranceBacktester`

5. **options_engine/black_scholes.py** - Option pricing
   - Black-Scholes model with Greeks (Delta, Gamma, Theta, Vega, Rho)
   - Uses realized volatility and dynamic IV
   - Key function: `price_option()`, `compute_greeks()`

### Critical Utilities

**Centralized DTE (Days to Expiration) Calculation**
```python
from src.spy_put_insurance.dte_utils import calculate_dte
from datetime import datetime, timezone

dte = calculate_dte(expiration_date, datetime.now(timezone.utc))
```
- **MUST** use this for all DTE calculations
- Handles both calendar and trading days
- Timezone-aware (uses UTC)

**Safe Math Operations**
```python
from src.spy_put_insurance.safe_math import safe_divide, safe_percent, safe_multiply

ratio = safe_divide(numerator, denominator, default=0.0)
pct = safe_percent(value, total)
product = safe_multiply(a, b, max_value=1000000)
```
- **MUST** use for division, percentage, and product calculations
- Returns sensible defaults on error (avoids NaN, inf)
- Used throughout strategy core modules

### Configuration System

All configurations are **frozen (immutable) dataclasses**. Key configs:

- `DTESettings` - Buy DTE, Sell DTE, minimum DTE thresholds
- `StrikeSettings` - Strike OTM percentage, bounds
- `ValuationSettings` - Scoring weights, thresholds
- `RollSettings` - Roll timing and behavior
- `PortfolioSettings` - Portfolio value, allocation, position size

**Configuration Validation** happens in `spy_insurance_engine.py`:
- DTE constraints: `min_dte >= 10`, `buy_dte > sell_dte`
- Strike constraints: `0.1% <= otm_pct <= 20%`
- Allocation constraints: `0.1% <= allocation <= 5%`

### Data Processing Pipeline

```
Polygon.io API (paid, requires options access)
    ↓
MassiveAdapter (REST client with connection pooling)
    ↓
Historical Cache (Parquet files, TTL-based, thread-safe)
    ↓
Backtester (loads OHLCV + options chains)
    ↓
Black-Scholes pricing (on real market data only)
```

**CRITICAL**: Backtester only accepts **REAL market data**. No synthetic data fallback.

### Key Patterns & Conventions

0. **Percentage vs Fraction Convention**
   - All `_pct` fields are **human-readable percentages**: `5.0` means 5%, NOT 0.05
   - Backend divides by 100 when doing math: `value / 100.0`
   - Frontend displays `_pct` fields as-is — **never multiply by 100**
   - Pydantic validators: `ge=0.1, le=20.0` for percentages; `gt=0, lt=1.0` for fractions
   - RegimeBacktestRequest uses fractions (`put_allocation_pct`, `otm_pct_target`) — frontend must divide by 100 before sending

1. **Enum-based Decision Making**
   - `PositionStatus` - tracks position lifecycle
   - `RollReason` - encodes why a roll decision was made
   - `VRPRegime` - market regime classification

2. **Scoring System**
   - Composite score (0-100) combines 5 institutional metrics
   - Used to select best puts for entry/roll
   - Weights: Mispricing (50%), Liquidity (34%), VRP (26%), Skew (15%), Efficiency (15%)

3. **Institutional Risk Metrics**
   - **VRP (Variance Risk Premium)**: IV - Realized Vol, with regime detection
   - **Tail Risk**: VaR, CVaR, Cornish-Fisher expansion
   - **Transaction Costs**: Almgren-Chriss market impact model
   - **Bayesian Optimization**: GP-based, 1000+ iterations minimum

4. **Configuration Propagation**
   - Config flows: `SPYInsuranceConfig` → `BacktestConfig` → `InsuranceConfig` → Modules
   - `BacktestResult` captures config metadata for reproducibility

5. **Market Data Integrity**
   - All times are **timezone-aware (UTC)**
   - DTE calculations use UTC conversions
   - Cache TTL prevents stale data (default 24h)

## Testing Strategy

### Test Organization
```
tests/
├── spy_put_insurance/
│   ├── test_dte_utils.py          # DTE calculation edge cases
│   ├── test_safe_math.py          # Defensive arithmetic
│   ├── test_put_valuation.py      # Scoring and valuation
│   ├── test_rollover_optimizer.py # Roll decision logic
│   └── test_integration.py        # End-to-end workflows
└── test_config_propagation.py     # Config validation
```

### Key Test Coverage Areas
- Config validation (5 constraint checks, 6 frozen configs)
- DTE calculation (calendar vs trading days, timezones)
- Roll decision logic (all 5 roll reason types)
- Option Greeks computation
- Safe math operations (edge cases: division by zero, None values)
- Integration tests (full backtest workflows)

### Running Tests by Category
```bash
# Config validation
pytest tests/test_config_propagation.py -v

# Utilities (DTE, math)
pytest tests/spy_put_insurance/test_dte_utils.py tests/spy_put_insurance/test_safe_math.py -v

# Core logic
pytest tests/spy_put_insurance/test_put_valuation.py tests/spy_put_insurance/test_rollover_optimizer.py -v

# Integration
pytest tests/spy_put_insurance/test_integration.py -v
```

## Code Quality Standards

**Linting**:
```bash
flake8 src/ tests/
# Config: max-line-length=100, extends E203 W503
```

**Type Hints**: Full type annotations required throughout

**CRITICAL: Never use `from __future__ import annotations` in FastAPI route files.** It breaks Pydantic v2 body parameter resolution (returns 422 with `"loc":["query","body"]`). This applies to all files in `src/api/routes/`.

**Logging**: Module-level loggers using `logging.getLogger(__name__)`

**Docstrings**: Comprehensive docstrings with parameter types and return values

## Important Implementation Details

### 1. Always Use Centralized Utilities
- **DTE Calculation**: Use `calculate_dte()` from `dte_utils.py`
- **Safe Math**: Use `safe_divide()`, `safe_percent()` from `safe_math.py`
- Never use bare `/` for division or `*` for math operations in strategy core

### 2. Configuration Immutability
- All config dataclasses are frozen
- Cannot modify after instantiation (intentional - prevents accidental state changes)
- If config needs to change, create new config object

### 3. Time Zone Handling
- **Always use UTC** for comparisons and calculations
- DTE calculations expect `datetime.now(timezone.utc)`
- All API timestamps converted to UTC

### 4. Option Pricing Assumptions
- **Model**: Black-Scholes
- **Volatility**: Realized vol (30-day) + market IV data
- **Dividend Yield**: ~1.3% for SPY
- **Risk-free Rate**: Dynamic T-bill rates from Polygon

### 5. Bayesian Optimization Requirements
- Minimum 1000 iterations required for convergence
- Convergence threshold: result delta < 0.001%
- Parallel batch acquisition (default 4 workers)
- Dynamic bounds narrowing every 50 iterations

### 6. Position Management States
- `NO_POSITION` → `ACTIVE` - new put position bought
- `ACTIVE` → `PENDING_ROLL` - approaching roll date
- `PENDING_ROLL` → `ROLLING` - executing roll
- `ROLLING` → `ACTIVE` - new position open

### 7. Roll Decisions (5 Reasons)
1. `HOLD` - maintain current position
2. `ROLL_TIME` - approaching ~30 DTE, standard roll
3. `ROLL_VALUE` - current position overvalued relative to new puts
4. `ROLL_GREEKS` - Greeks profile has degraded
5. `EMERGENCY_ROLL` - protective action needed

## Performance Considerations

### Caching & Memory Management
- **API Response Cache**: LRU cache (256 items, 5-min TTL) with automatic eviction
- **Historical Data Cache**: Parquet format with TTL-based expiration (prevents stale data)
- **Thread-safe LRU**: Used in both `backtester` and `massive_adapter` to prevent memory leaks in long backtests
- **Dataclass Slots**: Performance-optimized using `@dataclass(slots=True)` where applicable

### Backtest Performance Optimization

The backtester supports a critical performance mode flag:

- **`fetch_bars=False` (Default, Recommended)**: Uses Black-Scholes synthetic pricing for option chains
  - **Speed**: 100x faster than fetching individual contract bars
  - **Accuracy**: Sufficient for strategy parameter optimization (real Greeks included in chain)
  - **Use case**: Iterative parameter tuning, Bayesian optimization, quick backtests

- **`fetch_bars=True` (Real Bars)**: Fetches individual contract bar data from Polygon API
  - **Speed**: Very slow (1 API call per contract per day)
  - **Accuracy**: Real market-observed prices, highest fidelity
  - **Use case**: Final validation, paper trading integration, publication-quality results

Example: A 2-year backtest with 200 trading days takes:
- ~3-5 minutes with `fetch_bars=False` (synthetic pricing)
- 1-2 hours with `fetch_bars=True` (real bars from API)

Recommendation: Use synthetic pricing during development, validate final parameters with real bars.

### Parallel Optimization
- **Batch Acquisition**: Gaussian Process explores 4 parameter sets in parallel per iteration
- **ProcessPoolExecutor**: Parallel evaluation with near-linear speedup
- **Thread-safe Operations**: All caches and state management properly locked for concurrent access

### CLI Optimizer Performance (CRITICAL)

The CLI optimizer (`scripts/run_optimizer_cli.py`) MUST set BLAS thread limits BEFORE importing numpy/scipy/sklearn. Failure to do this causes severe CPU thrashing on multi-worker setups.

**Problem**: Without thread limits, each ProcessPoolExecutor worker spawns N BLAS threads where N = CPU count. This causes massive oversubscription:
- 4 workers × 4 threads = 16 threads fighting for 4 cores
- Results in 25x slower performance and near-100% CPU with minimal throughput
- Terminal reports 85% CPU per-core while DigitalOcean shows 99.7% total (both correct, different metrics)

**Solution**: Set these environment variables at the TOP of the script, BEFORE any scientific imports:
```python
import os
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
os.environ["NUMEXPR_NUM_THREADS"] = "1"

# NOW safe to import numpy, scipy, sklearn, etc.
import numpy as np
from sklearn.gaussian_process import GaussianProcessRegressor
```

**Expected Performance** (4-vCPU DigitalOcean Droplet):
- With BLAS limiting: ~1-2 iters/minute with 4 workers
- Without BLAS limiting: ~0.04 iters/minute (25x slower!)

**Running the CLI Optimizer**:
```bash
# 4-core VPS with 4 workers
python scripts/run_optimizer_cli.py --start 2024-01-03 --end 2026-01-02 --workers 4 --cores 4

# Monitor progress in another terminal
python scripts/monitor_optimization.py
# Or with live updates:
watch -n 10 python scripts/monitor_optimization.py
```

**CPU Utilization Metrics**:
- **Terminal `ps aux` or `top`**: Shows per-process CPU% (can exceed 100% on multi-core)
- **DigitalOcean Dashboard**: Shows aggregate CPU% across all cores (max 100%)
- Both are correct - they're measuring different things
- 4 workers at 25% each = 100% in DigitalOcean, but shows as ~25% × 4 = 100% in terminal

## Debugging & Troubleshooting

**Common Issues**:

1. **"Polygon API requires paid subscription"**
   - Backtester only works with real market data
   - Check `POLYGON_API_KEY` in `.env`
   - Ensure account has options data access

2. **DTE calculation off by ±1 day**
   - Verify timezone is UTC: `datetime.now(timezone.utc)`
   - Check expiration date format (should be datetime, not string)

3. **Config validation fails**
   - Check constraints: DTE (min 10, buy > sell), Strike (0.1-20% OTM), Allocation (0.1-5%)
   - Read error message - specifies exact constraint violated

4. **Safe math returns unexpected default**
   - Check denominator is not zero
   - Verify input values aren't None or NaN
   - Add logging to see which safe operation triggered default

## CTM Per-Ticker Signal Engine

### Architecture (spec v12)

The CTM basket uses per-ticker v12 signal composites for 17 tickers (BLOX/BTCI/JEPQ/IAU/PSLV/BTC_D/BTC_8H removed). All 17 tickers are signal-tracked via compute_signal(). Architecture:

```
LAYER 1 — GT Adaptive Controls (master authority: hold/exit/deploy)
├── LAYER 2A — CTM Per-Ticker Signals (17 signal-tracked tickers)
│   Each ticker has its own v12 signal recipe from ctm_basket_spec_v12.md
│   Architecture types: single, pair, triple, and_gate, or_exit_2g, vote23
│   Dominant pattern: Butterworth-filtered Semivariance (OV) + State Machines (SM)
└── LAYER 2B — SPY Regime Engine (retirement: Chase 401k + Acorns)
    SPY uses vote23 arch: VOTE2of3(B:K_80_19 OR DN:D200_50 OR SH:K_100_80) → SHV
```

### Signal Library (`src/ctm/signals/`)

```python
# Core entry point — compute any ticker's composite signal (SINGLE SOURCE OF TRUTH)
from src.ctm.signals.composer import compute_signal
signal = compute_signal("NVDA", ohlcv_df)  # returns pd.Series of 1.0/0.0

# Primary signal components (v12)
from src.ctm.signals.dsp_kst import dsp_kst          # DSP-filtered KST (Supertrend)
from src.ctm.signals.state_machine import state_machine  # Asymmetric state machine

# Academic indicators (v12 — all return binary 1.0/0.0)
from src.ctm.signals.academic import (
    ohlc_vol_signal,         # OHLC Vol (Yang-Zhang or Semivariance) — dominant v12 indicator
    vol_regime_signal,       # Vol Regime (realized vol percentile)
    kurtosis_signal,         # Kurtosis
    shannon_signal,          # Shannon entropy
    amihud_signal,           # Amihud illiquidity
    cf_var_signal,           # Cornish-Fisher VaR
    mcginley_signal,         # McGinley Dynamic
    skew_signal,             # Skewness
    variance_ratio_signal,   # Variance Ratio
    donchian_signal,         # Donchian channel
    roll_spread_signal,      # Roll Spread
)

# Per-ticker specs (frozen dataclasses — data not code)
from src.ctm.signals.ticker_specs import TICKER_SPECS, get_ticker_spec

# Backtesting and validation
from src.ctm.signals.backtester import run_signal_backtest
from src.ctm.signals.validator import validate_all
```

### Key Design Decisions

- **Specs are data**: `ticker_specs.py` defines all 17 recipes as frozen dataclasses with string func keys. Adding a new ticker = adding a data entry.
- **Dispatcher pattern**: `composer.py` maps func keys to signal functions. Single place to add new signal types.
- **AND/OR logic trees**: v12 uses pair_logic (AND/OR) and gate_logic (AND/OR) per ticker. or_exit_2g architecture: EXIT any component bearish / ENTER all components bullish. vote23: 2-of-3 majority vote.
- **Look-ahead avoidance**: Backtester uses `signal.shift(1)` — today's signal determines tomorrow's position.
- **Warmup default**: NaN during warmup → default bullish (hold until signal active).
- **Spec compliance**: Parameters MUST match ctm_basket_spec_v9.md exactly — validated across ~60M evaluations on real OHLCV data (yfinance).

### SPY Regime Layer

```python
from src.ctm.spy_regime import compute_spy_regime
result = compute_spy_regime(spy_ohlcv_df)
# result.regime: "BULLISH" or "NON_BULLISH"
# result.action_401k: "equity/aggressive" or "bonds/stable value"
# result.action_acorns: "aggressive" or "conservative"
```

### Testing CTM Signals

```bash
# All CTM tests (400+ tests, count grows with each phase)
pytest tests/ctm/ -v

# Signal library only
pytest tests/ctm/test_signals.py -v

# Composition engine
pytest tests/ctm/test_composer.py -v

# Backtester + validator
pytest tests/ctm/test_backtester.py tests/ctm/test_validator.py -v
```

## File Structure Reference

```
src/
├── spy_put_insurance/              # Core SPY put insurance strategy
│   ├── insurance_strategy.py       # Main orchestrator
│   ├── put_valuation.py            # Option scoring
│   ├── rollover_optimizer.py       # Roll decisions
│   ├── backtester.py               # Historical simulation
│   ├── dte_utils.py                # Centralized DTE calc
│   ├── safe_math.py                # Defensive arithmetic
│   ├── tail_risk.py                # VaR, CVaR analysis
│   ├── vrp_analysis.py             # Variance Risk Premium
│   ├── transaction_costs.py        # Market impact model
│   ├── chain_fetcher.py            # Options chain fetching
│   ├── metrics.py                  # Performance metrics
│   ├── pipeline.py                 # Backtest/optimization pipeline
│   └── options_engine/
│       ├── black_scholes.py        # Option pricing + Greeks
│       └── historical_chain_generator.py
├── ctm/                            # CTM 21-ticker basket system
│   ├── signals/                    # Per-ticker signal engine (Phase 3)
│   │   ├── kalman.py               # 1D Kalman filter
│   │   ├── dsp_kst.py              # DSP-filtered KST (primary signal component)
│   │   ├── dsp_filters.py          # DSP filter implementations (Butterworth, Chebyshev, etc.)
│   │   ├── state_machine.py        # Asymmetric state machine component
│   │   ├── academic.py             # 18+ academic indicators (OV, VL, KU, SH, AM, etc.)
│   │   ├── ticker_specs.py         # 17 frozen recipe specs
│   │   ├── composer.py             # compute_signal() entry point
│   │   ├── backtester.py           # Signal backtester
│   │   └── validator.py            # WF, rolling WF, shuffle, spec compliance
│   ├── ticker_regime.py            # Per-ticker regime tracker (v12 composer)
│   ├── spy_regime.py               # SPY KST+Skew for retirement accounts
│   ├── orchestrator.py             # Basket orchestrator (GT controls)
│   ├── gt_controls.py              # GT adaptive controls
│   ├── ticker_config.py            # 17-ticker config, sleeves (no proxies in v12)
│   ├── ticker_defaults.py          # Per-ticker insurance defaults
│   └── data_loader.py              # OHLCV loading per ticker
├── allocation/                     # Per-ticker allocation engine (Phase 10)
│   └── engine.py                   # compute_ticker_allocation(), investable capital
├── billing/                        # P&L tracking + profit-share billing (Phase 7)
│   └── quarterly.py                # Quarterly P&L aggregation, billing record generation
├── db/                             # Database models + engine (Phase 4)
│   ├── models.py                   # User, UserTradingState, TradeLedger, BillingRecord
│   ├── engine.py                   # SQLite engine, session factory, migrations
│   └── crypto.py                   # Fernet encryption for stored credentials
├── api/                            # FastAPI backend
│   ├── app.py                      # Application factory
│   ├── scheduler.py                # APScheduler cron jobs
│   ├── routes/                     # API endpoints
│   └── ws/                         # WebSocket feeds
├── regime/                         # SPY H8 regime backtester
│   └── backtester.py               # RegimeBacktester
├── alerts/                         # Slack Block Kit formatters
│   ├── formatter.py                # SPY alerts
│   └── ctm_formatter.py            # CTM basket alerts
├── tactical/                       # Tactical allocation signals
├── quant/                          # Optimization + statistical tests
├── dca/                            # DCA strategy engine
├── correlation/                    # Multi-asset correlation
├── execution/                      # TastyTrade executor
├── core/                           # Shared metrics, rate provider
├── data_feeds/
│   ├── massive_adapter.py          # Polygon API client
│   └── historical_cache.py         # Parquet cache layer
└── spy_insurance_*.py              # Legacy config/store/engine modules

scripts/
├── run_spy_insurance_gui.py        # Start FastAPI + React frontend
├── run_spy_insurance.py            # CLI interface
├── run_optimizer_cli.py            # Bayesian optimization
└── [other scripts]

tests/
├── ctm/                            # CTM signal + regime tests (400+ tests, count grows with each phase)
├── spy_put_insurance/              # Core strategy tests
├── correlation/                    # Correlation API tests
├── data_feeds/                     # Data feed tests
└── [other test modules]

config/
└── config.py                       # Configuration objects (Pydantic)
```

## Bayesian Optimization: Advanced Patterns

### Mixed Parameter Space (Continuous + Categorical)

The optimizer supports 27 parameters:
- **18 continuous**: DTE targets, strike %, Greek modifiers, VRP/liquidity weights, cost scaling
- **9 categorical/boolean**: Roll trigger toggles (`enable_time_trigger`, `enable_value_trigger`, `enable_greeks_trigger`, `enable_protection_trigger`, `enable_market_regime_weighting`, `enable_stochastic_jitter`, `enable_dte_age_gate`) + `use_contrarian_vrp_signal`

Boolean parameters represented as categorical [0,1] space; automatically converted to True/False in objective function.

### Dynamic Parameter Space Narrowing

Every 50 iterations, the optimizer automatically refines bounds:
- Analyzes top-25% of results by objective value
- Narrows bounds to ±2.5σ around mean of top performers
- Enforces 5% minimum width guardrail to prevent over-convergence
- Preserves original bounds (never drifts outside initial range)
- Logs which parameters narrowed and by how much

```python
# Narrowing is automatic but can be disabled for baseline comparison
opt = BayesianOptimizer(param_spaces)
result = opt.optimize(iterations=1000)  # Includes narrowing every 50 iters
```

### Warm-Start for Iterative Optimization

Seed new optimization rounds with previous best results:

```python
# Round 1: Initial exploration
opt = BayesianOptimizer(param_spaces)
result1 = opt.optimize(iterations=500)

# Round 2: Narrow bounds, restart with known-good starting point
best = result1['best_params']
opt2 = BayesianOptimizer(narrower_spaces)
opt2.seed_with_best(best, result1['best_objective_value'])
result2 = opt2.optimize(iterations=500)  # Starts with baseline from Round 1
```

Benefits: 10-15% convergence speedup, enables hierarchical grid search patterns.

## Strategy Configuration: VRP Signal Modes

The VRP analysis supports two modes, controlled by `use_contrarian_vrp_signal` config flag:

1. **Contrarian Mode (Default)**: High VRP → BUY signal (mean-reversion)
   - Interpretation: When implied variance > expected realized variance, puts will likely get cheaper
   - Useful when: Vol crush expected, want to buy expensive protection and sell later
   - Academic basis: Reversion to mean in variance, options market overprices tail risk

2. **Traditional Mode**: High VRP → AVOID signal (value-based)
   - Interpretation: When IV is high, puts are expensive; when IV is low, puts are cheap
   - Useful when: Value-timing, want to buy puts when "cheap" by current market pricing
   - Simpler but less sophisticated than contrarian approach

Toggle in GUI: "Use Contrarian VRP Signal" checkbox in Valuation Settings.

## Strategy Roll Triggers: Enable/Disable Individual Triggers

The rollover optimizer evaluates 7 independent triggers. Each can be toggled on/off via GUI or config:

1. **Time-based** (`enable_time_trigger`): Standard progressive rolling (~45 DTE start, ~28 DTE target)
2. **Value-based** (`enable_value_trigger`): Roll when new puts score 15+ points higher than current position
3. **Greeks-based** (`enable_greeks_trigger`): Roll when theta/gamma ratio degrades beyond threshold
4. **Protection-based** (`enable_protection_trigger`): Roll when strike >12% OTM or delta <-0.15
5. **Market regime weighting** (`enable_market_regime_weighting`): VIX-based urgency scaling (0.85x to 1.3x)
6. **Stochastic jitter** (`enable_stochastic_jitter`): ±2 days randomization on target DTE
7. **DTE age gate** (`enable_dte_age_gate`): Enforce minimum 14-day hold before considering any roll

Each trigger:
- Generates independent urgency score (0-100) if enabled
- Contributes to final roll decision only if its gate is enabled
- Can be disabled for ablation studies (test strategy with/without specific trigger)

Example: Disable value trigger to test pure time-based rolling.

## Additional Resources in Repository

- **README.md** - Strategy overview, example output, configuration guide
- **AGENTS.md** - Claude agent integration patterns
- **.github/copilot-instructions.md** - Detailed AI agent coding guidelines
- **docs/SESSION_CHANGELOG_VPS_OPTIMIZER.md** - Recent performance optimization updates
- **docs/VPS_OPTIMIZATION_README.md** - VPS deployment and performance tuning guide
- **docs/architecture_overview.md** - Detailed component architecture (if present)
- **CTM Spec (active, v9)** | `.planning/ctm_basket_spec_v9.md`
- **CTM Spec (v7, superseded)** | `.planning/ctm_basket_spec_v7.md`
