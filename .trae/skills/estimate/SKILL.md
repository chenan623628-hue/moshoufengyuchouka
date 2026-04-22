---
name: estimate
description: "Estimates task effort by analyzing complexity, dependencies, historical velocity, and risk factors. Produces a structured estimate with confidence levels. Use when planning work, sizing stories, or evaluating implementation effort before committing to a schedule."
---

## Estimate — Task Effort Analysis

This skill produces a **structured estimate** with confidence levels.
It analyzes:
- Code complexity
- Dependencies
- Historical velocity
- Risk factors

**When to run:**
- Before committing work to a sprint
- When sizing stories or epics
- When evaluating whether a task fits in current capacity
- When confidence in effort is low

**This skill is read-only** — no files are written.

---

## Phase 1: Understand the Task

### Parse Task Description
Read the task description from the argument.
If too vague to estimate meaningfully, ask for clarification.

### Gather Context
Read relevant files for project context:
- Technical preferences / engine version
- Coding standards / architectural patterns
- Any estimation guidelines in project docs

### Read Relevant Design Docs
Read `design/gdd/` files if task relates to a documented feature or system.

---

## Phase 2: Scan Affected Code

Identify files and modules that would need to change:

### Complexity Assessment
- Lines of code in affected files
- Number of dependencies and coupling level
- Whether this touches core/engine code vs leaf/feature code
- Whether existing patterns can be followed or new patterns are needed

### Integration Points
- Number of systems touched
- New code vs modification of existing code
- Amount of new test coverage required
- Data migration or configuration changes needed

### Historical Velocity
Read past sprint data from `production/sprints/` (if available):
- Similar completed tasks
- Historical velocity (points per sprint)

---

## Phase 3: Analyze Complexity Factors

### Code Complexity
| Factor | Assessment |
|--------|-----------|
| Systems affected | [List] |
| Files likely modified | [Count] |
| New code vs modification | [Ratio] |
| Integration points | [Count] |
| Test coverage needed | [Low / Medium / High] |
| Existing patterns available | [Yes / Partial / No] |

### Risk Factors
| Risk | Likelihood | Impact |
|------|-----------|--------|
| New technology / unfamiliar libraries | [Low/Medium/High] | [Low/Medium/High] |
| Unclear / ambiguous requirements | [Low/Medium/High] | [Low/Medium/High] |
| Dependencies on unfinished work | [Low/Medium/High] | [Low/Medium/High] |
| Cross-system integration complexity | [Low/Medium/High] | [Low/Medium/High] |
| Performance sensitivity | [Low/Medium/High] | [Low/Medium/High] |

### Dependencies
| Dependency | Status | Impact if Delayed |
|-----------|--------|-------------------|
| [Dependency] | [Status] | [Impact] |

---

## Phase 4: Generate the Estimate

### Estimate Format
```markdown
## Task Estimate: [Task Name]
Generated: [Date]

### Task Description
[Restate the task clearly in 1-2 sentences]

### Complexity Assessment

| Factor | Assessment | Notes |
|--------|-----------|-------|
| Systems affected | [List] | [Core, gameplay, UI, etc.] |
| Files likely modified | [Count] | [Key files listed below] |
| New code vs modification | [Ratio] | |
| Integration points | [Count] | [Which systems interact] |
| Test coverage needed | [Low / Medium / High] | |
| Existing patterns available | [Yes / Partial / No] | |

**Key files likely affected:**
- `[path/to/file1]` -- [what changes here]

### Effort Estimate

| Scenario | Days | Assumption |
|----------|------|------------|
| Optimistic | [X] | Everything goes right, no surprises |
| Expected | [Y] | Normal pace, minor issues, one round of review |
| Pessimistic | [Z] | Significant unknowns surface, blocked for a day |

**Recommended budget: [Y days]**

### Confidence: [High / Medium / Low]

[Explain which factors drive the confidence level.]

### Risk Factors

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|

### Dependencies

| Dependency | Status | Impact if Delayed |
|-----------|--------|-------------------|

### Suggested Breakdown

| # | Sub-task | Estimate | Notes |
|---|----------|----------|-------|
| 1 | [Research / spike] | [X days] | |
| 2 | [Core implementation] | [X days] | |
| 3 | [Testing and validation] | [X days] | |
| | **Total** | **[Y days]** | |

### Notes and Assumptions
- [Key assumption that affects the estimate]
- [Any caveats about scope boundaries]
```

### Summary Output
```
**Recommended budget**: [Y days] (expected scenario)
**Confidence**: [High / Medium / Low]
**Biggest risk factor**: [single biggest risk]
```

---

## Phase 5: Next Steps

- If confidence is **Low**:
  > "Recommend a time-boxed spike (`/prototype`) before committing."
- If task > 10 days:
  > "Recommend breaking into smaller stories via `/create-stories`."
- To schedule:
  > "Run `/sprint-plan update` to add to next sprint."

### Guidelines

- **Always give a range** (optimistic/expected/pessimistic), never a single number
- **Recommended budget = expected estimate**, not optimistic
- **Round to half-day increments** — estimating in hours implies false precision
- **Do not pad silently** — call out risk explicitly so team can decide
