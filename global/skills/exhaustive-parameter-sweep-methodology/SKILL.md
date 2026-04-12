# Exhaustive Parameter Sweep Methodology

**Trigger:** any task that asks "what's the best X?" where X is a parameter (threshold, period, coefficient) or combination. Reverse-engineering, hyperparameter tuning, threshold calibration, trading strategy optimization, ML feature selection.

**The invariant:** when the search space is enumerable (or reducible to one), test **every** configuration — not one per hypothesis. Single-config tests waste iterations and produce false negatives that an exhaustive sweep would have caught.

---

## Why this matters

Human intuition is bad at picking "representative" parameter values. Testing one threshold (say, CCI=70) and concluding "this doesn't work" hides the possibility that CCI=72 *does* work — a finding the sweep would have caught in the same cost as testing ten random guesses.

The extra compute of a grid sweep is almost always cheaper than the cost of a **wrong negative** that sends the project down a dead-end hypothesis branch.

---

## Search-space taxonomy

Choose the method by search-space size:

| Space size | Method | Example |
|------------|--------|---------|
| ≤ 10,000 configs | **Full grid** — test every one | 20×20 k₀ × k₁ sweep; 10×10×10 threshold triplet |
| 10,000 – 10⁶ configs | **Randomized grid** — log-uniform sample N points + grid-refine around top-3 | 60-feature subset selection, hyperparameter tuning |
| 10⁶ – 10⁹ configs | **Decision tree / random forest** — let the tree pick promising regions | Feature-subset from 200 candidates |
| > 10⁹ configs or continuous | **Bayesian optimization** (Optuna TPE, scikit-optimize) | Strategy-parameter optimization with 20+ dims |
| > 10⁹ configs + expensive eval | **Bayesian + early stopping / hyperband** | Training-hour-per-config cases |

**Rule:** never hand-pick 5 values from a larger space and call it "tested." Either it's a full grid (every value), a sampled grid (random sample with declared N), or a model-guided search. Not "I tried a few."

---

## Non-negotiable invariants

### 1. Declare the sweep shape before running

Every sweep report states upfront:

> Sweep: CCI period ∈ {3, 5, 7, ..., 333} (step 2, N=166) × threshold ∈ {-100, -90, ..., +100} (step 10, N=21) = **3,486 configs**.

This makes skipped regions visible. A reader can challenge the sweep shape before wasting compute.

### 2. Report top-N, not just the best

Reporting only the winner hides multi-modal landscapes. If the top-5 all cluster at one corner, that's a robust finding. If the top-5 are scattered across the space, the search hasn't converged.

```markdown
## Sweep results (top 5)
| Rank | CCI period | Threshold | F1    |
|------|------------|-----------|-------|
| 1    | 70         | -55       | 0.842 |
| 2    | 68         | -57       | 0.840 |
| 3    | 72         | -53       | 0.839 |
| 4    | 70         | -53       | 0.836 |
| 5    | 68         | -55       | 0.835 |
```

Top-5 clustering at (CCI≈70, thr≈-55) → robust. Top-5 scattered → underspecified metric or too-small sweep.

### 3. Granularity per parameter type

- **Integer periods (CCI, SMA):** step 1 for narrow range (3–30), step 2 for wider (30–100), step 5–10 beyond.
- **Thresholds (CCI crosses, RSI levels):** step 1–5.
- **Ratios (stop multipliers, Kalman gains):** step 0.01 for [0.9, 1.1]; step 0.05 otherwise.
- **Probabilities / weights:** step 0.05 for [0, 1]; log-uniform sample beyond.

### 4. Cross-validate each config to reject overfits

A sweep without CV picks the config that memorized the training set. Always:

```python
for config in configs:
    cv_scores = time_series_cv(config, n_splits=5)
    results[config] = (cv_scores.mean(), cv_scores.std())
# Rank by mean - k*std to penalize unstable configs
```

### 5. Persist the full sweep output — never just the winner

The other 3,485 results are the evidence. Save as TSV/Parquet. Future you (or the next agent) may need to know "did we test CCI=50?"

---

## Anti-patterns

1. **"I tested CCI=70 and it didn't work"** — untestable claim; was the whole space tested, or one point?
2. **"The best config is X"** (no top-N, no variance) — can't assess robustness.
3. **Sweeping one parameter at a time** when parameters interact — misses joint optima. Always joint grid for interacting params.
4. **Sweeping without CV** on noisy data — the sweep finds noise, not signal.
5. **Too-coarse grid** — step 10 on a threshold that has a sharp transition at 70 → 75 vs 65 might both look suboptimal.
6. **Reporting "0.842" without confidence interval** on finite-sample metrics — the difference between 1st and 10th place may be noise.

---

## Cost calibration

A reasonable upper bound: sweep cost should be ≤ 10× the cost of a single "best guess" test. If a full grid takes 100× a single test, switch to decision-tree or Bayesian. Declare the chosen method in the report.

---

## Origin

Derived from `projects/tt-btc-bot-v3/auto-memory/feedback_exhaustive_grid_search.md` after explicit user correction on reverse-engineering sessions. The user's framing: *"are the RE agents using grid searches, DT searches, etc.?"* — the answer must always be yes, with the method matched to space size.
