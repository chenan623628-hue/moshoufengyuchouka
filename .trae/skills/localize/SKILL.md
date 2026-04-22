---
name: localize
description: "Full localization pipeline: scan for hardcoded strings, extract and manage string tables, validate translations, generate translator briefings, run cultural/sensitivity review, manage VO localization, test RTL/platform requirements, enforce string freeze, and report coverage. Use when preparing or managing game localization."
---

## Localization Pipeline — Complete Localization Workflow

Localization is not just translation — it is the **full process** of making a game
feel native in every language and region. This skill covers:

**Modes:**
- `scan` — Find hardcoded strings and localization anti-patterns (read-only)
- `extract` — Extract strings and generate translation-ready tables
- `validate` — Check translations for completeness, placeholders, and length
- `status` — Coverage matrix across all locales
- `brief` — Generate translator context briefing document
- `cultural-review` — Flag culturally sensitive content
- `vo-pipeline` — Manage voice-over localization
- `rtl-check` — Validate RTL language layout
- `freeze` — Enforce string freeze before translation
- `qa` — Full localization QA cycle before release

If no subcommand provided, output usage and stop.

---

## Mode: scan — Find Hardcoded Strings

Search `src/` for hardcoded user-facing strings:

### String Literals Not Wrapped
- String literals in UI code not wrapped in localization function:
  - `tr()`, `Tr()`, `NSLocalizedString`, `GetText`, etc.

### Localization Anti-Patterns
| Anti-Pattern | Why It's a Problem |
|--------------|-------------------|
| Concatenated strings | Should be parameterized with named placeholders |
| Positional placeholders | `%s`, `%d` vs named `{playerName}` |
| Format strings mixing locale-sensitive data | Numbers, dates, currencies need locale-aware formatting |
| Date/time without locale-aware functions | Format varies by region |
| Number formatting without locale awareness | `1,000` vs `1.000` |
| Text embedded in images/textures | Cannot be translated |
| LTR assumptions in string logic | Gender/plurality baked in |
| Hardcoded punctuation | Exclamation styles vary by locale |

Report all findings with file paths and line numbers.
**This mode is read-only** — no files are written.

---

## Mode: extract — Extract String Table

### Process
1. Scan all source files for localized string references
2. Compare against existing string table in `assets/data/strings/`
3. Generate new entries for strings not yet keyed

### Key Naming Convention
`[category].[subcategory].[description]`

Examples:
- `ui.hud.health_label`
- `dialogue.npc.merchant.greeting`
- `menu.main.play_button`

### Each Entry Must Include
```json
{
  "key": {
    "text": "Source text",
    "context": {
      "location": "Where it appears (screen, scene)",
      "max_length": 30,
      "placeholders": {
        "{playerName}": "Player's chosen display name"
      },
      "gender_context": "if applicable",
      "plural_context": "if applicable"
    }
  }
}
```

### Ask to Write
Present the diff of new strings.
Ask: "May I write these new entries to `assets/data/strings/strings-en.json`?"

If yes, write only the diff (new entries), not full replacement.

---

## Mode: validate — Check Translations

Read all string table files in `assets/data/strings/`.
For each locale, check:

| Check | Description |
|-------|-------------|
| **Completeness** | Key exists in source (en) but no translation |
| **Placeholder mismatches** | Source has `{name}` but translation omits or adds extras |
| **String length violations** | Translation exceeds character limit in source `context` |
| **Plural form count** | Locale requires N plural forms; translation provides fewer |
| **Orphaned keys** | Translation exists but nothing in `src/` references the key |
| **Stale translations** | Source string changed after translation written |
| **Encoding** | Non-ASCII characters present and font atlas supports them |

Report validation results grouped by locale and severity.
**This mode is read-only.**

---

## Mode: status — Coverage Matrix

Generate coverage status across all locales:

```markdown
## Localization Status
Generated: [Date]
String freeze: [Active / Not yet called / Lifted]

| Locale | Total | Translated | Missing | Stale | Coverage |
|--------|-------|-----------|---------|-------|----------|
| en (source) | [N] | [N] | 0 | 0 | 100% |
| [locale] | [N] | [N] | [N] | [N] | [X]% |

### Issues
- [N] hardcoded strings found in source code (run /localize scan)
- [N] strings exceeding character limits
- [N] placeholder mismatches
- [N] orphaned keys
- [N] strings added after freeze was called (freeze violations)
```

**This mode is read-only.**

---

## Mode: brief — Translator Briefing

