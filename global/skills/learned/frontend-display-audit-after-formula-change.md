# Audit ALL Frontend Display Locations After Backend Formula Change

**Extracted:** 2026-04-11
**Context:** Backend regime formula changed from H8 (vote/kurtosis/amihud/skew) to v7/v8/v9 (compute_signal)

## Problem
After changing the regime formula on the backend (e.g., H8 vote-of-3 to v7 compute_signal), the old formula's fields (vote, kurtosis, amihud, skew) continued displaying in FIVE different frontend locations: TacticalPage, BacktestPage, LivePanel, DashboardPage, and CtmPage. Each had to be found and updated individually. Missing even one location means users see stale/wrong data.

## Solution
After ANY backend formula change, immediately grep ALL frontend files for the old field names:

```bash
# Find ALL display locations for old fields
grep -rn "vote.*\/3\|kurtosis\|amihud\|skew\|Vote:" frontend/src/ --include="*.tsx"
```

Then update every location. Common patterns:
- Signal cards: `signal.vote`, `signal.kurtosis`, `signal.amihud`, `signal.skew`
- Badge components: `RegimeBadge({ regime, vote })` → `RegimeBadge({ regime })`
- Helper components: `SignalChip`, `SignalIndicator` — may become dead code

## When to Use
- After changing any backend formula that has frontend display (regime, signals, metrics)
- After renaming API response fields
- When the user reports "it still shows the old X" after a backend change
- **Red flag**: if you only updated 1-2 files for a formula change, you probably missed locations
