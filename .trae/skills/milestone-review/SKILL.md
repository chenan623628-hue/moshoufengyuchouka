---
name: milestone-review
description: "Generates a comprehensive milestone progress review including feature completeness, quality metrics, risk assessment, and go/no-go recommendation. Use at milestone checkpoints or when evaluating readiness for a milestone deadline."
---

## Milestone Review — Progress and Readiness Assessment

Generates comprehensive milestone progress review including:
- Feature completeness
- Quality metrics
- Risk assessment
- Go/no-go recommendation

**When to run:**
- At milestone checkpoints
- When evaluating readiness for a milestone deadline
- Before making go/no-go decisions

---

## Phase 0: Parse Arguments

Extract:
- Milestone name: `current` or specific name
- Review mode: once, store for all gate spawns this run

Review mode resolution:
1. If `--review [full|lean|solo]` passed → use that
2. Else read `production/review-mode.txt` → use that value
3. Else → default to `lean`

---

## Phase 1: Load Milestone Data

### Read Milestone Definition
Read from `production/milestones/`.
If argument is `current`, use most recently modified milestone file.

### Read Sprint Reports
Read all sprint reports for sprints within this milestone from `production/sprints/`.

---

## Phase 2: Scan Codebase Health

### Incomplete Work Markers
Scan for:
- `TODO` — incomplete work
- `FIXME` — known issues needing fix
- `HACK` — temporary workarounds that need cleanup

### Risk Register
Read the risk register at `production/risk-register/` (if exists).

---

## Phase 3: Generate the Milestone Review

### Review Format
```markdown
# Milestone Review: [Milestone Name]

## Overview
- **Target Date**: [Date]
- **Current Date**: [Today]
- **Days Remaining**: [N]
- **Sprints Completed**: [X/Y]

## Feature Completeness

### Fully Complete
| Feature | Acceptance Criteria | Test Status |
|---------|-------------------|-------------|

### Partially Complete
| Feature | % Done | Remaining Work | Risk to Milestone |
|---------|--------|---------------|------------------|

### Not Started
| Feature | Priority | Can Cut? | Impact of Cutting |
|---------|----------|----------|------------------|

## Quality Metrics
- **Open S1 Bugs**: [N] -- [List]
- **Open S2 Bugs**: [N]
- **Open S3 Bugs**: [N]
- **Test Coverage**: [X%]
- **Performance**: [Within budget? Details]

## Code Health
- **TODO count**: [N across codebase]
- **FIXME count**: [N]
- **HACK count**: [N]
- **Technical debt items**: [List critical ones]

## Risk Assessment
| Risk | Status | Impact if Realized | Mitigation Status |
|------|--------|-------------------|------------------|

## Velocity Analysis
- **Planned vs Completed** (across all sprints): [X/Y tasks = Z%]
- **Trend**: [Improving / Stable / Declining]
- **Adjusted estimate for remaining work**: [Days needed at current velocity]

## Scope Recommendations

### Protect (Must ship with milestone)
- [Feature and why]

### At Risk (May need to cut or simplify)
- [Feature and risk]

### Cut Candidates (Can defer without compromising milestone)
- [Feature and impact of cutting]

## Go/No-Go Assessment

**Recommendation**: [GO / CONDITIONAL GO / NO-GO]

**Conditions** (if conditional):
- [Condition 1 that must be met]
- [Condition 2 that must be met]

**Rationale**: [Explanation of the recommendation]

## Action Items
| # | Action | Owner | Deadline |
|---|--------|-------|----------|
```

---

## Phase 4: Save Review

Present the review to the user.

Ask: "May I write this to `production/milestones/[milestone-name]-review.md`?"

If yes, write the file, creating directory if needed.
Verdict: **COMPLETE** — milestone review saved.

If no, stop here.
Verdict: **BLOCKED** — user declined write.

---

## Phase 5: Next Steps

- If this milestone marks a development phase boundary:
  > "Run `/gate-check` for a formal phase gate verdict."
- To adjust next sprint based on scope recommendations:
  > "Run `/sprint-plan` to adjust the next sprint."

---

## Collaborative Protocol

1. **Load all context silently** — gather data before presenting
2. **Be honest about risks** — surface at-risk items clearly
3. **Make concrete recommendations** — GO / CONDITIONAL GO / NO-GO
4. **List specific action items** — not vague suggestions
5. **Ask before writing** — confirm before creating review document
