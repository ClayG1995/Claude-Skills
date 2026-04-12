````skill
---
name: trust-boundary-enforcement
description: Patterns for securing external input boundaries -- webhook signature validation, auth default-deny, env var precedence, size-before-buffer, AI input validation, and unauthenticated endpoint control.
---

# Trust Boundary Enforcement -- Default Deny, Validate Everything

## When to Use

Reference this skill when:
- Writing or modifying webhook handlers (Dropbox, OneDrive, Slack, etc.)
- Configuring authentication or API key validation
- Loading environment variables or application config
- Accepting file uploads or external file downloads
- Passing data to AI/LLM APIs for analysis
- Adding new API endpoints that might skip auth
- Working with `.env` files and `pydantic-settings`

---

## Problem

Trust boundaries are where external, untrusted data enters the system. Every trust boundary that lacks validation is an attack surface. In this codebase: OneDrive webhooks accept any POST body without signature validation while Dropbox webhooks correctly verify HMAC. The auth system defaults to permissive (development mode) instead of restrictive (production). A stale `.env` file silently overrides real production environment variables. Files are fully buffered before size checks. AI models receive empty content and hallucinate structured analysis from filenames alone.

---

## Invariants

### 1. Default to strictest auth mode -- production, not development

```python
# BAD: Defaults to development -- missing APP_ENV silently disables auth
class Settings(BaseSettings):
    app_env: str = "development"  # If APP_ENV not set, auth is bypassed

# GOOD: Default to production -- force explicit opt-in for dev mode
class Settings(BaseSettings):
    app_env: str = "production"   # Missing env var = strictest mode

# ALSO GOOD: Warn loudly if running in non-production mode
if settings.app_env != "production":
    logger.critical(
        "⚠️  Running in %s mode -- auth bypass ACTIVE. "
        "Set APP_ENV=production for production deployments.",
        settings.app_env,
    )
```

### 2. OS environment variables MUST override .env file values

```python
# BAD: .env has higher priority than real env vars
@classmethod
def settings_customise_sources(cls, settings_cls, **kwargs):
    return (
        DotEnvSettingsSource(settings_cls, env_file=".env"),  # <-- wins over OS env
        EnvSettingsSource(settings_cls),                       # <-- real env vars lose
    )
# A stale .env with APP_ENV=development overrides production's APP_ENV=production

# GOOD: Standard 12-factor precedence (OS env > .env > defaults)
@classmethod
def settings_customise_sources(cls, settings_cls, **kwargs):
    return (
        EnvSettingsSource(settings_cls),                       # <-- OS env wins
        DotEnvSettingsSource(settings_cls, env_file=".env"),   # <-- .env is fallback only
    )
```

### 3. Validate webhook signatures for ALL providers, not just some

```python
# BAD: Dropbox verified, OneDrive not -- inconsistent trust boundary
@router.post("/dropbox")
async def dropbox_notify(request: Request):
    signature = request.headers.get("X-Dropbox-Signature")
    if not verify_hmac(signature, body, secret):
        raise HTTPException(403, "Invalid signature")
    # ... process ...

@router.post("/onedrive")
async def onedrive_notify(request: Request):
    payload = await request.json()
    for notification in payload.get("value", []):
        background_tasks.add_task(process, notification)  # <-- NO validation!

# GOOD: Validate clientState on every OneDrive notification
@router.post("/onedrive")
async def onedrive_notify(request: Request, background_tasks: BackgroundTasks):
    validation_token = request.query_params.get("validationToken")
    if validation_token is not None:
        return PlainTextResponse(content=validation_token)

    payload = await request.json()
    notifications = payload.get("value", [])
    for notification in notifications:
        client_state = notification.get("clientState", "")
        if not hmac.compare_digest(client_state, settings.onedrive_webhook_secret):
            logger.warning("OneDrive notification with invalid clientState -- rejected")
            continue  # Skip this notification
        background_tasks.add_task(process_onedrive_change, notification)

    return Response(status_code=202)
```

### 4. Never send empty/None content to AI models -- fail fast

