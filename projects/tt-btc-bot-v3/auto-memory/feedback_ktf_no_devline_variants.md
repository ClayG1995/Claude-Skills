---
name: KTF does not use LDC/SDC or variants
description: Long KTF and Short KTF do NOT use LDC, SDC, LDCC, SDCC, LDE, SDE or any dev line variants -- those are MA-based. KTF may use OTHER MAs directly.
type: feedback
originSessionId: 5c3d69e3-e760-45b5-9592-ca7651559dce
---
KTF (Kalman Trend Filter) does NOT use dev line features: LDC, SDC, LDCC, SDCC, LDE, SDE, ld_chart, sd_chart, or any Kalman/ratio/hysteresis variants of these.

**Why:** Dev lines (Long/Short Deviation Enter/Close/Chart) are all based on moving averages. The creator uses custom everything -- the KTF is a separate mechanism. Previous autoresearch iterations found dev-line Kalman features as top predictors, but these are PROXIES correlated with the real KTF input, not the actual mechanism.

**How to apply:** When searching for KTF features, EXCLUDE all columns containing lde, ldc, ldcc, sde, sdc, sdcc, ld_chart, sd_chart. Search space should focus on:
- Kalman on price (various gains)
- Kalman on CCI (various periods: 3, 14, 20, 50, 70, 333)
- Kalman on various MAs (SMA, EMA, Hull, DEMA, TEMA, McGinley, etc.)
- Kalman on volatility (YZ, GK, RS, ATR, BBW)
- Hysteresis / state machines on any of the above
- Donchian position, CUSUM, entropy, variance ratio
- The creator may use MAs that aren't dev lines
