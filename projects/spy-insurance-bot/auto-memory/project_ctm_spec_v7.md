---
name: CTM spec upgraded to v7
description: CTM basket spec is now v7 (not v5) — DSP filters, state machines, AND/OR trees, 19 tickers
type: project
originSessionId: 6f3fc052-5048-47bd-b1ed-3069182936d9
---
CTM basket spec upgraded from v5 to v7 in Phase 3.1 (2026-04-10). Active spec is `.planning/ctm_basket_spec_v7.md`.

**Why:** v7 exhaustive ALL×ALL pair search (~50M evaluations) discovered academic indicators are critical as AND/OR gates on KST+SM pairs. 19/19 tickers beat hold.

**How to apply:** When working on CTM signals, use v7 architecture:
- DSP-filtered KST (5 filter types: BW/CH/BS/HM/K)
- Asymmetric state machines (tight exit, loose re-entry)
- AND/OR logic trees (not vote thresholds)
- Per-ticker defensive asset switching (PSLV/composite/VIX/SHV)
- 19 tickers: 16 brokerage + SPY + BTC_D + BTC_8H
