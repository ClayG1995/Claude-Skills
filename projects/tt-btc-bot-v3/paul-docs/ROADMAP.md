# Roadmap: tt-btc-bot-remediation

## Overview

v0.1 closed AEGIS findings (complete). v0.2 addresses production-observed ML/persistence/logging bugs from the first VPS deployment.

## Milestones

### v0.1 AEGIS Remediation — COMPLETE (2026-04-11)
4 of 4 phases complete. See PROJECT.md and STATE.md for commit history.

### v0.2 Post-Launch Reliability & Observability — COMPLETE (2026-04-12)

**Status:** Complete
**Phases:** 1 of 1 complete

| Phase | Name | Plans | Status | Completed |
|-------|------|-------|--------|-----------|
| 1 | ML/Persistence/Logging Reliability | 3 | Complete | 2026-04-12 |

## Phase Details

### v0.2 Phase 1: ML / Persistence / Logging Reliability — COMPLETE

**Goal:** Fix production-observed defects in ML retraining, state persistence, and error visibility so claude-code sessions can diagnose failures without shell access to the VPS.

**Plans:**
- [x] 01-01: ML retrain + fallback selection fix — sample-count floor (1000), retrain throttle (60min), deterministic fallback ranking, `last_retrain_time` surfaced (commit be3f668)
- [x] 01-02: Persistence hardening — atomic `.bak` quarantine + corruption detection + startup health check in /health (commit 63096fd)
- [x] 01-03: Error log aggregator — `errors.log` with `xN` dedup + `warn-expanded.log` verbatim, gzip rotation, 14-day retention (commit a8b125b)

**Deploy:** All 3 plans merged + pushed 2026-04-12. VPS deploy pending flat position via `scripts/deploy.sh`.

### v0.3 Frontend / Load-time Performance — Planning

**Status:** Planning
**Phases:** 1 of 1

| Phase | Name | Plans | Status |
|-------|------|-------|--------|
| 02 | Frontend Performance | 3 | Planning |

**Phase 02: Frontend Performance**
User-reported pain (2026-04-12): ML Health, BS Scoring, Trade Log, Equity, Chart pages feel extremely slow on navigation. No response caching, no client-side cache persistence, full WS snapshot per connect, no route-level bundle splitting.

**Plans:**
- [ ] 02-01: Backend content-hash ETag + 304 on 5 hot GETs; warm caches on startup + bar boundary
- [ ] 02-02: TanStack Query with IndexedDB persistence + hover-prefetch + per-page `useQuery` migration
- [ ] 02-03: Slim WS snapshot + JSON-Patch diff broadcasts + route-level code splitting

**Targets:**
- Warm page-change TTI < 200ms
- Cold-load TTI < 1.5s on all non-chart routes
- Initial JS bundle ≤ 350 KB gzipped (from ~600+)
- WS snapshot ≤ 8 KB (from ≥ 50 KB)

---
*Roadmap: v0.1 complete 2026-04-11 | v0.2 complete 2026-04-12 | v0.3 opened 2026-04-12*
