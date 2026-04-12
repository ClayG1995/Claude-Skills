---
name: RE V4 Wave 25 Results (2026-03-23)
description: Wave 25 composite projected 0.52-0.56. KTF disabled (46.7% false-block). calc_on_order_fills fix. CCI3>0 long gate. Short set_1 profit DEBUNKED (from_price ratchet). RE-37 written.
type: project
---

**Wave 25: RE-36 vs GT FO (11 agents + 1 synthesis)**

Composite projected: **~0.52-0.56** (0.395-0.410 entry F1 + ~0.98 stop_score)
- Entry F1 projected: 0.395-0.410 (RE-35 was 0.373, RE-36 regressed to 0.268)
- Max loss: -8.16% (RE-36) → ~-4.19% (RE-37, matching GT)
- RE-37 trades: ~420-450 projected (RE-36 had 270, RE-35 had 498, GT FO has 392)

**RE-37 fixes (3 targeted):**
1. `calc_on_order_fills = true` — SF75: enables same-bar stop fills. 9 gap-through trades fixed. GT has 21 same-bar stops, RE had 0.
2. KTF disabled (`useKtf = false`) — D185: LDE Kalman can't separate FO from blocked. 46.7% false-block eliminated.
3. CCI3 > 0 long gate added — SF76: 100% hard gate on signal bar (254/254 GT FO). Removes ~56 false long entries.

**New debunked (D184-D185):**
- D184: Short set_1 profit-based trigger (~13%). 10/23 trades have NEGATIVE profit at activation. Real mechanism = from_price ratchet event (25/25 = 100%).
- D185: LDE (close-LDC) as sufficient KTF input. FO and blocked entries overlap in LDE space. 38% of FO trades are "Kalman-created" (don't exist in AKO).

**New structural findings (SF75-SF79):**
- SF75: calc_on_order_fills required for same-bar stop fills
- SF76: CCI3 > 0 = 100% hard gate for longs on signal bar (corrects omission)
- SF77: Same-bar flip is #1 structural entry gap (GT 9.7%, RE 0.7%)
- SF78: RE has 3 exit signals vs GT's 19. 62% of GT exits use missing mechanisms (LDCC 46.2%, ATR trailing 11.7%, flips 4.1%)
- SF79: Short set_1 = from_price ratchet event, NOT profit-based (replaces SF70)

**Other key findings:**
- CCI3 is momentum confirmation (72.4% at ±100 saturation), not pullback
- RE entry signals are 85% false (signal formula needs rework)
- 30-33% "mystery misses" with no apparent block reason
- Cascade self-corrects in 2.4 trades — fix exits, not cascading
- +8h GT FO timezone CONFIRMED correct (186/392 exact fill-price matches)
- H_vel_sde KTF rule (k0=0.30, k1=0.30) cuts false-block to 16.6% — viable for future

**Why:** RE-36 regressed catastrophically due to KTF vel threshold 25.6 firing on 74.4% of bars. Three targeted fixes should exceed RE-35 baseline.

**How to apply:** Load RE-37 in TradingView, export CSVs, run Wave 26 to validate. Focus Wave 26 on exit mechanisms (LDCC, ATR trailing, flips).
