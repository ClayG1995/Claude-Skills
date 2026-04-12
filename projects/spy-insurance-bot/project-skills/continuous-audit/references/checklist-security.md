# Security Reviewer Checklist

Used by the `security-reviewer` auditor in `/audit` sessions.
**Update this file after every session with new patterns found.**

## Secrets & Credentials
- [ ] API keys hardcoded in source files (should be in `.env`)
- [ ] Polygon API key in any `.py` file
- [ ] Credentials committed to git (check `.gitignore` coverage)
- [ ] Tokens or secrets in log output

## Input Validation
- [ ] User inputs from CLI or GUI not validated before use
- [ ] File paths from user input not sanitized (path traversal)
- [ ] External API responses used without schema validation
- [ ] Missing bounds checks on financial parameters from user input

## Injection
- [ ] Shell commands constructed from user input (command injection)
- [ ] String formatting in SQL queries (SQL injection)
- [ ] Eval or exec on user-supplied strings

## Data Handling
- [ ] Sensitive data (account values, positions) logged in plaintext
- [ ] No rate limiting on API calls that could cause account bans
- [ ] External API errors exposing internal stack traces to users

## Dependencies
- [ ] `requirements.txt` pinned to specific versions (not `>=`)
- [ ] Known vulnerable packages (check on major upgrades)

## This Project's Specific Concerns
- Polygon API key must come from env var `POLYGON_API_KEY` only
- Portfolio values should not appear in log output at DEBUG level
- No user-facing error should expose the full Python traceback

---
*Last updated: 2026-04-08 — initial checklist*
