---
id: bo-two-layer-scoring
trigger: "when working on Bayesian optimizer scoring, backtest metrics, or strategy evaluation"
confidence: 0.95
domain: "trading"
source: "session-observation"
created: "2026-03-01"
---

# BO Scoring: Two-Layer Architecture (Gates + DSR/PSR Composite)

## Action
Bayesian Optimizer scoring must use a two-layer architecture per BO_COMPOSITE_SCORING_SPEC_v2.md:

**Layer 1: Hard Gates (binary kill → score=0.0)**
- min_trades < 8 → kill
- max_drawdown_pct > 40% → kill
- profit_factor < 1.05 → kill
- PSR < 0.70 → kill

**Layer 2: Weighted Geometric Mean**
Weights: deflated_sortino=0.35, net_return=0.20, exposure=0.20, skew=0.10, expectancy=0.10, duration=0.05

Key functions: `probabilistic_sortino()`, `deflated_sortino()` (López de Prado DSR/PSR)
- BO loop must maintain `all_trial_sortinos` array for deflation
- Each trial's score is contextual — depends on # of prior trials

Remove from dropdown: Sharpe, Calmar, Win Rate %, Net Profit USD
Add: "Composite (Momentum)"

## Evidence
- Spec: `Reverse-engineering-files/BO_COMPOSITE_SCORING_SPEC_v2.md`
- Sources: López de Prado (Advances in Financial Machine Learning), AQR TSMOM research, Moskowitz et al. 2012
- Old single-metric scoring caused sniper strategies (2 trades, 35% return during 175% runup)
