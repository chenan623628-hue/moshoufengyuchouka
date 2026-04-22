---
name: content-audit
description: "Audit GDD-specified content counts against implemented content. Identifies what's planned vs built. Use when auditing content progress, identifying implementation gaps, or verifying content coverage against design specifications."
---

## Content Audit — Planned vs Implemented Content

This skill audits **content progress** by comparing what the GDD specifies
against what has actually been implemented in the codebase. It answers:
*How complete is our content relative to our design?*

**When to run:**
- Mid-sprint to assess content progress
- Before a content milestone
- When planning content work
- To identify scope creep vs planned scope

**Output:** Content gap report with implementation status per system.

---

## Phase 1 — Context Gathering

### Read Systems Index
Read `design/gdd/systems-index.md` for:
- Full list of systems
- MVP/priority tier classification
- Blocking dependencies between systems

### L0 Pre-Scan (Full Audit Mode)
Grep all GDD files for content-count keywords:
- `## Summary` sections
- "N enemies", "N levels", "N items", "N abilities"
- "enemy types", "item types", "weapon types"

Only full-read GDDs that matched content-count keywords.
GDDs with no content-count language are noted as "No auditable content counts".

### Full-Read In-Scope GDDs
For each GDD (or single system GDD if specified), extract:
- Explicit content counts: "N enemies", "5 levels"
- Enumerated lists: bullet lists of named content pieces
- Qualitative descriptions with no counts → flag as "Unspecified"

### Build Content Inventory
```
| System | Content Type | Specified Count/List | Source GDD |
|--------|-------------|---------------------|------------|
```

---

## Phase 2 — Implementation Scan

For each content type found, scan the relevant directories:

### Levels / Areas / Maps
- Glob: `assets/**/*.tscn`, `assets/**/*.unity`, `assets/**/*.umap`
- Look for subdirectories: `levels/`, `areas/`, `maps/`, `worlds/`, `stages/`
- Count unique scene files (not UI scenes)

### Enemies / Characters / NPCs
- Glob: `assets/data/**/enemies/**`, `assets/data/**/characters/**`
- Glob: `src/**/enemies/**`, `src/**/characters/**`
- Look for: `.json`, `.tres`, `.asset`, `.yaml` data files
- Look for scene/prefab files in character subdirectories

### Items / Equipment / Loot
- Glob: `assets/data/**/items/**`, `assets/data/**/equipment/**`, `assets/data/**/loot/**`
- Look for: `.json`, `.tres`, `.asset` data files

### Abilities / Skills / Spells
- Glob: `assets/data/**/abilities/**`, `assets/data/**/skills/**`, `assets/data/**/spells/**`
- Look for: `.json`, `.tres`, `.asset` data files

### Dialogue / Conversations / Cutscenes
- Glob: `assets/**/*.dialogue`, `assets/**/*.csv`, `assets/**/*.ink`
- Grep for dialogue data files in `assets/data/`

### Quests / Missions
- Glob: `assets/data/**/quests/**`, `assets/data/**/missions/**`
- Look for: `.json`, `.yaml` definition files

---

## Phase 3 — Gap Report

### Gap Table
```
| System | Content Type | Specified | Found | Gap | Status |
|--------|-------------|-----------|-------|-----|--------|
```

### Status Categories
- **COMPLETE** — Found ≥ Specified (100%+)
- **IN PROGRESS** — Found is 50–99% of Specified
- **EARLY** — Found is 1–49% of Specified
- **NOT STARTED** — Found is 0

### High Priority Flags
Flag as HIGH PRIORITY if:
- Status is NOT STARTED or EARLY, AND
- System is MVP or Vertical Slice, OR
- System is blocking downstream systems

### Summary Metrics
- Total specified: sum of all Specified values
- Total found: sum of all Found values
- Overall gap percentage: `(Specified - Found) / Specified * 100`

---

## Phase 4 — Output

### Full Report Template
```markdown
# Content Audit — [Date]

## Summary
- **Total specified**: [N] content items across [M] systems
- **Total found**: [N]
- **Gap**: [N] items ([X%] unimplemented)
- **Scope**: [Full audit | System: name]

> Note: Counts are approximations based on file scanning.
> The audit cannot distinguish shipped content from editor/test assets.
> Manual verification is recommended for any HIGH PRIORITY gaps.

## Gap Table

| System | Content Type | Specified | Found | Gap | Status |
|--------|-------------|-----------|-------|-----|--------|

## HIGH PRIORITY Gaps

[List systems flagged HIGH PRIORITY with rationale]

## Per-System Breakdown

### [System Name]
- **GDD**: `design/gdd/[file].md`
- **Content types audited**: [list]
- **Notes**: [any caveats about scan accuracy]

## Recommendation

Focus implementation effort on:
1. [Highest-gap HIGH PRIORITY system]
2. [Second system]
3. [Third system]

## Unspecified Content Counts

The following GDDs describe content without giving explicit counts.
Consider adding counts to improve auditability:
[List of GDDs and content types with "Unspecified"]
```

---

## Phase 5 — Next Steps

- If any system is NOT STARTED and MVP-tagged:
  > "Run `/design-system [name]` to add missing content counts to the GDD before implementation begins."
- If total gap > 50%:
  > "Run `/sprint-plan` to allocate content work across upcoming sprints."
- If backlog stories needed:
  > "Run `/create-stories [epic-slug]` for each HIGH PRIORITY gap."
- If `--summary` was used:
  > "Run `/content-audit` (no flag) to write the full report to `docs/`."

---

## Collaborative Protocol

1. **Read silently first** — gather all context before presenting
2. **Flag caveats clearly** — note that file scanning is approximate
3. **Highlight HIGH PRIORITY** — call attention to MVP systems with gaps
4. **Ask before writing** — confirm before creating the audit report
