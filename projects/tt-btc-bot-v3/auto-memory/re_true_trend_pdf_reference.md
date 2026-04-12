---
name: True Trend PDF is authoritative reference for CCI3/CCI70 RE
description: 1st-Pullback-Entries.pdf is the creator's own True Trend strategy doc. MUST be read before any CCI3 or CCI70 reverse-engineering work. Contains formula specs, pullback mechanism, and entry rules.
type: reference
---

**MANDATORY REFERENCE: `Reverse-engineering-files/1st-Pullback-Entries.pdf`**

This PDF is by Jordan Linsey (Conquer Trading and Investing) — the creator of the True Trend indicator. It is the authoritative source for how Entry CCI and True Trend CCI work.

**When to read:** ANY time CCI3 (Entry CCI) or CCI70 (True Trend CCI) is being reverse-engineered, debugged, or modified. ALL agents doing CCI-related work MUST reference this PDF.

**Key specs from PDF:**
- Indicator: "True Trend (Conquer Trading & Investing) 3 70" — period 3 (Entry CCI) and period 70 (TT CCI)
- Both are CCI-based (Commodity Channel Index)
- Entry CCI is MORE SENSITIVE than TT CCI (oscillates faster, shorter period)
- Entry CCI "pulls back like a rubber band from the zero line" = pullback timing mechanism
- "Watch for pullbacks from the 0 line +/- 80%" = 80% threshold for pullback detection
- Two-step entry: TT CCI confirms trend direction → Entry CCI pullback toward zero → entry signal
- Indicator outputs 3 values (from screenshot): e.g. -39.140, +95.928, -19.928
- Pullback examples show entries AFTER CCI3 reverses toward zero from extreme, NOT on directional sign

**Why:** Our RE CCI3 formula has 0.12 correlation with GT Entry CCI (SF85). The PDF provides the ground truth for what the formula SHOULD do. Without referencing it, agents will waste time testing wrong hypotheses.
