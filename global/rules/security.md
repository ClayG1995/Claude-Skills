# Security Guidelines

## Pre-Commit Checklist
- No hardcoded secrets (API keys, passwords, tokens) — use env vars
- All user inputs validated; parameterized queries (no SQL injection)
- XSS/CSRF protection on web endpoints
- Auth/authz verified; rate limiting on endpoints
- Error messages don't leak internal details

## Response Protocol
1. STOP immediately on security issue
2. Use **security-reviewer** agent
3. Fix CRITICAL issues before continuing
4. Rotate any exposed secrets