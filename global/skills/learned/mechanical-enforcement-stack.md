# Mechanical Enforcement Stack for Persistent Rule Violations

**Extracted:** 2026-04-11
**Context:** When a user flags that a rule/pattern keeps being missed despite prior corrections — soft reminders alone are insufficient; mechanical enforcement is required.

## Problem

A user has instructed a rule multiple times (e.g., "update frontend types first", "always write tests before code", "use safe_math for divisions") and the rule keeps getting violated anyway. Adding another memory entry does not fix this. The rule needs teeth.

The failure mode: memory entries describe the rule. Claude reads them and "agrees." Then the next task comes, context pressure mounts, and the rule gets skipped. The user gets frustrated. The cycle repeats.

## Solution — Six-layer enforcement stack

Stack the following layers; each catches misses at a different moment:

### 1. Auto-read skill file (`~/.claude/skills/<rule-name>/SKILL.md`)

- Frontmatter `auto_read_when:` declares trigger keywords
- Claude reads it before any matching task — pre-flight enforcement
- Include DO/DON'T examples, anti-patterns from real past failures, and the *why* (cite specific incidents)

### 2. Project CLAUDE.md banner

- Add a MANDATORY section at the TOP of project `CLAUDE.md`
- Auto-loaded at every session start; cannot be overlooked
- Cross-reference to the skill file and SPECIAL-FLOWS.md

### 3. Cross-session memory with emphasis

- Update memory entry with **MANDATORY** tag in the description
- Include explicit "why" citing past incidents where the rule was violated
- Update `MEMORY.md` index to highlight the mandate

### 4. Workflow-enforced audit (if using PAUL/GSD)

- Declare skill required in `.paul/SPECIAL-FLOWS.md` per work type
- PAUL UNIFY audits invocation, logs gaps to STATE.md Deviations
- Not blocking but always visible — creates accountability

### 5. CI enforcement (mechanical build-break)

- Convention tests that fail the build when the rule is violated
- Examples:
  - "every route has response_model" (pytest AST inspection)
  - "types.generated.ts has no hand edits" (checksum validation)
  - "every new feature has a test in the same commit" (git hook)
- This is the hardest layer — it *prevents* violations, doesn't just warn

### 6. PreToolUse hook (moment-of-action reminder)

- Node script in `~/.claude/hooks/<rule>-reminder.js`
- Matcher in `settings.json`: `Write|Edit` with path-pattern filter inside the script
- Non-blocking stderr reminder at exact moment of violation risk
- Script pattern: read stdin (JSON), parse `tool_input.file_path`, regex-match against rule-relevant paths, print reminder, pass stdin to stdout

## Implementation template

```javascript
// ~/.claude/hooks/<rule>-reminder.js
const chunks = [];
process.stdin.on("data", (c) => chunks.push(c));
process.stdin.on("end", () => {
  const data = Buffer.concat(chunks).toString();
  const input = JSON.parse(data);
  const filePath = input.tool_input?.file_path || "";
  const normalized = filePath.replace(/\\/g, "/");

  if (/<path-regex-for-rule>/.test(normalized)) {
    console.error("[<RULE>] Relevant file detected: " + filePath);
    console.error("[<RULE>] Pre-flight: have you <mandatory action>?");
    // ...explicit reminder...
  }
  process.stdout.write(data);  // Pass through — never block
});
```

```json
// ~/.claude/settings.json → hooks.PreToolUse array
{
  "matcher": "Write|Edit",
  "hooks": [{
    "type": "command",
    "command": "node \"C:/Users/clay1/.claude/hooks/<rule>-reminder.js\"",
    "timeout": 5
  }]
}
```

## When to Use

- User says: "this keeps getting missed", "I've told you before", "why isn't this happening"
- An audit or external reviewer identifies persistent drift
- A rule is important enough that soft memory has already been tried and failed
- The cost of rule violations is significant (shipped bugs, security gaps, etc.)

## When NOT to Use

- First-time rule — start with memory + skill file, don't over-engineer
- Rules that only apply occasionally — the hook/banner become noise that trains Claude to ignore them
- Personal preference without failure history — Layers 1-2 are enough
- Rules where the user hasn't committed to enforcement — don't install friction they'll regret

## Layer selection guidance

| Violation cost | Recommended layers |
|----------------|-------------------|
| Trivial (style) | 3 only (memory) |
| Moderate (hygiene) | 1, 2, 3 (skill + CLAUDE.md + memory) |
| High (shipped bugs) | 1-4 (add workflow audit) |
| Critical (safety/security) | 1-6 (full stack) |

## Key Insight

**"Rules without teeth don't hold."** The levels progress from advisory (memory) to enforced (CI). Match the enforcement intensity to how often the rule has been violated and how expensive violations are.

The failure pattern being fought: Claude reads the rule, nods, then context pressure in a future task causes a skip. The stack creates multiple fresh opportunities — at session start, at tool-use, at UNIFY, at commit — to catch the skip before it ships.

## Companion observation

When asking a user whether to install enforcement, surface the *intensity trade-off* explicitly: "Layer 6 (hook) fires on every matching file edit. Prevents 100% of misses but also 100% of the reminders are unsolicited — it becomes noise in your terminal if over-scoped."

Let the user decide how tight the scoping should be. Err on the side of narrow matchers to preserve signal value.
