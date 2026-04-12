# Detecting State Machines in Reverse Engineering

**Extracted:** 2026-02-10
**Context:** Reverse engineering formulas from time-series data (indicators, trading systems, sensors)

## Problem

You're reverse engineering a formula from data and achieve **good but not perfect fit** (R²=0.99-0.995, MAE is acceptable but has systematic residuals). Simple continuous formula seems close but misses something.

**Example**: Tried `stop = entry - N*ATR`, got R²=0.9992 with $600-700 MAE, but couldn't improve further with corrections or optimization.

## Detection Signals

### 1. High Percentage of Flat/Locked Values
- **Check**: `(values[i] == values[i-1]).sum() / len(values)`
- **Threshold**: >60% flat = likely locked behavior
- **Example**: Active stops were 80-92% flat (same value for consecutive bars)

### 2. Values Cluster at Specific Levels
- **Check**: Plot histogram of values or `value - smooth_trend`
- **Pattern**: Multiple distinct clusters, not smooth distribution
- **Example**: ATR multiples clustered at 0.32x, 1.82x, 2.97x (3 states)

### 3. "Violations" of Expected Behavior
- **Check**: Values that move "wrong way" (e.g., trailing stop moves away from price)
- **Reframe**: These aren't errors—they're **state transitions**
- **Example**: 65 "ratcheting violations" were actually Normal → Tight protective reversions

### 4. Systematic Residuals, Not Random Noise
- **Check**: `residuals.autocorr()` or plot residuals over time
- **Pattern**: Structured error patterns (shifts, steps) rather than white noise
- **Test**: Correlation tests reject randomness (p < 0.001)

### 5. Negative Error-Time Correlation
- **Check**: `np.corrcoef(abs_errors, bars_since_last_change)`
- **Pattern**: Errors DECREASE over time = value was locked after initial calculation
- **Example**: bars_in_state correlation = -0.31 to -0.36

## Solution: State Machine Classification

### Step 1: Identify States
```python
# Calculate "distance from reference" metric
distance = np.abs(values - reference) / scale_factor

# Try clustering
from sklearn.cluster import KMeans
states = KMeans(n_clusters=3).fit_predict(distance.reshape(-1, 1))

# Or use threshold-based
states = np.digitize(distance, bins=[threshold1, threshold2])
```

### Step 2: Measure Flat Periods
```python
# Calculate % flat bars within each state
for state in [1, 2, 3]:
    mask = states == state
    values_in_state = values[mask]

    flat_bars = (np.diff(values_in_state) == 0).sum()
    flat_pct = flat_bars / len(values_in_state) * 100

    if flat_pct > 80:
        print(f"State {state}: LOCKED (stops recalculated at entry only)")
    elif flat_pct > 50:
        print(f"State {state}: MOSTLY LOCKED (occasional ratchets)")
    else:
        print(f"State {state}: DYNAMIC (recalculates every bar)")
```

### Step 3: Derive State-Specific Formulas
```python
# For each state, fit formula independently
for state in [1, 2, 3]:
    mask = states == state

    # Identify state ENTRY bars (value just changed)
    is_entry = np.zeros(len(mask), dtype=bool)
    state_values = values[mask]
    for i in range(1, len(state_values)):
        if state_values[i] != state_values[i-1]:
            is_entry[i] = True

    # Fit formula at entry bars only (continuation is just locked)
    entry_mask = mask & is_entry
    formula = fit_formula(values[entry_mask], features[entry_mask])

    print(f"State {state}: {formula}, R²={r2}, {flat_pct:.1f}% flat")
```

### Step 4: Identify Transition Rules
```python
# Find state transitions
transitions = []
for i in range(1, len(states)):
    if states[i] != states[i-1]:
        transitions.append({
            'bar': i,
            'from_state': states[i-1],
            'to_state': states[i],
            'close_change_pct': (close[i] - close[i-1]) / close[i-1] * 100,
            'atr_change_pct': (atr[i] - atr[i-1]) / atr[i-1] * 100,
            # ... other features
        })

# Decision tree to derive IF conditions
from sklearn.tree import DecisionTreeClassifier
X = features_at_transitions
y = transition_types
clf = DecisionTreeClassifier(max_depth=3).fit(X, y)
# Export tree as IF statements
```

## When to Use

Trigger this pattern when:
- ✅ **R² = 0.99-0.995** (good but not excellent)
- ✅ **Flat values > 60%** consecutive bars unchanged
- ✅ **Systematic residuals** (not random noise)
- ✅ **Value clusters** at distinct levels
- ✅ **"Wrong way" movements** that seem like violations

Don't use for:
- ❌ Random noise (R² < 0.95)
- ❌ Smooth continuous trends (no flat periods)
- ❌ Data with known continuous formula

## Results

**Before (continuous formula)**:
- R² = 0.9992 (99.92%)
- MAE = $600-700
- Can't explain "violations"

**After (state machine)**:
- R² = 0.9996-0.999999 (99.96-99.999%)
- MAE = $10-$496 per state
- Explains all behavior (locked periods, transitions, reversions)

## Advanced Pattern: Multi-Level Event Funnel

When reverse engineering entry/signal logic, you may discover that a single observable **event** (fires frequently) is NOT the same as the **signal** (fires rarely). The gap is an unknown filter.

**Example**: CCI3 crosses ±50 threshold fires 1580 times across a dataset. Only 111 of those (7%) become actual trade entries. The event is detectable and formulaic; the filter is hidden.

**Workflow**:
1. Nail the event formula first (get 99%+ match on event detection)
2. Then investigate what separates the 7% that fire from the 93% that don't
3. The filter is a separate mechanism — do NOT try to solve both simultaneously

**Anti-pattern**: Adjusting the event formula to produce fewer signals (trying to get it to output 111 instead of 1580). This destroys the event's integrity and makes the filter invisible.

## Advanced Pattern: ABCD Multi-State Machine (Named States)

For complex stop loss / position management systems, states may have semantic names (A/B/C/D) where:
- State depends on HISTORY (e.g., "was ever above LDCC") + CURRENT condition
- Same price condition means different things depending on history

**Example** — Long stop 4-state machine:
| State | History Condition | Current Condition | Stop Formula |
|-------|-------------------|-------------------|--------------|
| A | Never crossed above LDCC | close >= LDC | set_0 |
| B | Never crossed above LDCC | close < LDC | set_1 |
| C | Was above LDCC (armed) | close >= LDCC | set_0 |
| D | Was above LDCC (armed) | close < LDCC | set_1 |

**Key insight**: "Arming" is a latching one-way condition (`once armed, stays armed until position ends`). Once a price crosses a threshold, the system permanently changes which branch it uses — even if price reverts. This is impossible to detect with pure current-state analysis.

**Detection**: Run correlation between current value and history-based flags. If adding a history bit dramatically improves fit (e.g., bal_acc 0.0 → 0.68), you have an armed/latched state.

## Real-World Applications

- Financial indicators with regime changes (trend/range/volatile)
- Trading systems with conditional logic (stop ratcheting, trailing stops)
- Sensor data with operational modes (idle/active/alarm)
- Control systems with state-dependent behavior
- Any algorithm with IF statements internally
- Event detection in signal processing (event fires ≠ signal output)

## Key Insight

> "Like trying to draw a staircase with a curved line"

Fitting continuous functions to discrete state machines is mathematically impossible to perfect. The 0.001-0.08% remaining error after state machine classification often comes from:
- Timing differences (end-of-bar vs intrabar)
- Internal precision/rounding
- Data source limitations

**R² = 0.9995-0.99999 is typically the practical limit** for CSV-based reverse engineering.
