# Long-Running Operation Safety

## Problem

Operations that run for hours (data fetching, model training, batch processing) are launched without timeout, progress reporting, or cancellation support. Users see a single "Starting..." message, then silence for hours. Cancel buttons are cosmetic — they set a flag that's never checked during execution. When something goes wrong, there's no diagnostic information.

## When to Read

- Implementing batch API fetching (paginated endpoints, per-record calls)
- Building ML training pipelines
- Creating background tasks (daemon threads, async tasks)
- Adding progress indicators to the UI
- Implementing cancel/abort functionality

## Invariants

1. **Every long-running operation MUST have a timeout**
   - Wrap in `asyncio.wait_for(coro, timeout=N)` or thread-based timeout
   - Default timeout: 4x expected duration (expect 1 hour? timeout at 4 hours)
   - Timeout must be configurable, not hardcoded
   - API calls MUST have per-request timeouts (30s default)

2. **Progress reporting at the innermost loop**
   - Report progress where the actual work happens, not just at step boundaries
   - Include: current item, total items, percentage, elapsed time, ETA
   - Throttle updates (every 2-5s) but never go silent for >30s
   - Example: "Fetching contracts: 150/317 days (47%), 12m elapsed, ~14m remaining"

3. **Cancellation checked inside loops, not just between steps**
   - Check cancel flag at the TOP of every loop iteration
   - Check before every blocking I/O call (API fetch, file write)
   - Cancel must take effect within 5 seconds, not after the current step completes
   - Log when cancellation is detected: "Cancelled at day 150/317"

4. **Daemon threads must have health monitoring**
   - Long-running daemon threads need heartbeat/watchdog integration
   - Alert if operation exceeds SLA (e.g., training >2 hours)
   - Hard-fail if operation exceeds max duration (e.g., training >6 hours)
   - Never rely on the caller to detect stalls

5. **Per-request API timeouts are non-negotiable**
   - Every HTTP client call: `timeout=30` (or appropriate for the endpoint)
   - Polygon/Massive API: `requests.Session` with explicit timeout
   - No SDK default of `None` (infinite) is acceptable in production

6. **Rate limiting with progress awareness**
   - When rate-limiting between API calls, include in ETA calculation
   - `time.sleep(0.12)` × 50,000 calls = 1.7 hours of sleep alone
   - Pre-calculate expected duration and show it upfront

## Anti-Patterns

```python
# BAD: Bare long-running call with no timeout
result = run_pipeline(config)  # Could run for 26 hours

# GOOD: Timeout wrapper
import concurrent.futures
with concurrent.futures.ThreadPoolExecutor() as pool:
    future = pool.submit(run_pipeline, config)
    try:
        result = future.result(timeout=config.max_duration_seconds)
    except concurrent.futures.TimeoutError:
        cancel_event.set()
        raise OperationTimeout(f"Pipeline exceeded {config.max_duration_seconds}s")
```

```python
# BAD: Cancel only checked between steps
if cancel_event.is_set(): return  # Before FETCH
run_pipeline(config)               # 26 hours, no cancel check inside
if cancel_event.is_set(): return  # Before TRAIN — too late

# GOOD: Cancel checked in inner loop
for i, trade_date in enumerate(trading_days):
    if cancel_event.is_set():
        logger.info("Cancelled at day %d/%d", i, len(trading_days))
        return PartialResult(completed_days=i)
    process_date(trade_date)
    progress_callback(current=i+1, total=len(trading_days))
```

```python
# BAD: Single progress message for entire operation
emit_progress("Fetching historical options data")  # Sent once
for date in dates:  # 317 iterations, 26 hours
    fetch(date)
emit_progress(f"Fetched {n} snapshots")  # Sent once at end

# GOOD: Granular progress with ETA
start = time.monotonic()
for i, date in enumerate(dates):
    fetch(date)
    elapsed = time.monotonic() - start
    eta = (elapsed / (i + 1)) * (len(dates) - i - 1)
    progress_callback(
        detail=f"Fetching: {i+1}/{len(dates)} days ({100*(i+1)//len(dates)}%)",
        elapsed_seconds=elapsed,
        eta_seconds=eta,
    )
```

```python
# BAD: API call with infinite timeout (SDK default)
client.list_aggs(ticker, from_=start, to=end)  # timeout=None

# GOOD: Explicit timeout on every API call
client.list_aggs(ticker, from_=start, to=end, params={"timeout": 30})
# Or configure at session level:
session = requests.Session()
session.timeout = 30
```

## Checklist

- [ ] Operation has a configurable timeout (default: 4x expected duration)
- [ ] Progress reported from innermost loop, throttled to every 2-5s
- [ ] Progress includes: current/total, percentage, elapsed, ETA
- [ ] Cancel flag checked at top of every loop iteration AND before I/O
- [ ] Cancel takes effect within 5 seconds
- [ ] Every HTTP call has an explicit timeout (not SDK default of None)
- [ ] Daemon threads have health monitoring / SLA alerts
- [ ] Expected duration pre-calculated and shown to user upfront
- [ ] Rate limiting delay included in ETA calculation
- [ ] Partial results saved on cancel/timeout (don't lose completed work)

## Real-World Failures (from this project)

1. **26-hour silent FETCH**: ML training pipeline fetched 317 days of options data with no progress, no timeout, no cancel support. Single message "Fetching historical options data" displayed for entire duration.

2. **Cancel button cosmetic**: `_cancel_event.set()` only checked between pipeline steps (FETCH→LABEL→TRAIN). Once FETCH started, cancel was silently ignored for 26+ hours.

3. **Polygon API infinite timeout**: `RESTClient` default timeout is `None`. Network issues caused indefinite hangs with no detection.

4. **Per-row labeling**: 24,820 sequential HTTP calls at up to 10s timeout each = 69 hours worst case. No batching, no parallelism.

5. **Heartbeat blind to training**: Heartbeat fires every 8H regardless. 26-hour stalled training generated zero alerts.
