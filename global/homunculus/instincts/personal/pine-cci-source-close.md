---
id: pine-cci-source-close
trigger: "when computing CCI or porting Pine Script indicators"
confidence: 0.9
domain: "trading"
source: "parity-testing"
created: "2026-02-10"
---

# Pine Script CCI Uses Close, Not Typical Price

## Action
Pine Script's `ta.cci(close, n)` uses CLOSE as source, NOT the typical price `(H+L+C)/3`. Mean deviation uses population divisor (N), not sample (N-1). Zero mean deviation returns NaN. These three together are required for parity within 0.001 tolerance.

## Evidence
- Blocker caught during Phase 3 audit — CCI values were off by ~15% with typical price
- After switching to close: 2601/2601 bars within 0.001 tolerance against TradingView export
- Also: TT BTC "CCI14" is actually CCI(332) — Pine Script comment is wrong
