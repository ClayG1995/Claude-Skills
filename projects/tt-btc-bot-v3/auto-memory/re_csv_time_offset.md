---
name: RE CSV Time Offset
description: RE Pine CSVs are UTC, GT CSVs need +8h offset. Chart data unix timestamps are timezone-agnostic. Session filter always active.
type: project
---

**CORRECTED Wave 22 (2026-03-23):** Previous assumption that RE trades are UTC-8 was WRONG.

**Verified mapping:**
- RE trade timestamps: **UTC** (RE "08:00" = unix 08:00 UTC, confirmed via price matching)
- GT trade timestamps: **UTC-8 display** (GT "00:00" for same bar → needs +8h → 08:00 UTC)
- Chart data (both RE and GT): Unix timestamps, timezone-agnostic (direct match)

**Why:** TradingView export uses exchange timezone for GT. RE-33+ uses UTC.

**How to apply:**
- When matching RE trades to GT trades: leave RE as-is, offset GT +8h
- Chart data merges on unix timestamp directly (no offset needed)
- Session filter is a HARD ARCHITECTURAL CONSTRAINT — even "all filters off" respects it
- GT "all-filters-off" trades have entries at display hours 8 and 16 only (0 entries at display hour 0)