Generate context briefing for external translation team.

### Read Source Material
- `design/gdd/` — game genre, tone, setting, character names
- `assets/data/strings/strings-en.json` — source string table
- `design/narrative/` — lore and narrative documents

### Brief Format
```markdown
# Translator Brief — [Game Name] — [Locale]

## Game Overview
[2-3 paragraph summary of the game, genre, tone, and audience]

## Tone and Voice
- **Overall tone**: [e.g., "Darkly comic, not slapstick — think Terry Pratchett, not Looney Tunes"]
- **Player address**: [e.g., "Second person, informal. Never formal 'vous' — always 'tu' for French"]
- **Profanity policy**: [e.g., "Mild — PG-13 equivalent. Match intensity to source."]
- **Humour**: [e.g., "Wordplay exists — if a pun cannot translate, invent an equivalent local joke."]

## Character Glossary
| Name | Role | Personality | Notes |
|------|------|-------------|-------|
| [Name] | [Role] | [Personality] | [Do not translate / transliterate as X] |

## World Glossary
| Term | Meaning | Notes |
|------|---------|-------|
| [Term] | [What it means] | [Keep in English / translate as X] |

## Do Not Translate List
- [Game name]
- [UI terms that match in-engine labels]
- [Brand or trademark names]

## Placeholder Reference
| Placeholder | What it represents | Example |
|-------------|-------------------|---------|
| `{playerName}` | Player's chosen display name | "Shadowblade" |
| `{count}` | Integer quantity | "3" |

## Character Limits
Tight UI fields with hard limits are marked in the string table `context` field.
Where no limit is stated, target ±30% of the English length as a guideline.

## Contact
Direct questions to: [placeholder for user/team contact]
Delivery format: JSON, same schema as strings-en.json
```

Ask: "May I write this translator brief to `production/localization/translator-brief-[locale]-[date].md`?"

---

## Mode: cultural-review — Cultural Sensitivity

Audit content for cultural sensitivity across target locales.

### Content Areas to Review

| Area | Examples |
|------|----------|
| **Symbols and gestures** | Thumbs up, OK hand, peace sign — meanings vary |
| **Religious/spiritual symbols** | In art, UI, or audio |
| **National flags/maps** | Disputed territories |
| **Colours** | White (mourning in Asia), green (political), red (luck vs danger) |
| **Numbers** | 4 (death in JP/CN), 13, 666 in UI |
| **Humour and idioms** | Idioms that translate as offensive |
| **Bodily humour** | Inappropriate in some markets (JP, DE, Middle East) |
| **Content ratings** | Blood colour, gore, drug references — region-specific variants |
| **Names and representations** | Offensive names, stereotyped representations |

### Findings Format
```
| Finding | Locale(s) Affected | Severity | Recommended Action |
|---------|--------------------|----------|--------------------|
| [Description] | [Locale] | [BLOCKING / ADVISORY / NOTE] | [Change / Flag for review / Accept] |
```

- **BLOCKING** = must fix before shipping that locale
- **ADVISORY** = recommend change
- **NOTE** = informational only

Ask: "May I write this cultural review report to `production/localization/cultural-review-[date].md`?"

---

## Mode: vo-pipeline — Voice-Over Localization

Manage VO localization process:

### Sub-modes
- `vo-pipeline scan` — identify all dialogue lines requiring VO
- `vo-pipeline script` — generate recording scripts with director notes
- `vo-pipeline validate` — check recorded VO files present and correctly named
- `vo-pipeline integrate` — verify VO files correctly referenced

### VO Recording Manifest
```
## VO Recording Manifest — [Date]

| Key | Character | Source Line | Status |
|-----|-----------|-------------|--------|
| dialogue.npc.merchant.greeting | Merchant | "Welcome, traveller." | Recorded |
| dialogue.npc.merchant.haggle | Merchant | "That's my final offer." | Needs recording |
```

### VO Script Format
For each character, grouped by scene:
- Character name and brief personality note
- Full dialogue line with pronunciation guide
- Emotion/direction note (`[Warm, welcoming]`, `[Annoyed, clipped]`)
- Conversation context ("Player just said X")

Ask: "May I write the VO recording scripts to `production/localization/vo-scripts-[locale]-[date].md`?"

---

## Mode: rtl-check — Right-to-Left Validation

Right-to-left languages (Arabic, Hebrew, Persian, Urdu) require layout mirroring.

### Check Areas

