# OAuth Token Delivery via HttpOnly Cookie

**Extracted:** 2026-04-11
**Context:** OAuth callback redirect that needs to deliver JWT to SPA frontend

## Problem
Passing JWT token in OAuth redirect URL query string (`?token=...`) is a security vulnerability:
- Token appears in server access logs, nginx logs, CDN logs
- Token lands in browser history
- Token leaks via Referer header to third-party resources
- Any reverse proxy hop can capture it

## Solution
Use a short-lived HttpOnly cookie + dedicated exchange endpoint:

```python
# Backend: set cookie during redirect (NOT in URL)
redirect_resp = RedirectResponse(url=f"{frontend_url}/login/callback")
redirect_resp.set_cookie(
    "_spy_auth", token,
    httponly=True,
    secure=True,  # HTTPS only in production
    samesite="lax",
    max_age=120,  # Short-lived: only survives the redirect
    path="/",
)

# Backend: exchange endpoint reads cookie, returns JWT, clears cookie
@router.get("/token")
async def exchange_auth_cookie(request: Request):
    token = request.cookies.get("_spy_auth")
    if not token:
        raise HTTPException(401, "No auth cookie")
    # Verify token is valid before returning
    jwt.decode(token, secret, algorithms=["HS256"])
    response = JSONResponse({"token": token})
    response.delete_cookie("_spy_auth", path="/")
    return response
```

```typescript
// Frontend: exchange cookie for JWT, store in sessionStorage
const resp = await apiFetch<{ token: string }>('/auth/google/token');
setApiKey(resp.token);  // sessionStorage
```

## When to Use
- Any OAuth2 callback that redirects to a SPA
- Any flow where backend needs to pass a secret to frontend during redirect
- **Red flag**: if you see `?token=` or `?jwt=` in redirect URLs, this pattern applies
