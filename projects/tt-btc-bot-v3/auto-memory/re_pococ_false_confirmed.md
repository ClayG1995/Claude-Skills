---
name: GT strategy settings — POCOC=false, bar_magnifier=true, calc_on_order_fills=false (RE-40 CORRECTED)
description: GT uses process_orders_on_close=FALSE, use_bar_magnifier=TRUE, calc_on_order_fills=FALSE, calc_on_every_tick=TRUE. Previous SF94 claiming POCOC=true was WRONG. Entries fill at next bar OPEN. Pre-place stops on signal bar to ensure active from fill bar.
type: project
---

**GT Strategy Settings (user confirmed 2026-03-25):**
- `calc_on_every_tick = true`
- `use_bar_magnifier = true` (user has Premium)
- `calc_on_order_fills = false`
- `process_orders_on_close = false`

**SF94 OVERTURNED:** Previous memory said POCOC=true (confirmed from settings page). User now clarifies GT uses POCOC=false with bar_magnifier=true. Entries fill at **next bar's OPEN**, not current bar's close.

**Stop Pre-placement Fix (RE-40):**
With POCOC=false + calc_on_order_fills=false, stops placed via strategy.exit() on bar N+1 aren't active until bar N+2. The fill bar (N+1) is unprotected.

Fix: place `strategy.exit(stop=close*hardPct)` on the SAME bar as `strategy.entry()`. Both are pending together. When entry fills at next bar's open, stop is immediately active. Stop updated to exact entry price on next bar via justEnteredLong.

This fixed the 10.68% max loss gap-through on trade #28 (2017-03-10).

**Why:** Without pre-placement, a gap-through on the fill bar bypasses the stop entirely.
**How to apply:** Always pair strategy.entry() with strategy.exit(stop=close*hardPct) on the same bar.
