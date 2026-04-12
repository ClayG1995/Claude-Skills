---
name: RE V4 Wave 24 Results (2026-03-23)
description: Wave 24 composite 0.4761 (stricter scoring). KTF gate fixed (OR long, AND short). Set_1 delay added. CCI3=100% signal-bar gate. CCI70 NOT a gate. Short set_1 INVERTED. RE-36 written.
type: project
---

**Wave 24: RE-35 vs GT all-filters-off (stricter scoring)**

Composite: **0.4761** (0.80 * 0.3730 entry_F1 + 0.20 * 0.8885 stop_score)
- Entry F1 (direction-matched): 0.3730 (P=0.333, R=0.424)
- Entry F1 (no direction match): 0.3888 (comparable to W23's 0.3931)
- Stop score (blended): 0.8885 (set_acc=0.795, formula=1.0, fills=0.956)
- RE trades: 498, GT trades: 392 (over-trading by 106)

**Key discoveries (5 debunked D179-183, 8 structural SF66-73):**

KTF:
1. DevKF proxy broken (F1=0.086, AUC=0.54 = random) — D180
2. KTF AND+zero blocks 4%, target 50-60% — D182
3. Long KTF = OR gate (pos<-13237 OR vel<25.6) — SF69
4. Short KTF = AND gate (pos>-3171 AND vel>-80.4) — SF69
5. LDE (#1 DT feature) suggests KTF input = close-LDC, not close-SMA393 — SF74 (in synthesis)
6. 862→392 differential CONFOUNDED (also disables LDC/SDC KF) — D183
7. St2 is LONG-ONLY blocker. JV is short-biased — SF72

True Trend:
8. CCI3 = 100% hard gate on SIGNAL BAR (pullback timing mechanism) — SF66
9. CCI70 = soft bias (~75%), NOT gate — SF67
10. CCI333 < 0 = 98.6% short gate; close<SMA393 = 100% short gate — SF68
11. 5-bar confirmation DEBUNKED — D179
12. Bullish/Bearish Cross = exact CCI70 zero-cross markers — SF67

Stops:
13. Set_1 on entry bar → -11% max loss (10/17 large losses) — SF71
14. Gap-through fills at bar open instead of stop price (5/17) — SF71
15. Short set_1 INVERTED: GT tightens on profit, RE on loss — SF70
16. Short 4-state machine does NOT exist — D181

Timezone:
17. FO timestamps UTC-8 (+8h), KO timestamps UTC (+0h) — SF85 (in synthesis)

**RE-36 fixes:** KTF asymmetric gate, set_1 entry-bar delay (barsInPosition>=1), 59 total outputs.

**Why:** Stricter scoring methodology. KTF was catastrophically wrong (4% vs 50-60%). Major True Trend insights.

**How to apply:** Load RE-36 in TradingView, export CSVs, run Wave 25 to validate.
