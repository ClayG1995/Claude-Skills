---
name: RE Pine Scripts Use Incrementing RE-N Version Numbers
description: Pine scripts are versioned as RE-N.pine (RE-24, RE-25, etc.), NOT "current". Each iteration increments N. Trades CSVs match: RE-N trades.csv. Skills should rename accordingly.
type: feedback
---

RE Pine scripts follow incrementing version numbers: `CTM 2.X v4 RE-{N}.pine`

**Why:** User keeps version history. Each iteration produces a new RE-N.pine file. The trades CSV is saved as `CTM_RE_v4_INDEX_BTCUSD_RE-{N} trades.csv`. "current" is not a valid name.

**How to apply:**
- First Pine from our RE was saved as RE-24 (user already exported RE-24 trades.csv)
- Next iteration = RE-25, then RE-26, etc.
- Audit+synth agent must rename the output file to the next RE-N
- Check existing files to find the latest N, then increment
- File pattern: `CTM 2.X v4 RE-{N}.pine` (matches RE-23 naming)
- Trades pattern: `CTM_RE_v4_INDEX_BTCUSD_RE-{N} trades.csv`
