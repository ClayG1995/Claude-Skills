# Percentage vs Fraction Convention at API Boundaries

**Extracted:** 2026-04-08
**Context:** Any API that passes numeric values between frontend and backend where the unit could be percentage or fraction

## Problem
Frontend sends `otm_pct_target: 10.0` (meaning 10%), backend model expects `lt=1.0` (fraction: 0.10). Frontend sends `target_premium_allocation_pct: 5.0` (5%), backend `InsuranceConfig` stores it as `target_premium_pct: 5.0` and divides by 100 internally. Regime metrics returned as percentages (15.2%) but frontend multiplies by 100 again (1520%).

Three separate bugs from the same root cause: no convention for whether `_pct` means "already a percentage" or "fraction that needs *100".

## Solution
Establish and enforce a convention:

```
RULE: All fields ending in `_pct` are HUMAN-READABLE PERCENTAGES.
  - 5.0 means 5%, not 0.05
  - Frontend displays as-is, no multiplication
  - Backend divides by 100 when doing math: `value / 100.0`

RULE: All fields ending in `_frac` are DECIMAL FRACTIONS.  
  - 0.05 means 5%
  - Backend uses directly in math
  - Frontend multiplies by 100 for display

RULE: API boundaries convert explicitly.
  - Pydantic model docstrings state the unit
  - Field validators enforce ranges matching the unit
  - `ge=0.1, le=20.0` for percentages, `gt=0, lt=1.0` for fractions
```

## When to Use
- Adding new numeric fields to Pydantic models
- Building frontend forms that send numbers to the backend
- Displaying backend metrics on the frontend
- Any field name containing `pct`, `percent`, `ratio`, `fraction`, `alloc`
