---
name: RE V4 Wave 27 Results (2026-03-24)
description: Wave 27 composite RE-38=0.3930 (regression from 0.5112 due to KTF over-blocking). CCI3 formula CORRECT (timezone bug). True Trend fully RE'd F1>=0.979. ST1=dominant filter. POCOC/lookahead bugs found. RE-39 written.
type: project
---

**Wave 27: RE-38 vs GT FO (12 agents + 1 synthesis)**

RE-38 actual composite: **0.3930** (regression from RE-37's 0.5112)
- Entry F1: 0.2669 (P=0.4710, R=0.1862)
- Stop Score: 0.8974
- 155 trades (144L/11S) vs GT FO 392 (254L/138S)
- Regression entirely caused by KTF over-blocking

**RE-39 fixes (8 changes):**
1. calc_on_order_fills=false (was true — caused real lookahead bias on flips, SF93)
2. process_orders_on_close=true (was false — POCOC bug, GT uses true, SF94)
3. use_bar_magnifier=false (not needed without calc_on_order_fills)
4. KTF short threshold: -92→-65 (unblocks 11→53 shorts)
5. KTF long threshold: 0.010→0.006 (unblocks 149→224 longs)
6. StochRSI K/D 1-bar lookahead fix: all comparisons use [1] shift (SF90)
7. ST1 blocking added: RSI(16)>SMA(RSI(16),14) for shorts F1=0.761, D<50 for longs F1=0.667
8. Pullback rewritten: fixed ±50 threshold cross-detection F1≥0.979

Projected composite: **0.58-0.69** (with KTF fixes + ST1)

**Major discoveries:**
- D188: SF85 OVERTURNED — CCI3 formula was CORRECT all along. 0.12 correlation was timezone bug.
- SF87: CCI3 = clamp(CCI(close,3), -100, +100). Source=close, pop divisor, standard CCI.
- SF88: True Trend fully RE'd — pullback ±50 cross-detection, bullish/bearish cross F1=1.000
- SF89: ST1 = trend-following filter. Short: RSI(16)>SMA(RSI(16),14). Long: D<50.
- SF90: RE-38 K/D has 1-bar lookahead bug (GT[t]=RE[t+1])
- SF91: JV cannot be reconstructed (F1≤0.50). Deferred.
- SF92: ST2 blocks 43 longs, opaque, low priority. Deferred.
- SF93: calc_on_order_fills causes real lookahead bias on flip trades
- SF94: POCOC should be true (RE-38 had false)
- D189: Pullback threshold ±80 from PDF → actual is ±50 on clamped scale

**Filter attribution (from differential analysis):**
- ST1: 270 exclusive blocks (70% of filter work) — #1 priority
- JV: 34 marginal blocks, F1≤0.50 — deferred
- ST2: 36 marginal blocks, opaque — deferred
- All-ON improves: WR 34.5%→51.3%, avg P&L +0.87%→+4.60%

**GT Column Identity Map (100% verified):**
- Entry CCI = clamp(CCI(close,3), -100, +100)
- Trend CCI = CCI(close, 70)
- Regime CCI = CCI(close, 333) — mislabeled "CCI 14"
- Long Pullback = CCI3[1]>50 AND CCI3<=50 AND CCI70>0
- Short Pullback = CCI3[1]<-50 AND CCI3>=-50 AND CCI70<0
- Bullish Cross = CCI70 CrossUp(0), Bearish Cross = CCI70 CrossDown(0)

**TZ correction (from JV agent):**
- AKO + differential CSVs: already UTC (no offset needed)
- FO + ALL_ON CSVs: need +8h offset

**Why:** RE-38 KTF thresholds from W26 were trained on noisy AKO→FO labels (38% Kalman-created). POCOC and calc_on_order_fills were wrong. ST1 was missing.

**How to apply:** Load RE-39 in TradingView, export CSVs, run Wave 28.
