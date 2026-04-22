---
name: create-control-manifest
description: "After architecture is complete, produces a flat actionable rules sheet for programmers — what you must do, what you must never do, per system and per layer. Extracted from all Accepted ADRs, technical preferences, and engine reference docs. More immediately actionable than ADRs (which explain why)."
---

## Create Control Manifest — Programmer's Quick Reference

The Control Manifest is a **flat, actionable rules sheet** for programmers.
It answers:
- *What do I do?*
- *What must I never do?*

Organized by architectural layer, extracted from all Accepted ADRs,
technical preferences, and engine reference docs.

Where ADRs explain **why**, the manifest tells you **what**.

**Output:** `docs/architecture/control-manifest.md`

**When to run:**
- After `/architecture-review` passes and ADRs are in Accepted status
- Whenever new ADRs are accepted
- Whenever existing ADRs are revised

---

## Phase 1: Load All Inputs

### ADRs
- Glob `docs/architecture/adr-*.md` and read every file
- Filter to only **Accepted** ADRs (Status: Accepted)
- Skip Proposed, Deprecated, Superseded
- Note ADR number and title for every rule sourced

### Technical Preferences
- Read `.trae/skills/godot-setup/SKILL.md` (or equivalent)
- Extract: naming conventions, performance budgets, approved libraries/addons, forbidden patterns

### Engine Reference
- Read any engine version docs or technical preferences
- Forbidden APIs / deprecated features
- Engine-recommended patterns

Report: `Loaded [N] Accepted ADRs, engine: [name + version].`

---

## Phase 2: Extract Rules from Each ADR

For each Accepted ADR, extract:

### Required Patterns (from "Implementation Guidelines")
- Every "must", "should", "required to", "always" statement
- Every specific pattern or approach mandated

### Forbidden Approaches (from "Alternatives Considered")
- Every alternative explicitly rejected
- "never use X because Y"

### Performance Guardrails (from "Performance Implications")
- Budget constraints: "max N ms per frame for this system"
- Memory limits: "this system must not exceed N MB"

### Engine API Constraints (from "Engine Compatibility")
- Post-cutoff APIs that require verification
- Verified behaviours that differ from default assumptions
- API fields or methods that behave differently

### Layer Classification
Classify each rule by architectural layer:
- **Foundation**: Scene management, event architecture, save/load, engine init
- **Core**: Core gameplay loops, main player systems, physics/collision
- **Feature**: Secondary systems, secondary mechanics, AI
- **Presentation**: Rendering, audio, UI, VFX, shaders

---

## Phase 3: Add Global Rules

Combine rules that apply to all layers:

### From Technical Preferences
- Naming conventions (classes, variables, signals/events, files, constants)
- Performance budgets (target framerate, frame budget, draw call limits, memory ceiling)

### Forbidden APIs
- All deprecated APIs → Forbidden API entries

### Approved Libraries
- Approved libraries/addons and their purposes

### Forbidden Patterns
- Any explicitly forbidden patterns

---

## Phase 4: Present Rules Summary Before Writing

```
## Control Manifest Preview
Engine: [name + version]
ADRs covered: [list ADR numbers]
Total rules extracted:
  - Foundation layer: [N] required, [M] forbidden, [P] guardrails
  - Core layer: [N] required, [M] forbidden, [P] guardrails
  - Feature layer: ...
  - Presentation layer: ...
  - Global: [N] naming conventions, [M] forbidden APIs, [P] approved libraries
```

Ask: `Does this look complete? Any rules to add or remove before I write the manifest?`

---

## Phase 5: Write the Control Manifest

Ask: `May I write this to docs/architecture/control-manifest.md?`

### Manifest Format
```markdown
# Control Manifest

> **Engine**: [name + version]
> **Last Updated**: [date]
> **Manifest Version**: [date]
> **ADRs Covered**: [ADR-NNNN, ADR-MMMM, ...]
> **Status**: Active — regenerate with `/create-control-manifest` when ADRs change

This manifest is a programmer's quick-reference extracted from all Accepted ADRs,
technical preferences, and engine reference docs. For the reasoning behind each
rule, see the referenced ADR.

---

## Foundation Layer Rules

*Applies to: scene management, event architecture, save/load, engine initialisation*

### Required Patterns
- **[rule]** — source: [ADR-NNNN]

### Forbidden Approaches
- **Never [anti-pattern]** — [brief reason] — source: [ADR-NNNN]

### Performance Guardrails
- **[system]**: max [N]ms/frame — source: [ADR-NNNN]

---

## Core Layer Rules

*Applies to: core gameplay loop, main player systems, physics, collision*

### Required Patterns
...

### Forbidden Approaches
...

### Performance Guardrails
...

---

## Feature Layer Rules

*Applies to: secondary mechanics, AI systems, secondary features*

### Required Patterns
...

### Forbidden Approaches
...

---

## Presentation Layer Rules

*Applies to: rendering, audio, UI, VFX, shaders, animations*

### Required Patterns
...

### Forbidden Approaches
...

---

## Global Rules (All Layers)

### Naming Conventions
| Element | Convention | Example |
|---------|-----------|---------|
| Classes | [from technical-preferences] | [example] |
| Variables | [from technical-preferences] | [example] |
| Signals/Events | [from technical-preferences] | [example] |
| Files | [from technical-preferences] | [example] |
| Constants | [from technical-preferences] | [example] |

### Performance Budgets
| Target | Value |
|--------|-------|
| Framerate | [from technical-preferences] |
| Frame budget | [from technical-preferences] |
| Draw calls | [from technical-preferences] |
| Memory ceiling | [from technical-preferences] |

### Approved Libraries / Addons
- [library] — approved for [purpose]

### Forbidden APIs ([engine version])
These APIs are deprecated or unverified:
- `[api name]` — deprecated since [version]
- Source: engine reference docs

### Cross-Cutting Constraints
- [constraint that applies everywhere]
```

---

## Phase 6: Suggest Next Steps

After writing the manifest:

- If epics/stories don't exist yet:
  > "Run `/create-epics layer: foundation` then `/create-stories [epic-slug]` — programmers can now use this manifest when writing story implementation notes."
- If this is a regeneration:
  > "Updated. Recommend notifying the team of changed rules — especially any new Forbidden entries."

---

## Collaborative Protocol

1. **Load silently** — read all inputs before presenting anything
2. **Show summary first** — let user see scope before writing
3. **Ask before writing** — always confirm before creating/overwriting
4. **Source every rule** — never add a rule without a source ADR/preference/doc
5. **No interpretation** — extract rules as stated; don't paraphrase to change meaning
