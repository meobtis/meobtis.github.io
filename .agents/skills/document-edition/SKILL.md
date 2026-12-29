---
name: document-edition
description: Write the edition-specific `### About this edition` section (and optional partial-witness `summary_override`) inside a standalone Sanskrit edition Markdown file, strictly from that file's own metadata and verified printed-edition records.
---

# Document a Sanskrit Edition (`### About this edition`)

Every Sanskrit edition `.md` file in the MEOBTIS source repositories (`gretil`, `dsbc`, `bdrc`, `sarit`, `titus`, `iriab`, `nagarjuna`, `mahavastu`, `schoyen`, `wikisource`) is standalone. `scripts/sync-intros.mjs` supplies the shared `### Background` and `### Summary` from `meobtis.github.io/works/<slug>.md`, while the edition file itself owns `### About this edition` (and, for partial witnesses or distinct recensions, a witness-specific `summary_override`).

## Rules

1. **Read ONLY this edition's own file.** Inspect the YAML front matter (`source_edition`, `bibliography`, `technical_details`, `contributors`, `manuscript`, `omitted`, `conventions`, `rebuilt_from`, `source_url`, `bdrc_id`, `gretil_id`, `book_id`, etc.) plus the opening, headings, and closing of the file.
2. **Never rely on memory.** Do not attribute a printed edition, editor, year, or typist unless it appears in this file's front matter or a verified record for this exact file. If the metadata names no printed edition, state plainly: *"The source record names no printed edition."*
3. **Talk ONLY about this edition.** Never describe other editions or link to translations. Never include `### About this translation`.
4. **Zero opinions.** State facts plainly: printed source (if named), manuscript witness (if named), who keyed/proofread/converted it (if named), and what is included or omitted (e.g., apparatus/notes omitted, parentheses kept/removed, Devanāgarī vs romanised).
5. **Partial witnesses / distinct recensions only:** If this file preserves only part of the work (e.g., specific folios, Varga E only, short vs extended recension), set `summary_override: true` and write a strictly literal `summary:` + `### Summary` verified directly from the actual text of THIS file.
6. **Cite the source record** as an APA 7 footnote inside `## Introduction` (and verify any printed edition citation via web search before adding bibliographic details not already in front matter).
7. **Sync and verify:** Run `MEOBTIS_SOURCES_DIR=.. node scripts/sync-intros.mjs --work <slug>` and `--check` (must report 0 errors, 0 drift). Verify the Sanskrit text body below `## Introduction` is unchanged byte-for-byte.
