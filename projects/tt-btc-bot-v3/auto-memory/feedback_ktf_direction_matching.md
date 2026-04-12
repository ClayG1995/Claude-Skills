---
name: KTF features must match direction
description: Long KTF uses long-side indicators ONLY (LDE/LDC/LDCC). Short KTF uses short-side ONLY (SDE/SDC/SDCC). Never cross directions.
type: feedback
---

Long KTF blocks LONG entries -- its input must be long-side indicators (LDE, LDC, LDCC, long dev lines). Short KTF blocks SHORT entries -- its input must be short-side indicators (SDE, SDC, SDCC, short dev lines).

SDC = SMA(393) + SMMA(85) with filters applied -- it's a short-direction indicator. It may be a dual MA component but it is 100% NOT an input to Long KTF.

**Why:** User corrected when an ML tree found SDE as the primary split for Long KTF -- it was a spurious in-sample correlation, not the real mechanism. The 81.16% CV result was INVALID because of this.

**How to apply:** When building KTF feature sets, EXCLUDE cross-direction dev line features. Long KTF candidates: lde, ldc, ldcc, lde_ratio, ldc_ratio, ldcc_ratio + general features (CCI, ATR, momentum, close, Kalman states on long-side ratios). Short KTF candidates: sde, sdc, sdcc + general features. General features (CCI70, close, momentum, kurtosis, bar-derived) are OK for both since they're direction-neutral.
