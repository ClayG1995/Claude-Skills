# Translating Audit Findings into a Phased Remediation Roadmap

**Extracted:** 2026-04-11
**Context:** After a security/quality audit produces a flat finding list, converting that list into an actionable phased work plan. Applies to AEGIS, GSD, manual audits, pentesting reports, etc.

## Problem

Audit reports produce flat lists of findings (often 20-100+ items, each with severity and domain). Delivered as-is, the list feels overwhelming and doesn't map to how work actually happens.

Naive approaches fail:
- **One phase per finding** → too many phases, misses natural groupings, high coordination overhead
- **One phase per severity** (all CRITICALs, then HIGHs, etc.) → mixes unrelated work in the same phase
- **One phase per audit domain** → forces cross-cutting remediations into multiple phases
- **Ship the finding list verbatim** → abdicates synthesis to the reader

## Solution — Cluster, then Sequence

### 1. Identify systemic findings (cluster by root cause)

Look for 3+ findings that share a common root cause or a single remediation.
Promote them to a synthesized primary finding.

Example: 5 HIGH individual findings about API resilience (no HTTP timeout, zero-price fallback, circuit breaker doesn't detect hangs, no rate limit on orders, position sizing cascade) → 1 CRITICAL systemic finding P-002 "Cascade Failure During API Degradation."

Individual findings remain in the report as cross-references for forensic trace. The primary finding drives the remediation.

### 2. Cluster by remediation effort (not by domain)

Five findings that all close with one CI fix belong in one phase, even if they span 3 audit domains.

Example: 5 findings about test coverage, CI status, and documentation-vs-reality all resolve with "fix and activate CI." → one phase P-001.

Ask per candidate phase: *what single change, if made, closes the most findings in this cluster?*

### 3. Sequence by asymmetric damage + dependency

Priority order (earliest first):

1. **Highest asymmetric-damage findings** — things that destroy value if they fire before they're fixed. In a trading system: cascade failures during market stress. In a web app: authentication bypass. The criterion is "damage done in the window between now and fix."

2. **Mechanical enforcement infrastructure** — before the work it enforces. CI before security hardening. Contract tests before frontend-backend refactoring. This lands on a baseline the system can then maintain.

3. **Documentation / operator-continuity / tooling work** — can run in parallel with code work.

4. **Hygiene batches** — group small findings (< 1hr each) into a single session.

5. **Long-term structural risks** — last; these compound over months, not days.

### 4. Surface coverage gaps explicitly

If the audit has a Devil's Advocate or adversarial review phase, its identified blind spots become **report advisories**, not remediation findings. They're scope acknowledgments, not work items.

Example: "financial strategy correctness was not audited" — this isn't a bug to fix; it's a boundary to disclose.

### 5. Accept severity reclassifications with rationale

During synthesis, some findings get promoted (systemic composition) or demoted (mitigations already in code). Document every change with explicit reasoning:

| Finding | Original | Final | Rationale |
|---------|----------|-------|-----------|
| F-04-002 | HIGH | LOW | Exploit window is <1s at bootstrap; trivial to fix |
| F-12-001 | MEDIUM | HIGH | Severity tracks consequence not origin; operator continuity is critical |

**No silent severity changes.** Every adjustment is visible in the cross-validation notes section of the report.

## Worked Example (from AEGIS audit)

Input: 56 findings (0 CRITICAL, 20 HIGH, 27 MEDIUM, 8 LOW)

Output after synthesis:
- 5 HIGH cascade findings → 1 CRITICAL systemic finding P-002
- 5 CI/coverage findings → 1 HIGH primary finding P-001
- 46 remaining findings mapped to 7 phases:
  - Phase 11: Cascade Resilience (P-002) ← highest priority
  - Phase 12: CI/Coverage Enforcement (P-001) ← enables future enforcement
  - Phase 13: Security Hardening ← cleanup of remaining auth findings
  - Phase 14: Operator Continuity ← parallel documentation work
  - Phase 15: Hygiene Batch ← 10 small findings in ~4hr
  - Phase 16: Investigation & Coverage Gaps ← blind spot follow-ups
  - Phase 17: Long-Running Debt ← LTR-1 through LTR-10

Total effort estimate: 2-3 weeks if sequenced.

## Anti-patterns

- **Fragmentation inflation** — splitting related findings to hit a number. Results in a roadmap that looks comprehensive but has high coordination overhead.
- **Severity-only sorting** — ordering by severity ignores damage asymmetry. A HIGH finding with unlikely exposure should wait behind a MEDIUM with active exposure.
- **Dependency blindness** — adding security work before CI means security fixes ship without gates. Sequence the enforcer before the enforced.
- **No cross-references** — if you consolidate 5 findings into 1 primary, the original 5 IDs should still appear in the findings-by-domain section with pointers. Preserves forensic trace.

## When to Use

- After any audit that produces 15+ findings needing a work plan
- When using PAUL/GSD milestone systems (each phase = a natural remediation cluster)
- When an audit has been delivered but sits un-actioned
- When a user asks "translate this audit into [milestone/sprint/backlog]"

## When NOT to Use

- Small audit result (< 10 findings) — list them, done
- Emergency single-finding remediation — no synthesis needed, just execute
- Audit already has a remediation roadmap as part of its output (use theirs)

## Key Insight

The audit produces the *inventory*. Synthesis produces the *plan*. They are separate cognitive acts — don't skip synthesis by shipping the finding list as if it were the plan.

A good synthesis has three properties:
1. Every finding in the inventory appears somewhere in the plan (or is explicitly deferred/out-of-scope with reason)
2. Every plan phase has a single coherent theme a reader can hold in their head
3. The sequence reflects damage asymmetry + dependency, not severity-label alphabetization
