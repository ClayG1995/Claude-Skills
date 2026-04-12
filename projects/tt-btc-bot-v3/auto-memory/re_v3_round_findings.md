---
name: RE V3 Round Findings
description: Round 3 reverse-engineering investigation results — entry signals, pending mechanism, filter blocking, SDC status
type: project
---

V3 round of RE investigations completed 2026-03-21. 5 executor agents + 3 auditors ran in parallel.

**Why:** Closing +155k% vs +234k% gap requires solving entry, pending, filter, and SDC subsystems.

**How to apply:** Use these findings as baseline for V4 round. Don't re-investigate solved areas.

## CRITICAL: LDC "SOLVED" WAS FALSE POSITIVE
- V3 agent read Pine RE-23 (a previous RE attempt, NOT GT source)
- Reproduced our own RE code and got MAE=$0.00 against itself
- GT is CLOSED SOURCE — we have NO access to the real Pine code
- LDC remains unsolved. Best legitimate MAE is $82 (from V2 with GT KF values)
- ALL Pine scripts in Reverse-engineering-files/ are RE attempts, NOT GT

## Source Hierarchy (from user, non-negotiable)
1. **Spec.md** = most current reference
2. **Discord chats** (Jordan, Hey_you) = from creators, 100% true
3. **CSVs**: INDEX_BTC only (NOT BITSTAMP). GT/ground truth labeled = real data. Others = RE attempts.
4. **Pine scripts** = NOT GT, previous RE attempts (reference/ideas only)

## Entry Signals (entry_v3_results.md)
- Per-signal-type XGB/RF/GB models trained on 6 signal types
- Best: cci70_cross long XGB F1=0.50, P=0.46, R=0.65 (67% over all-bar F1=0.30)
- Signal hierarchy: cci70_cross > dev_cross > raw_entry > pullback > cci333_cross
- Short signals universally weak (F1<0.10 for cci70/cci333/bullbear)
- Top features: lde_pos(0.277), rsi(0.079), lde_val(0.064), stoch_k(0.051)
- AUDIT FLAG: MATCH_TOLERANCE=1 inflates labels (174→522 long). Need tolerance=0 comparison.

## Pending Entry Mechanism (pending_v3_results.md)
- dev_enter is a continuous GATE (binary flag, active ~45% of bars), NOT a discrete signal
- Gate covers 98.3% of long entries at window=1
- Two-path hypothesis: Path A (73%) = signal → pending → LDE>0 AND CCI3>0 → enter; Path B (27%) = gate-only
- Combined all signals @w=8: long=0.983, short=0.977
- bc_cross == cci70_cross (identical signals, same CCI70 indicator)

## Filter Blocking (filter_v3_results.md)
- All filters produce single-bar blocks (no hysteresis/cooldown)
- JV: 42 blocks (10L/32S), K=38 vs allowed=68 (massive gap), CCI70=-37 vs +34
- ST1: 83 blocks (50L/33S), K/D slightly lower, atr_ratio higher when blocking
- ST2: 26 blocks (26L/0S), CCI333=+115 vs -4 (strong bull → blocks longs)
- K/D values DIFFER between all-on and filter-off CSVs (filter state influences StochRSI calc)
- HMM 2-state models: JV F1=0.46, ST1 F1=0.51, ST2 F1=0.00

## SDC (sdc_v3_results.md)
- UNSOLVED. No improvement over V2 (MAE=$437, 285 clamped bars vs GT's 778)
- 8 approaches tried: blend sweep, various seeds, asymmetric IIR, multi-phase init
- Core problem: IIR decays too fast after bull→bear transition
- 29 GT clamped runs: 12 at transition, 17 mid-bear (IIR recovers to SMA393)
- Clamping = natural min(IIR, SMA393), not a separate rule
- SMMA85 seed gets closest (754 clamped) but wrong bars

## Open Issues for V4
1. Temporal holdout REQUIRED (70/30 chronological split) — V3 trained on full dataset
2. SDC needs fundamentally different IIR dynamics (not coefficient tuning)
3. Filter K/D divergence needs investigation — may imply StochRSI state dependency
4. Entry tolerance=0 comparison needed alongside tolerance=1
