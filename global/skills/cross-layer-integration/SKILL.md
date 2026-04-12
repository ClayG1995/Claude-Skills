# Cross-Layer Integration Verification

## Problem

Features are implemented in one layer (backend API, data model, CLI) but not wired to other layers (frontend UI, CLI flags, configuration). Backend is complete and tested; frontend renders nothing because the field was never added to the component. CLI has a new feature but no flag to enable it. Tests pass at each layer independently but the end-to-end flow is broken.

## When to Read

- Adding a new feature that spans backend + frontend
- Adding CLI flags or configuration options
- Implementing API endpoints that the frontend will consume
- Adding new fields to data models that should appear in UI
- Implementing state management that requires initialization

## Invariants

1. **Every backend field must have a frontend consumer (or explicit exclusion)**
   - When adding a field to an API response, add it to the frontend schema AND component
   - If intentionally backend-only, add a comment: `# Backend-only: not exposed to UI`
   - Audit: `grep` the field name in both backend and frontend after implementation

2. **Every feature toggle needs an entry point**
   - CLI features need `--flag` arguments in the script
   - Config features need a key in `settings.yaml` or environment variable
   - API features need an endpoint or query parameter
   - Never rely on "edit the source code" as the activation mechanism

3. **State initialization must not depend on navigation order**
   - Global state (Zustand, context) must initialize independently of which page loads first
   - Use `useEffect` with fallback fetch, or initialize in app root
   - Test: navigate directly to any page via URL — all state must be available

4. **Error states must preserve user agency**
   - HTTP errors should show the error message near the relevant field
   - NEVER hide the entire form/page on validation error
   - Always provide a retry path (button, link, or clear instructions)
   - Pattern: `{error && <ErrorBanner />} {config && <Form />}` (both render, not either/or)

5. **Integration tests must verify cross-layer data flow**
   - At least one test per feature that traces data from API → store → component render
   - Frontend tests should assert the field appears in rendered output (not just that the component renders)
   - Backend tests should assert the field appears in API response JSON

6. **Pre-flight validation for features with prerequisites**
   - If feature X requires cache/data/config to exist, check at startup
   - Show clear error: "Options cache not found. Run `scripts/fetch_options_cache.py` first."
   - Never silently return empty results when prerequisites are missing

## Anti-Patterns

```tsx
// BAD: Error hides entire form — user cannot fix the validation error
{!loading && !error && config && (
  <form>...</form>
)}

// GOOD: Error shown alongside form — user can fix and retry
{error && <ErrorBanner message={error} onRetry={refetch} />}
{!loading && config && (
  <form>...</form>
)}
```

```python
# BAD: Feature exists but no entry point
# options_enabled is always False, no CLI flag to set it True
config = CustomBacktestConfig(options_enabled=False)

# GOOD: CLI flag wired to config
parser.add_argument("--options", action="store_true", help="Enable options backtest")
config = CustomBacktestConfig(options_enabled=args.options)
```

```tsx
// BAD: State depends on page visit order
// settingsConfig only populated in MLConfigPage.useEffect()
// If user goes to /sweep first, settingsConfig is null → checkbox disabled

// GOOD: State initialized at app root
function App() {
  useEffect(() => {
    fetchSettings().then(setSettingsConfig);  // Always loaded
  }, []);
  return <Router>...</Router>;
}
```

```python
# BAD: Backend field complete, frontend missing
# API returns {"last_retrain_time": "2025-01-01T00:00:00Z"}
# Frontend MLHealthPage.tsx never renders this field

# GOOD: Trace field end-to-end
# 1. Backend: serializes field ✓
# 2. Schema: Zod schema includes field ✓
# 3. Component: renders field ✓
# 4. Test: asserts field visible ✓
```

## Checklist

- [ ] Every new API field has a corresponding frontend consumer (or documented exclusion)
- [ ] Every new feature has a CLI flag, config key, or API parameter to activate it
- [ ] Frontend state initializes regardless of navigation path
- [ ] Error states preserve the form/UI — never hide it entirely
- [ ] At least one integration test traces data from backend → frontend render
- [ ] Features with prerequisites have pre-flight validation with clear error messages
- [ ] After implementation, grep the field/feature name in BOTH backend and frontend

## Real-World Failures (from this project)

1. **Missing `--options` CLI flag**: Options backtest engine fully implemented but `run_custom_backtest.py` never passed `options_enabled=True`. Entire feature unreachable without code modification.

2. **`last_retrain_time` field invisible**: Fully serialized by backend API, stored in model metadata, but never rendered in `MLHealthPage.tsx`. Feature was 100% backend-complete, 0% frontend-complete.

3. **Settings state depends on page visit**: `settingsConfig` Zustand store only populated in `MLConfigPage.useEffect()`. Direct navigation to `/sweep` left it null — checkbox permanently disabled.

4. **Error hides form**: HTTP 400 on settings validation set `error` state, which triggered `!error` render gate, hiding the entire form. User couldn't modify values to fix the error.

5. **Empty cache with no warning**: `options_enabled=True` but `data/options_cache/` didn't exist. `get_chain_or_empty()` returned empty DataFrame. Zero options trades generated with no error message.

6. **LWC whitespace assumption**: Backend emitted gap markers. Frontend processed them. But LWC v5 LineSeries ignores whitespace data at the renderer level — feature was DOA despite both layers being "complete".
