---
name: KTF is asymmetric — different inputs for longs vs shorts (Wave 26)
description: KTF mechanism is UNKNOWN for both directions. Wave 26 proxy used KF(LDE/close) vel for longs (F1=0.817) but LDE is a dev line ratio -- this is a proxy approximation, NOT the confirmed KTF mechanism. Short model unknown, CCI3 debunked.
type: project
---

**KTF ASYMMETRIC RULE (Wave 26, ktf-compound-features agent):**

**IMPORTANT: KTF is NOT dev lines. KTF = Kalman Trend Filter = trade blocker ONLY.**
Dev lines (LDC/LDCC/SDC/SDCC) are price-minus-MA deviations. Completely separate.

Long blocking PROXY (Wave 26): KF(LDE/close).velocity < 0.010
- This is a PROXY model using dev line ratios as features, NOT the actual KTF mechanism
- Kalman gains: k0=0.30, k1=0.20
- F1=0.817, Precision=0.834, Recall=0.800
- Temporal CV: F1=0.78-0.87 across 5 folds (very stable)
- Feature importance: KF_LDE_norm_vel = 0.647 (dominant)

Short blocking: mechanism UNKNOWN
- Previous CCI3-based model is DEBUNKED (D-15: CCI3 is pullback entry ONLY)
- Must discover from non-CCI3 features via multi-hypothesis search

Combined (Wave 26 proxy): Overall F1=0.857, P=0.840, R=0.874

**CAVEAT:** 38% of GT FO trades are Kalman-created (no AKO match). These pollute blocking labels. True F1 may differ in Pine.

**KTF is NOT a simple gate — it's a trade-pattern transformer:**
- Only 21.4% of AKO trades appear in FO unchanged
- KTF blocks 678 but creates 207 new trades
- Pure gate models cap at ~62% recall

**How to apply:** Both long and short KTF mechanisms need discovery. The Wave 26 proxy for longs is a starting point for feature exploration but is NOT confirmed as the actual mechanism.
