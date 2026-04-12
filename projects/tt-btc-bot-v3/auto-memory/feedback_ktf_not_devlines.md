---
name: KTF is NOT dev lines — completely separate mechanisms
description: User correction (2026-04-01): KTF = Kalman Trend Filter = trade blocker ONLY. Dev lines (LDC/LDCC/SDC/SDCC) = price-minus-MA deviations. They are COMPLETELY separate. Never conflate them.
type: feedback
---

KTF (Kalman Trend Filter) is ONLY a trade blocker. It blocks entries based on some unknown Kalman-derived condition.

Dev lines (LDC/LDCC/SDC/SDCC) are price-minus-MA deviations with optional Kalman smoothing on the MAs. They are NOT KTF.

**Why:** Previous descriptions said "KTF is BOTH: (1) Kalman filters on chart lines producing dev lines, AND (2) entry blocker" — this is WRONG. The Wave 26 proxy model used KF(LDE/close) velocity as an approximation but LDE (Long Deviation Enter) is a dev line metric, not KTF itself. Using dev line ratios as KTF features is a proxy/approximation, not a statement that KTF = dev lines.

**How to apply:** Never write or accept descriptions that conflate KTF with dev line computation. KTF = trade filter. Dev lines = price levels. When describing KTF features, be explicit that any dev-line-derived features are PROXY inputs for modeling KTF behavior, not the KTF mechanism itself.
