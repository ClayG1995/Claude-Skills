# SPY Trading Platform

## Specialized Flows (Quick Reference)

**See:** `.paul/SPECIAL-FLOWS.md` for full declarations. PAUL UNIFY audits skill invocation per phase.

| Trigger | Required Skill | Priority |
|---------|---------------|----------|
| ANY change touching GUI, frontend component, API response, Pydantic model, or user interaction | `frontend-backend-contract-tdd` | **required** |
| Auth, secrets, user input, API endpoints | `security-review` | required |
| New non-GUI features or bugfixes | `tdd-workflow` | required |
| Async background tasks, retry logic, locks | `async-reliability-patterns` | required |

**The contract-tdd rule is non-negotiable:** every GUI/API-touching change starts with a failing frontend test. Backend changes green it. Build breaks on contract drift. See `~/.claude/skills/frontend-backend-contract-tdd/SKILL.md`.

---

## What This Is

Multi-tenant automated trading platform managing protective SPY puts and a 17-ticker Conquer Trades portfolio through TastyTrade. Detects market regime shifts using an H8 architecture (8,296 validated configs, Calmar 1.221) and per-ticker Kalman-filtered signal composites (~60M evaluations on real OHLCV data (15 research rounds)). Automates position entry, roll timing, and exit decisions.

## Core Value

Traders get automated regime-conditional put overlays and per-ticker academic signal composites executed through TastyTrade, eliminating manual, error-prone, sleep-dependent trading decisions.

## Current State

| Attribute | Value |
|-----------|-------|
| Type | Application |
| Version | 0.0.0 |
| Status | Initializing |
| Last Updated | 2026-04-09 |

**Production URLs:**
- barracudaproductions.io: Production app (auth-gated, nginx + systemd)

## Requirements

### Core Features

- Protective SPY put management (entry, roll, exit) via v9 regime detection (compute_signal single source of truth)
- 17-ticker CTM basket with per-ticker Kalman-filtered signal composites
- Multi-tenant user support (20-30 users) with TastyTrade OAuth per user
- Per-user Slack DM alerts (regime changes, daily status, retirement switching)
- Quarterly profit-share P&L tracking and billing

### Validated (Shipped)

- [x] SPY put insurance strategy (phases 1-32) — v3.0
- [x] H8 architecture validated (8,296 configs, Calmar 1.221)
- [x] React frontend with tab-based SPA (backtester, optimizer, live bot)
- [x] VPS deployment on DigitalOcean (systemd + nginx)
- [x] Slack webhook alerts (regime changes)
- [x] WebSocket real-time status updates
- [x] Bayesian optimizer (1000+ iterations, GP-based)

### Validated (Shipped) — Phases 1-3

- [x] AEGIS audit remediation — Phase 1 (12 plans, ~95 findings fixed)
- [x] GSD gap fill — Phase 2 (32-phase audit, 7 gaps found, 4 fixed, 90/90 requirements)
- [x] CTM per-ticker signal engine — Phase 3 (5 plans, 17 tickers, 407 tests)
- [x] CTM v7 upgrade — Phase 3.1 (3 plans, 19 tickers, DSP+SM+AND/OR, 219 tests)
- [x] User database + auth — Phase 4 (SQLite, Fernet encryption, Google OAuth user persistence)
- [x] v7 display alignment — Phase 3.2 (CTM page + Dashboard show v7 signal recipes)
- [x] Onboarding flow — Phase 5 (Google OAuth, TastyTrade linking, Slack webhooks, admin auto-assign, account balance)
- [x] Multi-tenant isolation — Phase 6 (per-user alerts, WS user tracking, UserTradingState, per-user kill switch, tenant-scoped /live/status)
- [x] P&L tracking and profit-share billing — Phase 7 (3 plans, TastyTrade sync, quarterly billing, admin dashboard)
- [x] Production GUI hardening — Phase 8 (1 plan, regime overview, admin redirect)
- [x] Pre-launch security audit — Phase 9 (2 plans, 17 findings fixed)
- [x] Execution engine & allocation — Phase 10 (4 plans, v7→v9 regime, allocation engine)
- [x] CTM v9 upgrade — Phase 3.3 (2 plans, 17 tickers validated, real OHLCV)
- [x] Contract Testing Foundation — Phase 12.5 (3 plans, OpenAPI codegen + integration harness + convention tests + CI enforcement; mechanical teeth for GUI/API contract TDD; 18 contract+convention tests green)
- [x] Cascade Resilience — Phase 11 (6 plans, AEGIS P-002 CRITICAL fully remediated: network boundary hardening + per-op rate limiter + 35-mode failure inventory @100% local coverage + backend degraded-mode visibility + Toxiproxy/sandbox E2E + DegradedModeBanner + production observer wiring)

### Planned (Next)

