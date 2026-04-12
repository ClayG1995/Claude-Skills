---
name: RE Filters Are Closed-Source
description: JV/ST1/ST2 filters are what we're reverse-engineering — they can't be exported from CSVs
type: feedback
---

JV, ST1, ST2 filters are CLOSED-SOURCE components being reverse-engineered. They are NOT available in any CSV export. The "all filters off" GT CSV is the comparison baseline precisely because it removes those filters.

**Why:** I incorrectly suggested "need new CSV export with JV/ST1/ST2 columns" — the user corrected that these are what we're reverse-engineering, not something we can just export.

**How to apply:** When discussing entry F1 ceilings, do NOT suggest getting filter data from CSVs. The 17:1 signal density must be solved by understanding the existing indicator stack behavior, not by adding filter columns. The RE files 2 folder has some filter-specific CSVs (JV off, St1 off, St2 off) that show the EFFECT of each filter on trades, but not the filter logic itself.
