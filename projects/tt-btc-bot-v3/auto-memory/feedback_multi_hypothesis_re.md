---
name: RE agents must test multiple hypotheses simultaneously
description: When reverse-engineering formulas (LDC/SDC/PySR etc), agents should test multiple creator-stated hypotheses in parallel, not sequentially
type: feedback
---

When RE'ing formulas like LDC, SDC, or running PySR, agents should test MULTIPLE hypotheses at once — not go down a single path.

**Why:** 31 waves of oscillation in Phase 37 were partly caused by agents pursuing one hypothesis at a time, discarding alternatives too early. Hey_you has described how the strategy functions and is built — those statements should generate parallel test tracks. Testing one formula variant at a time wastes iterations when PySR or grid search can evaluate many simultaneously.

**How to apply:**
- Before starting any formula RE, gather ALL creator-stated clues about that subsystem from CREATOR_SOURCE_OF_TRUTH.md
- Generate multiple candidate formulas/hypotheses from those clues
- Test them in parallel (PySR can evaluate many functional forms; grid search can sweep parameter spaces)
- Compare results across hypotheses before committing to one path
- This applies to LDC formula discovery, SDC bear Kalman, KTF gate model, JV proxy, ST1/ST2 mechanisms
