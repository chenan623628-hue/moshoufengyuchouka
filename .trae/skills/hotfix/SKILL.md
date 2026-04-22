---
name: hotfix
description: "Emergency fix workflow that bypasses normal sprint processes with a full audit trail. Creates hotfix branch, tracks approvals, and ensures the fix is backported correctly. Use for S1 (Critical) and S2 (Major) bugs that cannot wait for the normal sprint cycle."
---

## Hotfix — Emergency Fix Workflow

This skill handles **emergency fixes** that bypass normal sprint processes.
It creates a full audit trail, tracks approvals, and ensures the fix is
backported correctly.

**Explicit invocation only**: This skill should only run when explicitly
requested with `/hotfix`. Do not auto-invoke based on context matching.

**When to run:**
- S1 (Critical) bugs: Game unplayable, data loss, security vulnerability
- S2 (Major) bugs: Significant feature broken, workaround exists
- **S3 or lower**: Use normal bug fix workflow instead

---

## Phase 1: Assess Severity

Read the bug description or ID. Determine severity:

| Severity | Definition | Action |
|----------|-----------|--------|
| **S1 (Critical)** | Game unplayable, data loss, security vulnerability | Hotfix immediately |
| **S2 (Major)** | Significant feature broken, workaround exists | Hotfix within 24 hours |
| **S3 (Medium)** | Feature degraded, workaround exists | Normal sprint |
| **S4 (Low)** | Cosmetic, typo, no gameplay impact | Normal sprint |

If severity is **S3 or lower**, recommend normal bug fix workflow and stop.

---

## Phase 2: Create Hotfix Record

### Draft the Record
```markdown
## Hotfix: [Short Description]
Date: [Date]
Severity: [S1/S2]
Reporter: [Who found it]
Status: IN PROGRESS

### Problem
[Clear description of what is broken and the player impact]

### Root Cause
[To be filled during investigation]

### Fix
[To be filled during implementation]

### Testing
[What was tested and how]

### Approvals
- [ ] Fix reviewed by lead-programmer
- [ ] Regression test passed (qa-tester)
- [ ] Release approved (producer)

### Rollback Plan
[How to revert if the fix causes new issues]
```

### Ask to Write
Ask: "May I write this to `production/hotfixes/hotfix-[date]-[short-name].md`?"

If yes, write the file, creating directory if needed.

---

## Phase 3: Create Hotfix Branch

If git is initialized:
```
git checkout -b hotfix/[short-name] [release-tag-or-main]
```

Note the branch created for the audit trail.

---

## Phase 4: Investigate and Implement

### Rules for Implementation
- **Focus on minimal change** — only what resolves the issue
- **DO NOT refactor** — no cleanup, no improvements alongside
- **DO NOT add features** — this is a fix, not enhancement
- **DO NOT silence warnings** — fix the actual bug

### Validation
- Run targeted tests for the affected system
- Check for regressions in adjacent systems
- Verify the bug no longer reproduces

### Update Hotfix Record
Update with:
- Root cause analysis
- Fix details (what changed)
- Test results (what was tested)

---

## Phase 5: Collect Approvals

All three approvals required before deployment:

| Role | Responsibility |
|------|----------------|
| **lead-programmer** | Review fix for correctness and side effects |
| **qa-tester** | Run targeted regression tests on affected system |
| **producer** | Approve deployment timing and communication plan |

**Do not deploy** until all three return APPROVE.
If any return CONCERNS or REJECT, surface the issue and resolve first.

---

## Phase 5b: QA Re-Entry Gate

After approvals, determine QA scope:

### Options
1. **Smoke check sufficient** — run `/smoke-check` against hotfix build
2. **Targeted QA pass** — run `/team-qa [affected-system]` scoped to changed system
3. **Full QA required** — S1 fixes touching core systems may need full `/team-qa sprint`

**Do not skip this gate.**
A hotfix that breaks something else is **worse** than the original bug.

---

## Phase 6: Update Bug Status and Deploy

### Update Original Bug File
```markdown
## Fix Record
**Fixed in**: hotfix/[branch-name] — [commit hash or description]
**Fixed date**: [date]
**Status**: Fixed — Pending Verification
```

Set `**Status**: Fixed — Pending Verification` in bug file header.

### Deployment Summary
```
## Hotfix Ready to Deploy: [short-name]

**Severity**: [S1/S2]
**Root cause**: [one line]
**Fix**: [one line]
**QA gate**: [Smoke check PASS / Team-QA APPROVED]
**Approvals**: lead-programmer ✓ / qa-tester ✓ / producer ✓
**Rollback plan**: [from Phase 2 record]

Merge to: release branch AND development branch
Next: /bug-report verify [BUG-ID] after deploy to confirm resolution
```

### Hotfix Rules
- Hotfixes must be **MINIMUM change** — no cleanup, no refactoring
- Every hotfix must have a **rollback plan** documented before deployment
- Hotfix branches merge to **BOTH** release AND development branches
- All hotfixes require **post-incident review** within 48 hours
- If fix > 4 hours, escalate to technical director

---

## Phase 7: Post-Deploy Verification

### Verify Fix
After deploying, run `/bug-report verify [BUG-ID]` to confirm the fix
resolved the issue in the deployed build.

### Close Bug
- If **VERIFIED FIXED**: run `/bug-report close [BUG-ID]` to formally close
- If **STILL PRESENT**: hotfix failed — immediately re-open, assess rollback, escalate

### Post-Incident Review
Schedule within 48 hours using `/retrospective hotfix`.

---

## Collaborative Protocol

1. **Explicit invocation only** — never auto-invoke this skill
2. **Minimal change discipline** — only fix the bug, nothing else
3. **Rollback plan first** — document before any code change
4. **Three approvals required** — programmer, QA, producer
5. **QA gate mandatory** — a bad hotfix is worse than the original bug
6. **Post-incident review** — learn from every emergency
