---
name: RE V4 Wave 23 Results (2026-03-23)
description: Wave 23 composite 0.5079 (up from 0.4572). Dual-path set transition confirmed (0.847). Short SDCC validated (0→0.684). RE-34 LDC-only regressed longs. RE-35 written.
type: project
---

**Wave 23: RE-34 vs GT all-filters-off**

Composite: **0.5079** (0.80 * 0.3931 entry_F1 + 0.20 * 0.9670 stop_score)
- Entry F1: 0.3931 (up from 0.332, +18.4%)
- Stop score: 0.9670 (up from 0.958)
- RE trades: 417, GT trades: 392 (over-trading by 25)
- Long F1: 0.4618, Short F1: 0.2667 (shorts are bottleneck)
- Max loss: RE -11.18% vs GT -4.83%

**Key discoveries:**
1. RE-34 LDC-only REGRESSED long set_1 (0.6943→0.5822) — D177
2. Dual-path confirmed (user insight): LDCC if armed, LDC if never armed — 0.847 bal_acc — D178
3. Short SDCC fix VALIDATED (0.0000→0.6840) — KEEP
4. 'ma' label = close < LDCC on exit bar (coincidental, not causal) — SF62
5. ldc_ldcc_spread is #1 set predictor (57.7% DT importance) — SF63
6. Short exits: 13 types vs 6 for longs, ATR trailing primary (33.3%) — SF64/SF65
7. LDCC dev-line close exit identified (10 GT trades) — added to RE-35
8. Revert requires overshoot: close >= LDCC * 1.025 (or +$900)

**RE-35 fixes:** Dual-path long set (LDCC if armed, LDC fallback), LDCC direct exit, SDCC short kept. 53 plots.

**Why:** Major set transition insight. Entry F1 improving but shorts need independent work.

**How to apply:** Load RE-35 in TradingView, export CSVs, run Wave 24 to validate dual-path.