```python
# BAD: Non-PDF file bytes discarded, AI hallucinates from filename alone
elif ext in _NON_PDF_EXTENSIONS:
    return await self.analyze_document(
        file_url="",
        file_name=filename,
        file_bytes=None,  # <-- Claude sees only filename, fabricates analysis
    )

# GOOD: Either extract text content or refuse to analyze
elif ext in _NON_PDF_EXTENSIONS:
    logger.warning(
        "Cannot analyze %s files natively -- skipping %s",
        ext, filename,
    )
    return AnalysisResult(
        status="unsupported_format",
        message=f"Cannot analyze {ext} files. Please convert to PDF.",
        file_name=filename,
    )

# ALSO GOOD: If text extraction exists, use it
elif ext in _TEXT_EXTRACTABLE:
    text = extract_text_from_docx(file_bytes)  # Real content
    return await self.analyze_document(
        file_url="",
        file_name=filename,
        file_bytes=None,
        extracted_text=text,  # AI gets real content, not just a filename
    )
```

### 5. Size-check external payloads BEFORE buffering into memory

```python
# BAD: Full file in memory, then size check
file_bytes = await download(url)      # 500 MB buffered
if len(file_bytes) > MAX_SIZE:        # Too late, memory already consumed
    raise ValueError("Too large")

# GOOD: Check Content-Length header, then stream with running cap
async def download_bounded(url: str, max_bytes: int, headers: dict) -> bytes:
    """Download with size enforcement at every stage."""
    async with httpx.AsyncClient() as client:
        # Stage 1: Pre-flight check via Content-Length
        head_resp = await client.head(url, headers=headers)
        announced_size = int(head_resp.headers.get("content-length", "0"))
        if announced_size > max_bytes:
            raise ValueError(f"File too large ({announced_size} bytes)")

        # Stage 2: Stream with running byte counter
        async with client.stream("GET", url, headers=headers) as resp:
            chunks, total = [], 0
            async for chunk in resp.aiter_bytes(65536):
                total += len(chunk)
                if total > max_bytes:
                    raise ValueError(f"Download exceeded {max_bytes} bytes")
                chunks.append(chunk)
        return b"".join(chunks)
```

### 6. Explicitly allowlist unauthenticated endpoints

```python
# BAD: Auth middleware has implicit exceptions scattered in conditions
async def auth_middleware(request: Request, call_next):
    if request.url.path.startswith("/health"):
        return await call_next(request)  # Implicit skip
    if request.url.path.startswith("/webhooks"):
        return await call_next(request)  # Another implicit skip -- easy to miss
    ...

# GOOD: Central allowlist, deny by default
_AUTH_EXEMPT_PATHS = frozenset({
    "/health",
    "/webhooks/slack",
    "/webhooks/dropbox",
    "/webhooks/onedrive",
})

async def auth_middleware(request: Request, call_next):
    if request.url.path in _AUTH_EXEMPT_PATHS:
        return await call_next(request)
    # Everything else requires auth -- default deny
    await verify_api_key(request)
    return await call_next(request)
```

### 7. Rate-limit and deduplicate webhook-triggered work

```python
# BAD: Every webhook fires background work with no dedup
@router.post("/onedrive")
async def onedrive_notify(request: Request, background_tasks: BackgroundTasks):
    for notification in payload.get("value", []):
        background_tasks.add_task(process, notification)  # N notifications = N tasks

# GOOD: Deduplicate by resource, throttle re-processing
_RECENT_NOTIFICATIONS: dict[str, float] = {}
_DEDUP_WINDOW_SECONDS = 30

@router.post("/onedrive")
async def onedrive_notify(request: Request, background_tasks: BackgroundTasks):
    now = time.monotonic()
    for notification in payload.get("value", []):
        resource = notification.get("resource", "")
        last_seen = _RECENT_NOTIFICATIONS.get(resource, 0)
        if now - last_seen < _DEDUP_WINDOW_SECONDS:
            logger.debug("Skipping duplicate notification for %s", resource)
            continue
        _RECENT_NOTIFICATIONS[resource] = now
        background_tasks.add_task(process_onedrive_change, notification)

    # Prune old entries periodically
    cutoff = now - _DEDUP_WINDOW_SECONDS * 2
    _RECENT_NOTIFICATIONS = {k: v for k, v in _RECENT_NOTIFICATIONS.items() if v > cutoff}
```

---

## Related Skills

- `resilient-data-loading/` -- Size-before-buffer and bounded collections
- `async-reliability-patterns/` -- Retry, delivery guarantees for external calls
- `error-surface-contract/` -- Surfacing auth/validation failures to users

````