**v3.1 AEGIS Remediation** — 6 phases remaining (Phases 11 + 12.5 complete; enforcement foundation live + P-002 cleared)
- Phase 12: CI/Coverage Enforcement (P-001)
- Phase 13: Security Hardening (JWT storage, allowlist, scheduler)
- Phase 14: Operator Continuity (sealed handoff doc)
- Phase 15: Hygiene Batch (10 small findings, ~4hr; includes 3 /comparator/* response_model gaps from 12.5-03 allowlist)
- Phase 16: Investigation & Coverage Gaps (DST, BS correctness, chaos tests)
- Phase 17: Long-Running Debt (LTR-1 through LTR-10; includes bulk `from __future__ import annotations` cleanup from 12.5-03 allowlist)

v4.0 TBD (post-remediation)

### Out of Scope

- Mobile app — desktop-first, traders at desks
- Per-user strategy customization — all users run same signals
- Automated retirement account switching — no API exists for Chase 401k/Acorns
- Kubernetes/multi-region — single VPS sufficient for 20-30 users

## Target Users

**Primary:** Operator (user #1)
- Full admin access, strategy configuration
- Manages all users, billing, system health
- Receives all alerts plus admin-level notifications

**Secondary:** Licensed traders (up to 20-30)
- Read-only dashboard (positions, regime, alerts)
- Own TastyTrade account via OAuth
- Personalized Slack DM alerts
- Quarterly profit-share billing

## Constraints

### Technical Constraints

- Single DigitalOcean VPS (systemd + nginx)
- TastyTrade API for order execution (OAuth per user)
- Polygon.io API for market data (paid, requires options access)
- All times UTC, timezone-aware throughout
- BLAS thread limits required before numpy/scipy imports
- Backtester only accepts real market data (no synthetic fallback)

### Business Constraints

- Revenue model: quarterly profit-sharing (% of profits)
- Manual invoicing initially (Stripe/PayPal automation later)
- Operator manages retirement account switching manually (Slack alert only)

### Compliance Constraints

- TastyTrade OAuth tokens encrypted at rest
- HMAC-signed audit logs
- No credential leakage in logs/URLs
- OWASP Top 10 compliance before user onboarding
- Gitleaks pre-commit hook for secrets scanning

## Key Decisions

| Decision | Rationale | Date | Status |
|----------|-----------|------|--------|
| Single VPS deployment | 20-30 users max, Kubernetes unjustified | 2026-04-09 | Active |
| Shared strategy, per-user execution | Simplifies multi-tenancy dramatically | 2026-04-09 | Active |
| Read-only user dashboard | Prevents users from breaking strategy | 2026-04-09 | Active |
| Slack as action layer | Signals via DMs, web for monitoring only | 2026-04-09 | Active |
| Google Auth for app login | Future-proof multi-tenant; TastyTrade OAuth separate | 2026-04-09 | Active |
| CTM engine separate from SPY v3 | Per ctm_basket_spec_v4.md, independent systems | 2026-04-09 | Active |
| Quarterly profit-share billing | Simple model, manual invoicing initially | 2026-04-09 | Active |
| Per-user Slack incoming webhooks | Simplest DM routing, no bot token needed | 2026-04-10 | Active |
| First user auto-admin | count()==0 check, no manual DB config | 2026-04-10 | Active |
| **Consumer-driven contract TDD for all GUI/API work** | **Persistent pain point; AEGIS F-01-004; user-mandated pattern. NON-NEGOTIABLE.** | **2026-04-11** | **Active** |
| OpenAPI codegen + integration tests (skip Pact) | Mechanical enforcement of contract TDD without microservice-scale infrastructure | 2026-04-11 | Active (Phase 12.5 foundation) |
| Skill `frontend-backend-contract-tdd` is REQUIRED for GUI/API work | SPECIAL-FLOWS.md declares it required; PAUL UNIFY audits invocation; gap logged in STATE.md Deviations | 2026-04-11 | Active |
| CTM deployable fallback to TT balance | Query param passthrough, avoids auth in CTM endpoints | 2026-04-10 | Active |

## Success Metrics

| Metric | Target | Current | Status |
|--------|--------|---------|--------|
| Test coverage | 80%+ | Unmeasured | Phase 12 target |
| AEGIS findings (CRITICAL+HIGH) | 0 | 0 CRITICAL (P-002 shipped Phase 11) + 20 HIGH remaining (2026-04-11 audit) | Phase 12-13 target |
| CTM signal validation (OOS Calmar) | Within 10% of spec | Framework built, needs real data | Phase 3 complete |
| Tenant isolation | No cross-user data leakage | - | Not started |
| Security scan | Pass (no HIGH+ findings) | - | Not started |

## Tech Stack / Tools

| Layer | Technology | Notes |
|-------|------------|-------|
| Frontend | React (lightweight-charts) | Tab-based SPA, built across phases 7-32 |
| Backend | Python (FastAPI/APScheduler) | Quant logic, Black-Scholes, Bayesian optimization |
| Database | SQLite | User store; 20-30 users, single VPS. Parquet for market data cache |
| Cache | Parquet (historical) + LRU (API) | CRC32 integrity, TTL-based expiration |
| Deployment | DigitalOcean VPS | systemd + nginx, Let's Encrypt SSL |
| Auth | Google OAuth2 + JWT | TastyTrade OAuth separate (brokerage) |
| Alerts | Slack webhooks | Per-user DM routing |
| Market Data | Polygon.io REST API | Options chains, OHLCV |
| Execution | TastyTrade REST API | OAuth per user, bidirectional |

## Links

| Resource | URL |
|----------|-----|
| Production | barracudaproductions.io |
| AEGIS Report | .aegis/report/AEGIS-REPORT.md |
| CTM Spec (active, v9) | .planning/ctm_basket_spec_v9.md |
| CTM Spec (v7, superseded) | .planning/ctm_basket_spec_v7.md |
| CTM Spec (v5, superseded) | .planning/ctm_basket_spec_v5.md |
| Regime Spec | .planning/regime_switch_spec_v3.md |

---
*PROJECT.md -- Updated when requirements or context change*
*Last updated: 2026-04-11 — Milestone v3.1 (AEGIS Remediation) initialized from audit report*
