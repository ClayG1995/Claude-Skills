# SPY Trading Platform

> Multi-tenant automated trading platform managing protective puts and a 21-ticker CTM basket via TastyTrade, with Kalman-filtered per-ticker regime detection, GT adaptive controls, and Slack-driven alerts — including retirement account switching signals.

**Created:** 2026-04-09
**Type:** Application
**Stack:** Python + React + Parquet/SQLite + DigitalOcean VPS
**Skill Loadout:** GSD (phase management), AEGIS (audit), Security Review (pre-launch), TDD (signal engine validation)
**Quality Gates:** test coverage 80%+, AEGIS audit pass, security scan before user onboarding

---

## Problem Statement

Automated trading system that manages protective SPY puts and a 21-ticker Conquer Trades portfolio through TastyTrade. The bot detects market regime shifts (bullish vs non-bullish) using an H8 architecture (8,296 validated configs, Calmar 1.221) and per-ticker Kalman-filtered signal composites (200,000+ backtests across 10 research rounds). It automates position entry, roll timing, and exit decisions that would otherwise be manual, error-prone, and sleep-dependent.

**Audience:** The operator (user #1) plus up to 20-30 licensed users. Each user brings their own TastyTrade account, connects via OAuth, and receives personalized Slack DM alerts. Revenue model is quarterly profit-sharing (% of profits).

**Additional layer:** SPY regime signal triggers Slack alerts to manually switch managed retirement accounts (Chase 401k, Acorns) between aggressive and conservative bond allocations. No API exists to automate this — it's a manual action prompted by the bot.

**Why build vs buy:** Nothing off-the-shelf combines regime-conditional put overlays, per-ticker academic signal composites (Kalman Supertrend, Amihud, Yang-Zhang, Shannon Entropy, Cornish-Fisher VaR), GT adaptive portfolio controls, and TastyTrade execution in a single system.

---

## Tech Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Frontend | React (lightweight-charts, existing) | Already built across phases 7-32, tab-based SPA |
| Backend | Python (FastAPI/APScheduler) | Quant logic, Black-Scholes pricing, Bayesian optimization all Python-native |
| Database | File/config (migrating to SQLite/Postgres) | Currently Parquet cache + JSON config; needs proper user store for multi-tenant |
| Cache | Parquet (historical), LRU (API responses) | Parquet for OHLCV data with CRC32 integrity; LRU with TTL for API calls |
| Deployment | DigitalOcean VPS (systemd + nginx) | Single VPS, sufficient for 20-30 users, already deployed |

### Research Needed
- Database choice for user store: SQLite (simplest, single VPS) vs Postgres (more robust for concurrent multi-tenant reads)
- Google Auth integration with existing token-based auth
- Profit-share tracking schema design

---

## Data Model

### Entities

| Entity | Key Fields | Relationships |
|--------|-----------|---------------|
| User | id, email, google_id, tastytrade_oauth_token, slack_user_id, onboarded_at | has many Positions, has many PnLRecords |
| Position | id, user_id, ticker, side, quantity, entry_price, entry_date, status | belongs to User |
| PnLRecord | id, user_id, quarter, gross_pnl, fee_pct, fee_amount | belongs to User |
| TickerConfig | ticker, signal_spec, gt_mandate, sleeve, alloc_pct | shared across all users (same strategy) |
| RegimeState | ticker, current_signal, last_switch_date, switches_ytd | per-ticker, shared |
| AuditLog | id, timestamp, event_type, user_id, details, hmac_signature | belongs to User (nullable for system events) |

### Notes
- All users run the same strategy with the same parameters — no per-user config divergence
- TastyTrade OAuth tokens must be encrypted at rest
- RegimeState is global (one signal per ticker, all users see same regime)
- Position tracking is per-user (each user's TastyTrade account has different fills/prices)

---

## API Surface

### Auth Strategy
- **App login:** Google Auth (OAuth2 with CSRF state parameter) → JWT session
- **TastyTrade:** OAuth per user during onboarding (tokens stored server-side, encrypted)
- **API auth:** Token-based (existing), migrating to JWT from Google Auth

### Route Groups

| Group | Methods | Auth | Purpose |
|-------|---------|------|---------|
| /api/auth | POST | public | Login, register, Google OAuth callback |
| /api/onboarding | POST, GET | required | TastyTrade OAuth, Slack setup, account status |
| /api/portfolio | GET | required | User's positions, P&L, regime status |
| /api/regime | GET | required | Current regime state per ticker, signal details |
| /api/admin | GET, POST | admin | User management, billing, system health |
| /api/backtest | POST, GET | required | Run/view backtests (existing) |
| /api/settings | GET, PUT | admin | Per-ticker settings, strategy config (existing) |
| /ws/status | WS | required | Real-time position/regime updates (existing) |

### Internal vs External
- **Public endpoints:** /api/auth (login/register only)
- **User endpoints:** /api/portfolio, /api/regime, /api/onboarding
- **Admin endpoints:** /api/admin, /api/settings, /api/backtest

---

## Deployment Strategy

### Local Development
```bash
python scripts/start_all.py --api-only  # Backend + React dev server
```

### Production (DigitalOcean VPS)
- **Process:** systemd service (unified API + bot process)
- **Reverse proxy:** nginx → localhost:8050
- **Domain:** barracudaproductions.io (auth-gated)
- **SSL:** Let's Encrypt via certbot
- **Deploy:** `deploy.sh` (runs pytest -x -q before deploy)

### Production Concerns (from AEGIS)
- Unified service couples API and bot lifecycle (F-10-006) — consider splitting
- No auto-rollback on failed deploy (F-07-004)
- No disk space monitoring (F-07-005)
- No health check for trading bot process (F-10-007)

---

## Security Considerations

This is a financial application handling real money through brokerage APIs. Security is not optional.

- **Auth/Authz:** Google OAuth2 for app login (must include CSRF state parameter — F-04-001). JWT sessions. Admin role for operator.
- **Credential storage:** TastyTrade OAuth tokens encrypted at rest. SPY_API_KEY loaded via .env-only policy (fix F-04-003 bypass). No plain-string passwords in memory (F-04-007).
- **Input validation:** All API inputs validated via Pydantic. Parameterized queries when database is added.
- **OWASP concerns:**
  - XSS: Add Content-Security-Policy header (F-04-005)
  - CSRF: State parameter on OAuth flows
  - Secrets in logs: API keys removed from URLs (already done), WebSocket query-param auth deprecated (F-04-004)
  - Unauthenticated state leak: Gate operational endpoints (F-04-006)
- **Secrets management:** .env file, SecretStr for sensitive fields, Gitleaks pre-commit hook (F-04-009)
- **Rate limiting:** Existing on API endpoints
- **Audit trail:** HMAC-signed audit logs (fix random key fallback — F-05-002), capture order fills/rejections (F-05-001)

---

## UI/UX Needs

### Design System
React with lightweight-charts (TradingView). Existing tab-based SPA built across phases 7-32.

### Key Views / Pages

| View | Purpose | Complexity |
|------|---------|------------|
| Dashboard | Portfolio overview, regime status, 21-ticker grid | High — real-time regime data |
| Per-Ticker Detail | Signal components, regime history, position status | Medium |
| Backtest/Optimizer | Run backtests, view results, deploy settings | High — existing |
| Live Bot Settings | Per-ticker settings, kill switch, safety controls | Medium — existing |
| Admin Panel (new) | User management, P&L across accounts, system health | Medium |
| Onboarding (new) | TastyTrade OAuth, Slack setup, account creation | Low |
| Login (new) | Google Auth | Low |

### Real-Time Requirements
- WebSocket for position/regime status updates (existing)
- Slack webhooks for DM alerts (existing)

### Responsive Needs
Desktop-first. Users are traders at desks, not on mobile.

---

## Integration Points

| Integration | Type | Direction | Purpose | Auth |
|------------|------|-----------|---------|------|
| TastyTrade | REST API | Bidirectional | Order execution, position management | OAuth per user |
| Polygon.io | REST API | Inbound | Market data, options chains, OHLCV | API key |
| Slack | Webhook | Outbound | DM alerts per user (regime changes, daily status) | Webhook URL per user |
| Google Auth | OAuth2 | Inbound | App login/registration | OAuth client credentials |
| barracudaproductions.io | Reverse proxy | N/A | nginx → app, SSL termination | N/A |

### Failure Modes
- Polygon down: Circuit breaker trips, cached data used, Slack alert sent (needs F-10-002 fix)
- TastyTrade down: Orders queued, retry with backoff, operator alerted
- Slack down: Alerts queued, logged, retried (non-critical path)

---

## Phase Breakdown

### Phase 1: AEGIS Audit Remediation
- **Build:** Fix 2 CRITICALs (NameError, CI branch), ~25 HIGHs (safety state persistence, reconciliation halt, CI coverage expansion, OAuth CSRF, env policy), MEDIUM/LOW as time permits
- **Testable:** CI runs on master, kill switch survives restart, reconciliation mismatch halts trading
- **Outcome:** Foundation is stable and safe for live trading; AEGIS findings resolved

### Phase 2: GSD Gap Fill
- **Build:** Audit phases 1-32 artifacts, catalog missed/broken/misimplemented work not overwritten by later phases, fix what still matters
- **Testable:** Each gap fix has a regression test; gap report documents what was superseded vs what was fixed
- **Outcome:** Technical debt from rapid AI-driven development is cataloged and resolved

### Phase 3: CTM Per-Ticker Signal Engine
- **Build:** 16 exit-permitted tickers with per-ticker Kalman-filtered signal composites per ctm_basket_spec_v4.md. Kalman filter, Kalman Supertrend, McGinley Dynamic, FRAMA, Amihud, Yang-Zhang, Shannon Entropy, Cornish-Fisher VaR, Variance Ratio, Roll Spread, Skew. Daily cron, Slack alerts on signal changes.
- **Testable:** Each ticker's backtest matches spec OOS Calmar within 10%, switching frequency within 0.5/yr. Walk-forward + shuffle validation passes.
- **Outcome:** 21-ticker basket has independent per-ticker regime detection with validated academic signals

### Phase 4: User Database + Auth
- **Build:** User store (SQLite or Postgres), Google Auth integration, JWT session management, user model with encrypted credential fields
- **Testable:** User can register via Google, receive JWT, access protected endpoints; credentials encrypted at rest
- **Outcome:** Multi-tenant identity layer exists

### Phase 5: Onboarding Flow
- **Build:** TastyTrade OAuth flow per user, Slack user ID/webhook setup, account creation wizard, onboarding state tracking
- **Testable:** New user completes onboarding end-to-end: Google login → TastyTrade OAuth → Slack setup → dashboard access
- **Outcome:** A second user can onboard without operator intervention

### Phase 6: Multi-Tenant Isolation
- **Build:** Per-user position tracking, alert routing to correct user's Slack, tenant-scoped data queries, shared strategy with per-user execution state
- **Testable:** Two users see only their own positions; Slack alerts route to correct user; no data leakage between tenants
- **Outcome:** Multiple users can run the same strategy independently on their own TastyTrade accounts

### Phase 7: P&L Tracking + Profit-Share Billing
- **Build:** Per-user return tracking (realized P&L from TastyTrade), quarterly profit calculation, billing records, admin billing dashboard
- **Testable:** Quarterly P&L report matches manual TastyTrade account review; billing records generated for each user
- **Outcome:** Operator can invoice users based on tracked quarterly profits

### Phase 8: Production GUI Hardening
- **Build:** Auth-gate the app through barracudaproductions.io, per-user read-only dashboard (positions, regime, alerts), admin view (all users, system health, billing)
- **Testable:** Unauthenticated access redirects to login; user sees only their data; admin sees all users
- **Outcome:** Platform is ready for external users to access via the web

### Phase 9: Security Audit
- **Build:** Comprehensive security review before onboarding real users: OAuth token encryption verification, tenant isolation testing, OWASP pass, secrets scanning, penetration testing of auth flows
- **Testable:** Security review checklist passes; no credential leakage in logs/URLs; tenant isolation verified under adversarial testing
- **Outcome:** Platform is safe for users to connect their brokerage accounts

---

## Skill Loadout & Quality Gates

### Skills Used During Build

| Skill | When It Fires | Purpose |
|-------|--------------|---------|
| GSD | All phases | Phase planning, execution, verification |
| AEGIS | Phase 1 + Phase 9 | Audit remediation + pre-launch security audit |
| TDD | Phase 3 especially | Signal engine must match validated OOS metrics |
| Security Review | Phases 4-6, 9 | Auth, credential storage, tenant isolation |

### Quality Gates

| Gate | Threshold | When |
|------|-----------|------|
| Test coverage | 80%+ across `src/` | Each phase |
| AEGIS findings | 0 CRITICAL, 0 HIGH | Phase 1 completion |
| Signal validation | OOS Calmar within 10% of spec | Phase 3 |
| Security scan | Pass (no HIGH+ findings) | Phase 9 (before user onboarding) |
| Tenant isolation | No cross-user data leakage | Phase 6 |

---

## Design Decisions

1. **Single VPS deployment:** 20-30 users max doesn't justify Kubernetes or multi-region. VPS + nginx + systemd is sufficient and operationally simple.
2. **Shared strategy, per-user execution:** All users run the same signals and parameters. Per-user state is only positions and P&L. This dramatically simplifies multi-tenancy.
3. **Read-only user dashboard:** Users observe, they don't configure. Reduces UI complexity and prevents users from breaking their own strategy.
4. **Slack as the action layer:** All actionable signals go through Slack DMs. The web dashboard is for monitoring, not decision-making.
5. **Manual retirement account switching:** No API exists for Chase 401k or Acorns allocation changes. Bot sends the signal, user makes the call.
6. **CTM signal engine separate from SPY v3:** Per ctm_basket_spec_v4.md — completely separate system. SPY v3 governs retirement accounts only. CTM basket governs brokerage account.
7. **Quarterly profit-share billing:** Simple model — track realized P&L per user per quarter, operator invoices manually (or lightweight automation later).
8. **Google Auth for app login:** Future-proof for multi-tenant. TastyTrade OAuth is separate (brokerage connection, not app identity).

---

## Open Questions

1. **SQLite vs Postgres for user store?** SQLite is simpler for single VPS but Postgres handles concurrent writes better. Need to decide before Phase 4.
2. **Profit-share calculation method:** Net realized P&L only? Include unrealized? After fees? Need to define the formula before Phase 7.
3. **Billing automation:** Manual invoicing via Stripe/PayPal, or build lightweight in-app billing? Depends on user count trajectory.
4. **CLAUDE.md accuracy:** AEGIS flagged that CLAUDE.md describes a Dash GUI that doesn't exist (it's React). Need to update before any new AI-driven development.
5. **Scheduler decomposition timing:** AEGIS identifies the scheduler as the most dangerous file (1,417 lines, 22 functions, 10 subsystem imports). Should this be tackled in Phase 1 (AEGIS remediation) or deferred to Phase 2 (gap fill)?

---

## Existing Assets

This is not a greenfield project. Substantial work exists:

- **49,000+ lines** of Python + React across 730+ commits
- **32 GSD phases** completed (v1.0 shipped 2026-03-27, v2.0 2026-04-03, v3.0 in progress)
- **AEGIS audit** completed with ~95 findings (2 CRITICAL, ~25 HIGH)
- **CTM basket spec v4** with 200,000+ backtests across 10 research rounds, 16 per-ticker signal specs
- **H8 architecture** validated (8,296 configs, Calmar 1.221)
- **Live TastyTrade execution** operational for SPY puts and CTM basket
- **React frontend** with tab-based SPA, backtester UI, optimizer, live bot settings
- **VPS deployment** on DigitalOcean with systemd + nginx

### Key Artifacts
- `.planning/ROADMAP.md` — Full phase history
- `.planning/ctm_basket_spec_v4.md` — Per-ticker signal specifications
- `.planning/regime_switch_spec_v3.md` — Binary regime signal reference
- `.planning/spy_bot_implementation_report.md` — H8 architecture details
- `.aegis/report/AEGIS-REPORT.md` — Full audit findings

---

## Next Actions

- [ ] `/gsd:execute-phase` Phase 1 — Start with P0 AEGIS fixes (NameError, CI branch, perf_config)
- [ ] Update CLAUDE.md to reflect actual architecture (React, not Dash)
- [ ] Decide SQLite vs Postgres before Phase 4

---

## References

- `.planning/ctm_basket_spec_v4.md` — Per-ticker signal engine spec
- `.planning/regime_switch_spec_v3.md` — Binary regime signal spec
- `.planning/spy_bot_implementation_report.md` — H8 architecture
- `.aegis/report/AEGIS-REPORT.md` — Audit findings
- `.planning/ROADMAP.md` — Complete phase history (phases 1-32)

---

*Last updated: 2026-04-09*

---
**Graduated:** 2026-04-09
**Location:** `apps/spy-trading-platform/`
**README:** `apps/spy-trading-platform/README.md`
