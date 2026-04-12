# PAUL Handoff

**Date:** 2026-04-10
**Status:** paused — milestone v2.0 complete, ready for v3.0

---

## READ THIS FIRST

You have no prior context. This document tells you everything.

**Project:** SPY Trading Platform — multi-tenant automated trading with protective SPY puts and 21-ticker CTM basket
**Core value:** Automated regime-conditional put overlays and per-ticker academic signal composites executed through TastyTrade

---

## Current State

**Version:** v2.0.0 (Multi-Tenant Platform)
**Milestone:** v2.0 COMPLETE — all 3 phases finished
**Next Milestone:** v3.0 Revenue & Production (Phases 7-9)

**Loop Position:**
```
PLAN ──▶ APPLY ──▶ UNIFY
  ✓        ✓        ✓     [Milestone complete]
```

---

## What Was Done This Session

### Phase 5 Plans 05-03 and 05-04 (Onboarding Flow completion)
- **05-03**: Per-user Slack incoming webhook linking (POST/DELETE /users/me/slack), send_to_webhook() routing primitive, OnboardingPage Step 3 active with webhook form, Account page Slack unlink
- **05-04**: First user auto-gets admin role (count()==0 check), GET /users/me/tastytrade/balance endpoint (decrypts creds, fetches NLV), Account page shows formatted balance + masked account number, CTM deployable falls back to TT balance when ledger empty

### Phase 6: Multi-Tenant Isolation (all 3 plans)
- **06-01**: _send_alert_to_all_users() routes Slack alerts to each user's personal webhook. WebSocket ConnectionManager tracks user_id per session via register_user() and send_to_user()
- **06-02**: UserTradingState SQLAlchemy model (regime, position, kill switch, dry_run per user). Per-user kill switch in POST /kill and /kill/resume. GET /users/me/trading-state endpoint
- **06-03**: _sync_trading_state_to_users() writes per-user state from scheduler. GET /live/status returns per-user state via JWT. Per-user kill switch suppresses position fields

### Git Commits
- `7198c4a` — feat(05-onboarding): Phase 5 complete
- `c161aca` — feat(06-multi-tenant): Phase 6 complete + Milestone v2.0

---

## What's In Progress

- Nothing actively in progress — milestone v2.0 fully closed

---

## What's Next

**Immediate:** Start Milestone v3.0 — Revenue & Production
- Run `/paul:milestone` or `/paul:discuss-milestone` to scope v3.0

**v3.0 Phases (from ROADMAP.md):**
- Phase 7: P&L Tracking + Profit-Share Billing
- Phase 8: Production GUI Hardening
- Phase 9: Security Audit

**Key decisions needed for v3.0:**
- Profit-share formula (net realized P&L? after fees? include unrealized?)
- Billing automation (Stripe/PayPal vs manual invoicing)
- Security audit scope (OWASP Top 10, pen testing, OAuth token review)

---

## Decisions Made This Session

| Decision | Rationale |
|----------|-----------|
| Per-user Slack incoming webhooks (not bot token) | Simplest DM routing for 20-30 users |
| First user auto-admin via count()==0 | No manual DB config needed for operator |
| CTM deployable fallback via query param | Avoids user auth context in CTM endpoints |
| TT balance fetched fresh each call (no cache) | Simple first, acceptable for small user count |
| register_user() after connect+auth | Avoids double ws.accept() issue |
| Kill switch OR's per-user with global | User killed if either is active |
| Regime data written to all users even when killed | User sees market state, position zeroed |

---

## Deferred Issues

| Issue | Origin | Effort |
|-------|--------|--------|
| scheduler.py:1318 missing `import pandas as pd` | Phase 3 | XS |
| 34 pre-existing test failures in non-CTM modules | Phase 2 | M |
| 1 pre-existing test failure: test_pltr_threshold (v5 test) | Phase 3.1 | S |
| Per-user TastyTrade execution (separate TT session per user) | Phase 6 | L |
| Per-user backtest/optimizer isolation | Phase 6 | M |
| _get_user_id_from_request duplicated in kill.py + live.py | Phase 6 | XS |

---

## Key Files

| File | Purpose |
|------|---------|
| `.paul/STATE.md` | Live project state |
| `.paul/ROADMAP.md` | Phase overview (v3.0 phases 7-9 next) |
| `.paul/PROJECT.md` | Requirements and decisions |
| `src/db/models.py` | User + UserTradingState models |
| `src/api/routes/users.py` | User profile, TT balance, trading state, Slack/TT link endpoints |
| `src/api/routes/kill.py` | Per-user + global kill switch |
| `src/api/routes/live.py` | Tenant-scoped /live/status |
| `src/api/scheduler.py` | _sync_trading_state_to_users, _send_alert_to_all_users |
| `src/api/ws/manager.py` | ConnectionManager with user_id tracking |
| `src/api/ws/feed.py` | JWT user_id extraction for WebSocket |
| `frontend/src/pages/OnboardingPage.tsx` | 3-step onboarding (Google + TT + Slack) |
| `frontend/src/pages/AccountPage.tsx` | Balance display, service linking |

---

## Resume Instructions

1. Run `/paul:resume`
2. It will read STATE.md and this handoff
3. Next action: `/paul:milestone` for v3.0 or `/paul:discuss-milestone`

---

*Handoff created: 2026-04-10*
