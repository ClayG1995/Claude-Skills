---
name: User Trading Context
description: User runs retail-scale SPY protective put strategy on TastyTrade, manages equity manually
type: user
---

- Runs a protective put insurance strategy on SPY (puts only, not full portfolio)
- Retail scale: <$100K portfolio, 1-5 contracts
- Broker: TastyTrade (credentials in .env)
- Data source: Polygon.io paid tier
- Deployment: Windows 11 dev → Linux VPS for optimization/live trading
- Values correctness over speed — won't go live until backtest output is validated
- Wants FastAPI for headless VPS operation
- Has a reference codebase (tt-btc-bot v3) with battle-tested patterns to adapt
