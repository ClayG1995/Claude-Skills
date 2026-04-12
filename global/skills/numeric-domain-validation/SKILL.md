# Numeric Domain Validation

## Problem

Numeric values from different domains (BTC price ~$90K, IBIT ETF price ~$55, IV 0.30 vs 0.55) get passed to functions expecting a different scale. The code runs without errors — math doesn't crash on wrong magnitudes — but produces nonsensical results. Type systems can't catch this because both are `float`. Tests pass because mocks don't validate output ranges.

## When to Read

- Passing prices between different instruments/assets
- Computing financial metrics (Greeks, IV, ratios, percentages)
- Any function that accepts a `float` price/rate/percentage parameter
- Calibrating model parameters (peaks, thresholds, targets)
- Converting between units (percentage vs fraction, calendar vs trading days)

## Invariants

1. **Sanity assertions on computed outputs**
   - Every financial computation should assert output is in valid range
   - Delta: `0.0 <= abs(delta) <= 1.0`
   - IV: `0.0 < iv < 5.0` (500% is extreme but possible)
   - Prices: `price > 0`
   - Percentages: validate whether 0-1 fraction or 0-100 scale

2. **Domain-typed parameters over raw floats**
   - Use `NewType("BtcPrice", float)` or wrapper classes to distinguish price domains
   - At minimum, parameter names must encode the domain: `ibit_price`, not `underlying_price`
   - Function signatures should be unambiguous: `evaluate(ibit_price: float)` not `evaluate(price: float)`

3. **Magnitude guards at function boundaries**
   - If a function expects IBIT price (~$30-$80), assert `10 < price < 500`
   - If a function expects BTC price (~$20K-$200K), assert `1000 < price < 1_000_000`
   - These guards catch cross-domain errors instantly

4. **Calibration constants documented with source**
   - Every magic number (IV peak 0.55, threshold 0.3) must have a comment citing its source
   - Example: `IV_PEAK = 0.55  # IBIT median IV 2024-2025, source: TastyTrade chain data`
   - Review calibration constants when the underlying instrument or market regime changes

5. **Unit consistency within a module**
   - Pick ONE convention and enforce it: fraction (0-1) OR percentage (0-100)
   - Document at module level: `# All IVs in this module are fractions (0.0 to 1.0)`
   - Convert at boundaries, not mid-computation

## Anti-Patterns

```python
# BAD: Ambiguous parameter accepts any float
def evaluate_at_bar(underlying_price: float, ...):
    d1 = (ln(S/K) + ...) / ...  # S=90000, K=55 → d1=43.6 → delta=1.0 for ALL

# GOOD: Domain-specific parameter with magnitude guard
def evaluate_at_bar(ibit_price: float, ...):
    assert 10 < ibit_price < 500, f"Expected IBIT price, got {ibit_price}"
    d1 = (ln(S/K) + ...) / ...
```

```python
# BAD: Calibration constant without source
iv_target = 0.30  # Wrong for IBIT (median is 0.55)

# GOOD: Documented calibration with source
IV_GAUSSIAN_PEAK = 0.55  # IBIT median IV Nov 2024-Feb 2026, TastyTrade chain data
IV_GAUSSIAN_SIGMA = 0.30  # Encompasses 0.25-0.85 range (1 sigma)
```

```python
# BAD: Mixed percentage conventions
iv_percentile = api.get_iv_percentile()  # Returns 0-1 fraction
display(f"IV Rank: {iv_percentile}%")    # Shows "0.45%" instead of "45%"

# GOOD: Explicit conversion at boundary
iv_percentile_frac = api.get_iv_percentile()  # 0-1 fraction
iv_percentile_pct = iv_percentile_frac * 100   # 0-100 for display
```

```python
# BAD: Time convention mismatch
theta_daily = theta / 252   # Trading days
T = dte / 365               # Calendar days — inconsistent!

# GOOD: Consistent time convention
CALENDAR_DAYS_PER_YEAR = 365
T = dte / CALENDAR_DAYS_PER_YEAR
theta_daily = theta / CALENDAR_DAYS_PER_YEAR  # Same convention
```

## Checklist

- [ ] All financial computations have output range assertions
- [ ] Price parameters encode their domain in the name (btc_price, ibit_price, NOT price)
- [ ] Magnitude guards at function entry points for price/rate/percentage params
- [ ] Calibration constants cite their source and instrument
- [ ] Percentage vs fraction convention documented per module
- [ ] Time convention (calendar vs trading days) consistent within each formula
- [ ] Tests validate output ranges, not just "no exception thrown"

## Real-World Failures (from this project)

1. **BTC price as IBIT underlying**: BTC price (~$90K) passed to Black-Scholes expecting IBIT (~$55). Produced d1≈43.6, delta=1.0 for ALL calls, delta=0.0 for ALL puts. Delta filter (0.20-0.80) rejected every contract. **Zero options trades generated.**

2. **IV Gaussian peak miscalibration**: Peak set to 0.30 but IBIT median IV is 0.55. Penalized all normal IBIT options. Scoring function technically correct but systematically wrong.

3. **TastyTrade IV percentile**: Returns 0-1 fraction. Code displayed raw value without `*100`. Users saw "IV Rank: 0.45" instead of "45%".

4. **DTE calculation**: `int(dte)` truncated fractional days. `round(dte)` correct because weekends affect calendar day counting.

5. **Mixed theta convention**: Theta computed with 252 trading days, T computed with 365 calendar days, in the same formula.
