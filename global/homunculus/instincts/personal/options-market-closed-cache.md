---
id: options-market-closed-cache
trigger: "when working on options engine, BS scoring, or any market data API call"
confidence: 0.9
domain: "trading"
source: "session-observation"
created: "2026-03-01"
---

# Options Engine: Market Closed → Last Good Cache with Banner

## Action
All market data API calls (options chain, IV, BS scoring inputs) must handle the market-closed case (weekends, holidays, after-hours) by:
1. Returning last known-good cached data
2. Setting `is_cached=true` and `cached_from=<ISO timestamp>` on the response
3. Frontend renders a prominent banner: "Markets closed — showing data from [DATE]"
4. Never returning an error or silent zeros when the real cause is market closure

## Evidence
- v2.2 known bug: BS Scoring page breaks on weekends/holidays instead of degrading gracefully
- Clay spec 2026-03-01: "Expected behavior is for code to use last good metric when markets are closed, with a banner that says markets are closed, page shows *date* info"
- Pattern applies to: BS Scoring API, options chain fetch, IV calculation, any DXLink/Polygon call
