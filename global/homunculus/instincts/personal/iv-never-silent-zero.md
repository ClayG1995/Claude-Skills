---
id: iv-never-silent-zero
trigger: "when working on implied volatility, options pricing, or BS model inputs"
confidence: 0.95
domain: "trading"
source: "session-observation"
created: "2026-03-01"
---

# IV Must Never Silently Return 0

## Action
Implied volatility (IV) must NEVER silently return 0. If live IV is unavailable:
1. First try: DXLink streaming or Polygon/Massive historical IV
2. Fallback: HV30 (30-day historical volatility) as a reasonable proxy
3. Last resort: Log a clear warning and use a documented default (e.g., 0.50 for BTC)
4. Any 0 IV will produce incorrect Black-Scholes prices and mislead the entire options engine

## Evidence
- v2.2 known bug: IV is currently always returning 0 for all IBIT evaluations
- Clay spec 2026-03-01: "IV must be pulled from live market data (DXLink or Polygon/Massive) or estimated. Until live IV is available, use a fallback (e.g., HV30 or a reasonable default) but NEVER silently return 0."
- This pattern also applies to: ML options score (currently returning 0 for all IBIT evals — different but same root: broken pipeline not surfaced as error)
