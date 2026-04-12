# Simple-Model Validation as Trust Recovery

**Extracted:** 2026-04-12
**Context:** When a multi-layer system deviates from a specification and the
operator has lost trust, the fastest path to triage is to bypass the layers
and evaluate the spec's reference model directly on the same inputs.

## Problem

A complex production system (here: CTM v12 regime backtester with put overlay,
10x allocation multiplier, regime cooldown, BSM mark-to-market) is producing
numbers that diverge from a specification document (v12 spec §1 Final Signal
Table). The operator sees multiple tickers deviating (NVDA worse than B&H,
AMZN same as B&H, TSLA much worse, CEG 95% bearish) and is losing trust in
the upstream component (the signal implementation).

You can't tell from the symptom whether:
- the signal implementation is wrong
- the backtest portfolio model is wrong
- the data layer is wrong
- all three

Debugging each layer in isolation takes hours. The operator needs a trust
anchor NOW.

## Solution

Implement the spec's **simple reference model verbatim** in a standalone
harness that:

1. Loads the same real-data inputs (not mocked, not re-generated)
2. Applies the minimal portfolio/composition formula from the spec
   (here: `where(signal > 0, equity_ret, defense_ret)` with $1,000 start)
3. Evaluates the same metrics the spec publishes (Calmar, Max DD, Exposure,
   Sw/yr, OOS dollar value)
4. Reports per-component (per-ticker, per-metric) matches and deviations

**If the simple model matches the spec:** the upstream component (signal,
data) is correct; all deviation lives in the layered transformations on top.
Focus debugging there.

**If the simple model deviates:** the upstream component has a real bug.
Fix it before investigating the layers.

## Example

Session transcript excerpt:

```python
# 30-line standalone harness — bypasses the complex regime backtester entirely
for ticker, spec_dollar in V12_SPEC_OOS_DOLLAR_TARGETS.items():
    ohlcv = load_real_data(ticker, min_start="2015-01-01")
    sig = compute_signal(ticker, ohlcv)             # the component under trust review
    defense_ret = build_defense_ret(ticker, ohlcv)  # per spec §3.6
    eq_ret = ohlcv["close"].pct_change().fillna(0)

    # Drop warmup per spec §4
    post = slice(WARMUP_BARS, None)
    sig, eq_ret, def_ret = sig[post], eq_ret[post], defense_ret[post]

    # Simple spec model from §3.7 — two lines
    portfolio_ret = np.where(sig > 0, eq_ret, def_ret)
    equity = np.cumprod(1 + portfolio_ret) * 1000

    # 60/40 OOS split per spec §4
    oos = equity[int(len(equity) * 0.6):]
    actual_dollar = oos[-1] / oos[0] * 1000
    ratio = actual_dollar / spec_dollar
    print(f"{ticker}  actual={actual_dollar:,.0f}  spec={spec_dollar:,.0f}  "
          f"ratio={ratio:.2f}")
```

Result: 17/17 tickers within ±4% of spec → **signal is correct; deviation
lives in the put-overlay layer**. Triage instantly scoped.

## When to Use

Trigger this skill when ALL of:

1. A production system is producing numbers that deviate from a reference spec
2. The system has ≥2 layers (signal → backtest → P&L model, or
   data → transform → aggregate, etc.)
3. The operator's trust is eroding ("X failed", "Y much worse", "Z 95% off")
4. The spec itself publishes specific numerical targets and the math formulas
   to reproduce them

Do NOT apply when:

- The spec's reference model is also complex (e.g. microstructure
  simulations, ML pipelines); building a faithful copy is itself a project
- Only one layer exists (no layered transformation to triage)
- The deviation is small and the operator hasn't lost trust

## Invariants

- **Use the exact same real-data inputs.** No mocks, no synthetics, no
  "approximately equivalent" data. The whole point is to isolate the layer
  under suspicion, not the data layer.
- **Keep the harness transparent.** Inline the spec's formulas; don't import
  functions from the very system you're validating. The harness should be
  readable side-by-side with the spec document.
- **Publish a per-component comparison table.** Not a single pass/fail —
  show spec vs actual for every item the spec specifies. This lets the
  operator see exactly which components match and which don't.
- **Document tolerances explicitly.** A match within 1-4% is much stronger
  evidence than an assertion that passes within ±50%. State your tolerance
  and defend it.

## Companion patterns

- **Ratcheting allowlist** for legitimate residual deviations (cf.
  `convention-enforcement-tests`) — populate with per-ticker/per-metric
  rationale when tolerance is exceeded but investigation shows root cause
  is spec ambiguity, data-version drift, etc.
- **A/B bypass toggle** (cf. `disable_put_overlay` from Plan 3.4-04) — add
  a production flag that routes through the simple model so operators can
  reproduce spec numbers in the GUI, not just in tests.
