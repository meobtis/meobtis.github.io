---
name: document-translation
description: Write the edition-specific `### About this edition` (for the single translated source edition) and `### About this translation` inside a standalone English translation file in meobtis-en/en/, then sync it into meobtis-en/interlinear/.
---

# Document an English Translation (`### About this translation`)

Every English translation in `meobtis-en/en/*.md` and its companion `meobtis-en/interlinear/*.md` is a standalone Markdown file. `scripts/sync-intros.mjs` syncs shared `### Background` and `### Summary` from `meobtis.github.io/works/<slug>.md` into `en/*.md`, preserves `### About this edition` and `### About this translation`, and mirrors the complete standalone `## Introduction` into `interlinear/*.md`.

## Rules

1. **Name ONLY the edition actually translated.** Copy/adapt `### About this edition` strictly from the single Sanskrit edition named in this translation's front matter (`edition:`, `book_id:`, or `gretil_id:`). Never discuss other editions that were not used.
2. **State facts directly observed in the translation file:**
   - Link to the exact source Sanskrit edition on MEOBTIS (`https://meobtis.github.io/read/<source>/<id>/`).
   - State literally what scope the translation covers (all chapters/sections, or specific folios/sections if a partial witness — verified directly from the file's headings and boundaries).
   - State factual translation notes: glossing conventions actually used in the file, whether a four-line interlinear view exists in `meobtis-en/interlinear/`, and any textual emendations recorded in footnotes. Do not mention internal tooling (such as `kavi` or "Produced with kavi")—comment only on the translation itself.
3. **Zero opinions, zero self-promotion, zero memory.** Never appraise the translation or the text. Never add recursive `/translations/` links.
4. **Partial witness / specific recension:** If the translated source edition has `summary_override: true`, keep the same literal witness-specific `summary:` and `### Summary` verified from the translated text.
5. **Sync and verify:** Run `MEOBTIS_SOURCES_DIR=.. node scripts/sync-intros.mjs --work <slug>` and `--check` (0 errors, 0 drift), and verify the English and interlinear translation bodies are unchanged byte-for-byte.
