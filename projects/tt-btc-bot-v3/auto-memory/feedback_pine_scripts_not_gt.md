---
name: Pine scripts are user-written RE attempts, NOT ground truth
description: The Pine scripts in Reverse-engineering-files/ are the user's own RE attempts. They are NOT the creator's source code.
type: feedback
---

The Pine scripts in `Reverse-engineering-files/` are what the USER wrote as reverse-engineering attempts. They are NOT the ground truth creator's Pine scripts.

**Why:** Agents suggested "read the Pine scripts to find the entry logic" — this is circular since those scripts ARE the RE attempt, not the source.

**How to apply:** Never treat Pine scripts in Reverse-engineering-files/ as ground truth. The GT comes from CSV exports of the CREATOR's strategy running in TradingView. The only authoritative sources are: GT CSVs, creator statements (CREATOR_SOURCE_OF_TRUTH.md), and user confirmations (USER_STATED_GT.md).
