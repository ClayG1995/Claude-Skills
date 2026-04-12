---
name: RE V4 Wave 26 Results (2026-03-24)
description: Wave 26 composite RE-37=0.5112. Asymmetric KTF F1=0.857. LDCC exit fully RE'd (71.3%). ATR=25 not 14. CCI3 gate removed (D186). Long stop gap=TV artifact. RE-38 written, projected 0.62-0.68.
type: project
---

**Wave 26: RE-37 vs GT FO (12 agents + 1 synthesis)**

RE-37 actual composite: **0.5112** (Entry F1=0.4149, Stop=0.8965)
RE-38 projected: **~0.62-0.68**

**RE-38 fixes (6 changes):**
1. Asymmetric KTF re-enabled (Long: KF(LDE/close) vel<0.010, Short: KF(CCI3) pos>-92)
2. CCI3 directional gates REMOVED (D186 confirmed by data: 31.1% GT longs have CCI3<0)
3. ATR period 14→25 (SF84: 108/127 fresh bars match ATR(25,1.6) exactly)
4. LDCC exit confirmed (SF83: set_1 armed by close<LDCC, stop=from_price*0.994, 71.3% of long exits)
5. Flip entry deferral (SF82: defer long after short stop exit, prevents 21 entry-at-HIGH trades)
6. Flip mechanism kept as-is (works correctly, RE has 71 flips vs GT 38)

**New debunked (D186-D187):**
- D186: CCI3 directional gate — user corrected + data confirms entries on both sides of zero
- D187: H_vel_sde as KTF proxy — every k0/k1 worse than baseline, k1 has ZERO effect

**New structural findings (SF80-SF86):**
- SF80: Asymmetric KTF inputs (LDE/close vel for longs F1=0.817, CCI3 pos for shorts F1=0.903)
- SF81: KTF = trade FRAGMENTATION (148/149 Kalman-created during AKO positions, LDCC exits=50%)
- SF82: Long stop gap = calc_on_order_fills flip cascade (entry at bar HIGH, only 2 trades)
- SF83: LDCC exit = close<LDCC arms set_1 stop at from_price*0.994 (133/133 exits = 100%)
- SF84: ATR period = 25 not 14 (108/127 fresh bars exact match)
- SF85: RE CCI3 formula WRONG (0.12 correlation with GT Entry CCI)
- SF86: GT flips at bar OPEN never HIGH; RE flips TOO MUCH (71 vs 38)

**Key discoveries:**
- KTF is NOT a gate — it's a devline TRANSFORMER (only 21.4% of AKO trades survive unchanged)
- KTF creates 207 new trades while blocking 678 — net P&L improvement +221pp
- After user filters, KTF-created trades are BEST subset (WR=53.4%, avg P&L=+4.43%)
- CCI3 is #1 DT entry feature (45-57% importance), bars_since_flat #2 (24%)
- Entry F1 ceiling ~0.33 with single-bar features — suggests state-dependent formula
- 67% of GT short exits involve ATR/trailing (dominant short exit mechanism)
- GT exit signals encode subsystem: [direction] [subsystem] [exit_type]

**Why:** RE-37 had KTF disabled, wrong CCI3 gates, wrong ATR period. Six targeted fixes should push composite past 0.60.

**How to apply:** Load RE-38 in TradingView, export CSVs, run Wave 27. Focus on CCI3 formula discovery and KTF validation.
