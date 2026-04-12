# López de Prado DSR/PSR Implementation Pattern

**Extracted:** 2026-03-01
**Context:** Bayesian Optimizer scoring, strategy evaluation, any backtest metric involving Sortino/Sharpe

## Problem
Raw Sortino/Sharpe from a backtest is meaningless without knowing its statistical significance. A Sortino of 3.0 from 5 trades is noise. After 1,000 BO trials, the expected maximum Sortino from pure noise is 3.26+ — your "best" result may be entirely random.

## Solution

### Probabilistic Sortino Ratio (PSR)
Answers: "What's the probability the true Sortino > 0?"
```python
from scipy.stats import norm
import numpy as np

def probabilistic_sortino(results, benchmark_sortino=0.0):
    T = results.total_trades
    sr = results.sortino_ratio
    returns = np.array(results.per_trade_returns)
    if T < 3 or np.std(returns) == 0:
        return 0.0
    standardized = (returns - np.mean(returns)) / np.std(returns)
    skew_val = float(np.mean(standardized**3))
    kurt_val = float(np.mean(standardized**4))
    se = np.sqrt((1 - skew_val * benchmark_sortino + ((kurt_val-1)/4) * benchmark_sortino**2) / (T-1))
    if se == 0:
        return 1.0 if sr > benchmark_sortino else 0.0
    return float(norm.cdf((sr - benchmark_sortino) / se))
```

### Deflated Sortino Ratio (DSR)
Answers: "What's the probability this Sortino is real, after accounting for N trials of search?"
```python
def deflated_sortino(results, all_trial_sortinos):
    N = len(all_trial_sortinos)
    if N <= 1:
        return probabilistic_sortino(results, benchmark_sortino=0.0)
    var_sr = np.var(all_trial_sortinos)
    if var_sr == 0:
        return probabilistic_sortino(results, benchmark_sortino=0.0)
    euler = 0.5772156649
    sr0 = np.sqrt(var_sr) * (
        (1 - euler) * norm.ppf(1 - 1/max(N, 2))
        + euler * norm.ppf(1 - 1/(max(N, 2) * np.e))
    )
    return probabilistic_sortino(results, benchmark_sortino=max(0, sr0))
```

### BO Loop Integration
```python
all_sortinos = []
for trial in bo_trials:
    results, trade_log = run_backtest(trial.params)
    all_sortinos.append(results.sortino_ratio)
    score = composite_score(results, trade_log, all_sortinos)
```

**Critical**: Each trial's score depends on all prior trials. Pass the full history.

## When to Use
Any time you evaluate backtest quality, compare parameter sets, or score BO trials. The PSR gate (> 0.70) should be a prerequisite before any composite score is computed.

## References
- López de Prado, *Advances in Financial Machine Learning* (2018)
- Bailey & López de Prado, "The Deflated Sharpe Ratio", *Journal of Portfolio Management* (2014)
- Full spec: `Reverse-engineering-files/BO_COMPOSITE_SCORING_SPEC_v2.md`