| Area | What to Verify |
|------|---------------|
| **Layout mirroring** | RTL layout enabled in engine, UI containers auto-mirror |
| **Progress bars/indicators** | Mirror correctly in RTL |
| **Text rendering** | Fonts support Arabic/Hebrew, ligatures correct |
| **Numbers** | Eastern Arabic numerals where required |
| **String assembly** | No concatenations assuming LTR order |
| **Placeholder positions** | Work correctly when sentence structure reversed |
| **Directional icons** | Need mirrored variants? |
| **Text-in-image assets** | Need RTL versions? |

### Grep Patterns to Check
- Engine-specific RTL flags in scene/prefab files
- `HBoxContainer`, `LinearLayout`, `HorizontalBox` nodes — verify layout_direction
- String concatenation with `+` near dialogue or UI code

Report findings. Flag BLOCKING vs ADVISORY.

Ask: "May I write this RTL check report to `production/localization/rtl-check-[date].md`?"

---

## Mode: freeze — String Freeze

String freeze locks the source (English) string table so translations can proceed
without the source changing.

### Pre-Freeze Checklist
```
[ ] All planned UI screens are implemented
[ ] All dialogue lines are final (no further narrative revisions)
[ ] All system strings (error messages, tutorial text) are complete
[ ] /localize scan shows zero hardcoded strings
[ ] /localize validate shows no placeholder mismatches in source (en)
[ ] Marketing strings (store description, achievements) are final
```

### Call Freeze
Use `AskUserQuestion`:
- Prompt: "Are all items above confirmed? Calling string freeze locks the source table."
- Options: `[A] Yes — call string freeze now` / `[B] No — I still have strings to add`

If [A], write `production/localization/freeze-status.md`:
```markdown
# String Freeze Status

**Status**: ACTIVE
**Called**: [date]
**Called by**: [user]
**Total strings at freeze**: [N]

## Post-Freeze Changes
[Any strings added or modified after freeze are listed here automatically]
```

### Freeze Lift
If argument includes `lift`: update status to `LIFTED`, record reason and date.
Warn: "Lifting the freeze requires re-translation of all modified strings."

### Freeze Violation Detection
When `extract` mode finds new/modified strings and freeze is active:
> "⚠️ String freeze is active. [N] new/modified strings have been added. These are freeze violations. Notify your localization vendor before proceeding."

---

## Mode: qa — Localization QA

Localization QA is a dedicated pass after translations are delivered.
This is **not** the same as `/validate` (which checks completeness).
This is a **structured playthrough-based quality check**.

### QA Plan Coverage

| Area | Description |
|------|-------------|
| **Functional string check** | Every string displays without truncation, placeholder errors, encoding corruption |
| **UI overflow check** | Translated strings exceeding UI bounds |
| **Contextual accuracy** | 10% sample reviewed in-game for natural phrasing |
| **Cultural review items** | Verify all BLOCKING items resolved |
| **VO sync check** | Lip sync or subtitle timing acceptable after translation |
| **Platform cert requirements** | Age ratings text, legal notices, ESRB/PEGI/CERO text |

### QA Verdict Format
```
## Localization QA Verdict — [Locale]

**Status**: PASS / PASS WITH CONDITIONS / FAIL
**Reviewed by**: localization-lead
**Date**: [date]

### Findings
| ID | Area | Description | Severity | Status |
|----|------|-------------|----------|--------|
| LOC-001 | UI Overflow | "Settings" button text overflows on [Screen] | BLOCKING | Open |

### Conditions (if PASS WITH CONDITIONS)
- [Condition 1 — must resolve before ship]

### Sign-Off
[ ] All BLOCKING findings resolved
[ ] Producer approves shipping [Locale]
```

Ask: "May I write this localization QA report to `production/localization/loc-qa-[locale]-[date].md`?"

---

## Recommended Workflow

```
/localize scan            → find hardcoded strings
/localize extract         → build string table
/localize freeze          → lock source before sending to translators
/localize brief           → generate translator briefing document
[Send to translators]
/localize validate        → check returned translations
/localize cultural-review → flag culturally sensitive content
/localize rtl-check       → if shipping Arabic / Hebrew / Persian
/localize vo-pipeline     → if shipping dubbed VO
/localize qa              → full localization QA pass
```

---

## Rules

- English (en) is always the source locale
- Every string table entry must include `context` field
- Never modify translation files directly — generate diffs for review
- Character limits must be defined per-UI-element
- String freeze must be called before sending to translators
- RTL support must be designed in from the start
- Cultural review is required for any locale sold commercially
- VO scripts must include director notes
