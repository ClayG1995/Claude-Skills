---
name: Kalman Trend Filter Discovery
description: CTM v4 has a SEPARATE Kalman Trend Filter (not LDC/SDC KF) that blocks 54% of trades — independently toggleable for longs/shorts. 5 differential CSVs available.
type: project
---

## Kalman Trend Filter — NEW STRUCTURAL FINDING (2026-03-22, Wave 9)

**What**: CTM v4 settings show "Long: Use Kalman Trend Filter" and "Short: Use Kalman Trend Filter" as SEPARATE toggleable filters, independent from JV/ST1/ST2. Screenshot evidence: `Reverse-engineering-files/kalman filter description.jpg`

**Why this matters**: The Kalman filter blocks ~470/862 trades (54%) — MORE than JV+ST1+ST2 combined. It's the single biggest trade blocker in the system. Our "17:1 signal noise ratio" was largely caused by NOT modeling this filter.

**Relationship to other components**:
- **True Trend filter** = CCI3/70/333 (already known, the CCI entry signals)
- **Kalman Trend Filter** = SEPARATE mechanism, unknown implementation
- **Volume Trend Filter** = may also be referenced (from screenshot description text)
- LDC/SDC Kalman filters = smoothing for deviation lines (different purpose)

**How to apply**:
- This is the #1 priority for Wave 10 — highest-impact unknown
- 5 differential CSVs available for analysis:
  1. `CTM_2.X_v4_BTC_(8h)_INDEX_BTCUSD GT all filters off all kalman off trades.csv` — everything off (862 trades)
  2. `CTM_2.X_v4_BTC_(8h)_INDEX_BTCUSD GT all filters off trades.csv` — filters off, Kalman ON (392 trades)
  3. `GT trades JV St1 St2 on - Kalman long and short off.csv` — KF OFF, other filters ON
  4. `GT trades St1 St2 on - Kalman long and short and JV off.csv` — KF + JV OFF
  5. `GT trades JV St2 on - Kalman long and short and St1 off.csv` — KF + ST1 OFF
  6. `GT trades JV St1 on - Kalman long and short and St2 off.csv` — KF + ST2 OFF
- Compare CSV #1 vs #2 to identify exactly which 470 trades the KF blocks
- The KF likely uses Kalman-smoothed indicator (price spread? velocity? acceleration?) as entry gate
- Pine spec Section 1.4: "Kalman filter -- Applied to underlying moving averages that produce the deviation band lines. Turning off the Kalman reverts MAs to raw base formulas."
- BUT the settings toggle is SEPARATE from dev line Kalman — it's a trade filter
