---
description: Quantitative analysis for trading strategies, signals, backtesting, and risk management. Inspired by Renaissance Technologies and Citadel methodologies.
---

# Quant Command

This command invokes the **quant** agent for quantitative trading analysis.

## Arguments

$ARGUMENTS

## What This Command Does

1. **Strategy Analysis** - Evaluate trading strategies for statistical validity
2. **Signal Research** - Analyze signals for edge and robustness
3. **Backtesting Review** - Audit backtests for biases (look-ahead, survivorship, overfitting)
4. **Risk Assessment** - Evaluate position sizing, drawdown control, stress scenarios
5. **Alpha Research** - Identify market inefficiencies and quantify edge
6. **Performance Attribution** - Decompose returns into factors and alpha

## When to Use

Use `/quant` when:
- Evaluating a new trading signal or indicator
- Reviewing backtest results for statistical validity
- Designing position sizing or risk management rules
- Analyzing strategy performance attribution
- Checking for overfitting or data snooping
- Researching quantitative methodologies

## Example Usage

```
/quant analyze the TT CCI indicator for look-ahead bias

/quant review this backtest for statistical significance

/quant design position sizing using Kelly criterion for 55% win rate

/quant decompose strategy returns into momentum, volatility, and trend factors

/quant stress test this strategy against flash crash and bear market scenarios
```

## Project-Specific Knowledge (TT-BTC-BOT V3)

The quant agent has built-in knowledge of:
- **342-bar warmup requirement** (non-negotiable)
- **Stop loss formulas** (4% long, 4.5% short, ATR-based with ratcheting)
- **ATR calculation** (must use Wilder's RMA, not SMA)
- **Filter votes** ("bull", "bear", "neutral" strings only)
- **8H timeframe** considerations (~1,095 candles/year)
- **TastyTrade SDK** integration patterns

## Statistical Rigor

The agent enforces these minimum thresholds:

| Metric | Minimum | Gold Standard |
|--------|---------|---------------|
| t-statistic | > 2.0 | > 3.0 |
| Sharpe Ratio | > 1.0 | > 2.0 |
| Win Rate | > 52% | > 55% |
| Sample Size | > 100 trades | > 500 trades |
| Out-of-Sample Degradation | < 30% | < 15% |

## Red Flags (Auto-Reject)

The agent will reject strategies with:
- Sharpe > 3 without explanation
- Sharp out-of-sample performance degradation
- "It just works" without economic rationale
- Profitable only with zero transaction costs
- Survivorship bias in testing

## Important Disclaimers

**This agent provides educational and research content only.** Outputs are NOT:
- Financial advice
- Investment recommendations
- Guaranteed returns

Trading involves substantial risk of loss. Always consult licensed professionals.

## Related Commands

- `/plan` - Plan implementation before coding
- `/tdd` - Test-driven development for strategy code
- `/code-review` - Review implemented strategy code

## Related Agent

This command invokes the `quant` agent located at:
`~/.claude/agents/quant.md`

---

## Execution

Spawn the **quant** agent with the user's arguments to perform the requested analysis. Apply rigorous statistical methodology and be skeptical of overfitting. Always provide quantitative assessments, not vague opinions.
