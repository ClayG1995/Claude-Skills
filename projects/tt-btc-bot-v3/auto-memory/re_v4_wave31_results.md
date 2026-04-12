---
name: RE V4 Wave 31 Results
description: Wave 31 — PB inversion discovered, entry model overhauled, KTF architecture redesigned, RE-44 written
type: project
---

## Wave 31 Results (2026-03-26)

**RE-43 Composite: 0.2034** (REGRESSION from RE-42's 0.3392)
- Only 28/392 GT FO entries matched (7.1%)
- 1 short trade total (GT FO has 138)
- 119 phantom entries, 100% off-by-1-bar, exits 96% stops

### Structural Findings

**SF115: PB definition was INVERTED** — GT enters on CCI3 extreme (>=50 longs, <=-50 shorts), NOT pullback. 100% of GT FO entries confirmed. Flipping alone recovers 75.3% signal match.

**SF116: No pending/PB state machine in AKO mode** — Entry = close > LDC / close < SDC (87.5% accuracy). strategy.entry() fires continuously. CCI70 is NOT a gate (27.6% of long entries have CCI70 < 0). CCI3 extreme is a KTF filter, not entry condition.

**SF117: KTF short was permanent block** — blocked 93.3% of ALL bars. Only 1 short in 12 years.

**SF118: KTF is NOT dual MA** — single-component architectures consistently beat dual. MCC ceiling ~0.47.

**SF119: KTF short best = raw 3-bar momentum** — close/close[3] <= 0.973 (Cohen's d=1.129). Simpler and stronger than Kalman.

### Best KTF Formulas (3 agents converged)
- **Long**: KF(LDE/close, k0=0.5, k1=0.3).velocity >= 0.009 + CCI3 >= 50
- **Short**: close/close[3] <= 0.973 (momentum) + CCI3 <= -50
  - Alt: KF(CCI70, k0=0.5, k1=0.3).velocity <= -19.25

### Debunkings
- D207: "CCI3 toward zero" as entry trigger (W30) — WRONG, GT enters on extreme
- D208: Pending/PB state machine — nonexistent in GT AKO
- D209: CCI70 as entry direction gate — NOT a gate
- D210: Dual MA KTF architecture — single-component wins
- D211: CCI3 pullback entry — INVERTED, should be extreme

### RE-44 Written (898 lines, 44 plots)
- Entry: removed pending/PB, uses dev line direction + continuous entry
- KTF Long: k0=0.50, k1=0.30, vel >= 0.009, CCI3 >= 50
- KTF Short: close/close[3] <= 0.973 OR KF(CCI70) vel <= -19.25, CCI3 <= -50
- Exits: LDCC/SDCC promoted to primary via strategy.close()
- **Projected composite: 0.42-0.58 (best estimate 0.49)**

### Wave 32 Proposal
1. Validate RE-44 in TradingView (trade count, short entries)
2. LDCC exit calibration
3. KTF threshold tuning
4. Stop MAE investigation
5. Short entry recall audit
