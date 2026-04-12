---
name: v8→v9 upgrade — v8 used synthetic data, v9 uses real OHLCV
description: v8 was invalid (synthetic H/L). v9 (real yfinance OHLCV) implemented and validated 17/17 tickers in Phase 3.3. Active spec is ctm_basket_spec_v9.md.
type: project
originSessionId: 4f6c6564-7e2d-44c6-bdef-a43cf776569c
---
v8 signal spec was INVALID — used synthetic High/Low from Close. Replaced by v9 (real yfinance OHLCV, ~60M evaluations). Phase 3.3 implemented v9 and validated 17/17 tickers with 0% DD divergence.

**Why:** Research AI confirmed v8 synthesized H/L from Close. v9 re-ran with real OHLCV.

**How to apply:** Active spec is `.planning/ctm_basket_spec_v9.md`. CSV reference data per ticker in `.planning/*.csv`. The v8 spec is superseded — do not use.
