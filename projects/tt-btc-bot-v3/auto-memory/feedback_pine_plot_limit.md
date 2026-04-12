---
name: Pine Script plot limit must stay under 64
description: TradingView has hard limit of 64 outputs (plots + plotchar + plotshape + bgcolor + hline + fill + strategy calls). RE scripts must stay under this.
type: feedback
---

TradingView rejects Pine scripts with 64+ total outputs. Count ALL of: plot, plotshape, plotchar, bgcolor, plotarrow, hline, fill, AND strategy.entry/exit/close/order calls.

**Why:** RE-34 was rejected at 65 outputs. Strategy calls count toward the limit, not just plot statements.

**How to apply:**
- Before writing any RE Pine script, count total outputs (grep for all plot-like + strategy calls)
- Target: keep under 55 plots to leave room for strategy calls (~10)
- When adding new diagnostic plots, remove an equal number of low-value ones
- Lowest-value diagnostics to cut first: KTF velocities, lockout flags, flip blocked flags, ldcc/sdcc exit flags
- Keep: set_1 states, armed states, stop levels, position states, entry/exit signals (these drive analysis)
