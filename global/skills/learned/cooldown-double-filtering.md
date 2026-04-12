# Cooldown Double-Filtering Anti-Pattern

**Extracted:** 2026-04-11
**Context:** Adding regime cooldown on top of DSP-filtered signals

## Problem
A 126-day regime cooldown was applied on top of v7/v8 signals that already have built-in smoothing (DSP Butterworth/Chebyshev/Kalman filters + asymmetric state machines). The result: 563/564 days NON_BULLISH, 1 day BULLISH — the cooldown prevented virtually all regime transitions because the signal's own smoothing created occasional brief interruptions that reset the cooldown counter.

## Solution
Check if the signal already has built-in smoothing before adding external cooldowns:
- **DSP-filtered signals (KST, SM)**: Already smoothed — set cooldown to 0
- **Raw vote-of-N signals (old H8)**: May need cooldown to prevent whipsaw
- **State machines**: Have asymmetric exit/entry multipliers — no cooldown needed

```python
# v8 signals have built-in DSP smoothing — no additional cooldown
regime_cooldown_days: int = 0

# Old H8 vote-of-3 might need cooldown (if you ever go back to it)
# regime_cooldown_days: int = 21  # much less than 126
```

## When to Use
- When configuring regime backtester cooldown parameters
- When signals produce unexpected all-BULLISH or all-NON_BULLISH results
- When adding any post-processing filter to already-filtered signals
- **Diagnostic**: if regime distribution is >99% one way, check for cooldown blocking transitions
