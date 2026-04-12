---
name: RE V4 Wave 22 Results (2026-03-23)
description: Wave 22 composite 0.4572 (up from 0.3072). Stop fills 100% correct. LDC-based set transitions discovered. Short set_1 still 0%. RE-34 written.
type: project
---

**Wave 22: RE-33 vs GT all-filters-off**

Composite: **0.4572** (0.80 * 0.332 entry_F1 + 0.20 * 0.958 stop_score)
- Entry F1: 0.332 (32.1% match, up from 30.5%)
- Stop score: 0.958 (excellent)
- RE trades: 368, GT trades: 392
- Max loss: RE -10.68% vs GT -4.83% (gap-throughs, not formula errors)

**Key discoveries:**
1. Stop fills 100% correct (309 exact + 14 gap-throughs at bar open)
2. LDCC arming WRONG (51.6%) — LDC arming = 93.5% (SF58)
3. Short set_1 still 0/29 — completely broken (SDCC mechanism not implemented)
4. RE timezone is UTC, GT needs +8h (corrects prior assumption)
5. LDCC/SDCC dev-line exits missing (RE=0, GT=22)

**RE-34 fixes:** LDC-based long set transitions, SDCC short mechanism, initial state inheritance.

**Why:** Continued iteration toward GT parity. Stop execution solved; set transitions are the next ceiling.

**How to apply:** Load RE-34 in TradingView, export CSVs, run Wave 23 to validate.
