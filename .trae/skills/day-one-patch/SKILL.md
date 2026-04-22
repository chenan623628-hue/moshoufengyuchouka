---
name: day-one-patch
description: "Prepare a day-one patch for a game launch. Scopes, prioritises, implements, and QA-gates a focused patch addressing known issues discovered after gold master but before or immediately after public launch. Treats the patch as a mini-sprint with its own QA gate and rollback plan."
---

## Day-One Patch — Launch-Day Emergency Fix Workflow

Every shipped game has a day-one patch. Planning it **before** launch day
prevents chaos. This skill:
- Scopes the patch to only what is **safe and necessary**
- Gates it through lightweight QA
- Ensures a **rollback plan** exists before anything ships

It is a **mini-sprint** — not a hotfix, not a full sprint.

**When to run:**
- After gold master is locked (cert approved or launch candidate tagged)
- When known bugs exist that are too risky for gold master
- When cert feedback requires minor fixes post-submission
- When pre-launch playtest surfaces must-fix issues after release gate

**Day-one patch scope rules:**
- Only P1/P2 bugs that are **SAFE** to fix quickly
- **No new features** — fix-only
- **No refactoring** — minimum viable change
- Any fix > 4 hours → patch 1.1, not day-one

**Output:** `production/releases/day-one-patch-[version].md`

---

## Phase 1: Load Release Context

Read:
- `production/stage.txt` — confirm project is in Release stage
- Most recent gate check — read release gate verdict
- `production/qa/bugs/*.md` — all bugs with Status: Open or Fixed — Pending Verification
- Most recent sprint — understand what shipped
- Most recent security audit — check open security items

If stage is not Release or Polish:
> "Day-one patch prep is for Release-stage projects. Current stage: [stage]. This skill is not appropriate until you are approaching launch."

---

## Phase 2: Scope the Patch

### 2a — Classify Open Bugs

| Criterion | Include in day-one? |
|-----------|-------------------|
| S1 or S2 severity | Yes — must include if safe |
| P1 priority | Yes |
| Fix estimated < 4 hours | Yes |
| Fix requires architecture change | **No** — defer to 1.1 |
| Fix introduces new code paths | **No** — too risky |
| Fix is data/config only | **Yes** — very low risk |
| Cert feedback requirement | **Yes** — required |
| S3/S4 severity | Only if trivial config fix; otherwise defer |

### 2b — Present to User

Use `AskUserQuestion`:
- Prompt: "Based on open bugs and cert feedback, here is the proposed day-one patch scope. Does this look right?"
- Show: table of included bugs (ID, severity, description, estimated effort)
- Show: table of deferred bugs (ID, severity, reason deferred)
- Options:
  - `[A] Approve this scope`
  - `[B] Adjust — I want to add or remove items`
  - `[C] No day-one patch needed`

If [C]: output "No day-one patch required. Proceed to `/launch-checklist`." Stop.

### 2c — Check Total Scope

Sum estimated effort. If > 1 day:
> "⚠️ Patch scope is [N hours] — exceeds safe day-one window. Consider deferring lower-priority items to patch 1.1. A bloated day-one patch introduces more risk than it removes."

Use `AskUserQuestion` to confirm proceeding or reduce scope.

---

## Phase 3: Rollback Plan

**Before any code is written**, define rollback procedure. This is non-negotiable.

Rollback plan must cover:
- How to revert to gold master on each target platform
- Platform-specific rollback constraints
- Who is responsible for triggering rollback
- Player communication if rollback occurs

Ask: "May I write this rollback plan to `production/releases/rollback-plan-[version].md`?"

**Do not proceed to Phase 4 until rollback plan is written.**

---

## Phase 4: Implement Fixes

For each bug in approved scope:

1. **Focus on minimal change** — no refactoring, no cleanup
2. **Validate with targeted tests** — check for regressions in adjacent systems
3. **Update hotfix record** with root cause, fix details, test results

For config/data-only fixes:
- Make change directly (no agent needed)
- Confirm value changed
- Re-run relevant smoke test

---

## Phase 5: Patch QA Gate

This is a **lightweight QA pass** — not full `/team-qa`.
The patch is already QA-approved from release gate; only re-verify changed areas.

QA scope determination:
- **Targeted smoke check** — run `/smoke-check [affected-systems]`
- **Broader regression** — run targeted tests in `tests/unit/` and `tests/integration/`

**QA verdict must be PASS or PASS WITH WARNINGS** before proceeding.
If FAIL: scope the failing fix out of day-one patch and defer to 1.1.

---

## Phase 6: Generate Patch Record

```markdown
# Day-One Patch: [Game Name] v[version]

**Date prepared**: [date]
**Target release**: [launch date or "day of launch"]
**Base build**: [gold master tag or commit]
**Patch build**: [patch tag or commit]

---

## Patch Notes (Internal)

### Bugs Fixed
| BUG-ID | Severity | Description | Fix summary |
|--------|----------|-------------|-------------|
| BUG-NNN | S[1-4] | [description] | [one-line fix] |

### Deferred to 1.1
| BUG-ID | Severity | Description | Reason deferred |
|--------|----------|-------------|-----------------|
| BUG-NNN | S[1-4] | [description] | [reason] |

---

## QA Sign-Off

**QA scope**: [Targeted smoke / Broader regression]
**Verdict**: [PASS / PASS WITH WARNINGS]
**QA lead**: qa-lead
**Date**: [date]
**Warnings (if any)**: [list or "None"]

---

## Rollback Plan

See: `production/releases/rollback-plan-[version].md`

**Trigger condition**: If [N] or more S1 bugs reported within [X] hours of launch, execute rollback.
**Rollback owner**: [user / producer]

---

## Approvals Required Before Deploy

- [ ] lead-programmer: all fixes reviewed
- [ ] qa-lead: QA gate PASS confirmed
- [ ] producer: deployment timing approved
- [ ] release-manager: platform submission confirmed

---

## Player-Facing Patch Notes

[Draft for community-manager to review before publishing]

[list player-facing changes in plain language]
```

Ask: "May I write this patch record to `production/releases/day-one-patch-[version].md`?"

---

## Phase 7: Next Steps

After patch record is written:

1. Run `/patch-notes` to generate player-facing version
2. Run `/bug-report verify [BUG-ID]` for each fixed bug after patch is live
3. Run `/bug-report close [BUG-ID]` for each verified fix
4. Schedule post-launch review 48–72 hours after launch using `/retrospective launch`

**If any S1 bugs remain open:**
> "⚠️ S1 bugs remain open and were not patched. These are accepted risks. Document them in the rollback plan trigger conditions — if they occur at scale, rollback may be preferable to a follow-up patch."

---

## Collaborative Protocol

- **Scope discipline is everything** — resist scope creep; every addition increases risk
- **Rollback plan first, always** — patch without rollback is irresponsible
- **Deferred is not forgotten** — every deferred bug gets a 1.1 ticket
- **Player communication is part of the patch** — `/patch-notes` is required
