---
name: research-work
description: Research a Buddhist Sanskrit work from the actual text and recent scholarship and write its canonical work-level introduction in works/<slug>.md. Enforces starting from and revalidating any existing intro, zero reliance on memory, relaxed informal flowing prose (no walls of facts, no academic stiffness), pure external context in Background (no summary overlap, no editions/manuscripts, explained scholar views), and non-plot-summary literal key points in Summary.
---

# Research a Work (`works/<slug>.md`)

Canonical work-level introductions live in `works/<slug>.md` inside `meobtis.github.io`. `scripts/sync-intros.mjs` syncs their shared `### Background`, `### Summary`, `parallels:`, and filtered APA 7 footnotes into every Sanskrit edition `.md` file and `meobtis-en/{en,interlinear}/*.md`, where each standalone file keeps its own `### About this edition` (and, for translations, `### About this translation`).

## Core principles

1. **Start from the existing intro, then revalidate everything — never rely on memory.**
   - If `src/content/introductions/<slug>.md` exists, read it first as your starting point and research leads, then **independently revalidate every claim, date, citation, and parallel** against live recent scholarship. Drop anything that cannot be verified or relies on `84000` in prose.
   - Never rely on your own memory for Buddhist studies dates, theories, citations, or text contents — prefer recent scholarship verified live in this session.
   - Every detail in `summary:` and `### Summary` must come from directly reading the actual text on disk.
   - **Less is more:** If reliable information cannot be found, omit it or state so plainly.

2. **Relaxed, informal, flowing prose — never academic stiffness or walls of facts.**
   - Write naturally for an interested reader about to open the text, not as an encyclopaedia entry or academic note-cards.
   - Use plain, everyday English and smooth transitions between ideas. Avoid stiff academic wording (e.g. `palaeographically`, `epigraphically`, `monastic norms`, `visionary motifs`, `sectarian polemics`, `Much of the scholarly interest…`).
   - Use **flowing prose paragraphs** for `### Background` (never telegraphic note-card lists). In `### Summary`, natural-sentence bullet points are welcome for listing key teachings clearly, as long as each point reads smoothly rather than as cramped shorthand. Give ideas room to breathe rather than packing several facts into one semicolon-heavy sentence.
   - **Say what needs to be said, and no more** — do not impose an arbitrary word limit.
   - Avoid cluttering prose with parenthetical Sanskrit on every noun; include a Sanskrit term only when it genuinely helps the reader.

3. **Do not state the obvious or add unrelated detours.**
   - Never call a text "a Buddhist Sanskrit sūtra/text" — every work in MEOBTIS is one. Just write "a sūtra", "a verse treatise", "a Vinaya chapter", etc.
   - Do not write filler like "its author and exact date of composition are unknown" (true of nearly all canonical texts); mention authorship or dating only when scholarship offers specific evidence or attribution.
   - Do not drag in outdated scholarly models or unrelated historiographical contrasts ("rather than a sudden sectarian break…") — stick strictly to context relevant to **this text**.

4. **Strict separation between `### Background` and `### Summary`:**
   - **`### Background` — external context of the text itself (no summary overlap, no editions/manuscripts, no opinions):**
     - Focus strictly on **the text itself**: its historical and geographical setting, canonical or literary place, parallel versions in other languages (Pāli, Chinese, Tibetan, Gāndhārī), related texts, classical commentaries, and how scholars view its place in Buddhist history.
     - **Explain every scholar you cite:** Whenever you mention a scholar, explain their actual viewpoint clearly in plain, informal language. Never drop a bare citation or throwaway one-liner, and never cite a paper whose argument you could not access.
     - **Cite every specific historical claim** (dates, translations, commentaries, scholarly views) with a verified inline footnote.
     - **Do not summarise what happens or what is taught inside the text** — keep all content summaries in `### Summary`.
     - **Do not discuss individual manuscripts, surviving copies, shelfmarks, collections, modern published editions, or digital repositories** — those belong exclusively in each edition's own `### About this edition`.
   - **`### Summary` and front-matter `summary:` — structure, participants, and key teachings (NEVER a plot summary, NEVER inferences, NEVER opinions):**
     - Open with a short, natural paragraph giving the **overall structure, setting, and principal participants**, followed by **the key points and teachings explicitly given by the Buddha or speakers**—either in relaxed prose paragraphs or clear, natural-sentence bullet points, directly from the text on disk.
     - **Never write a plot summary:** Do not narrate events scene by scene ("When X happens…", "Later…", "Back at Jetavana…", "Once the king…") and leave out minor narrative incidents, side-episodes, and rhetorical hyperboles.
     - **No inferences and no opinions:** Do not invent editorial framing ("its core teaching centres on…", "it emphasises…") and use zero evaluative adjectives (`famous`, `celebrated`, `influential`, `foundational`, `best-known`, `remarkable`, `striking`, `exemplary`, `profound`, `surpassing`, `masterpiece`, etc.).

5. **Scope, `84000`, and mandatory terminology.**
   - `works/<slug>.md` contains ONLY `### Background` and `### Summary` (plus front-matter `title`, `english_title`, `refs`, `summary`, optional `parallels`, `updated`). No `### Additional notes` about editions, no digital repository names (`GRETIL`, `DSBC`, `BDRC`, `TITUS`, `SARIT`, `ARIRIAB`), no `/translations/` self-links.
   - `84000.co` (Tibetan Kangyur) may appear **only** in `parallels:` with `tradition: tibetan` when verified as published (never "In Progress"). Never cite 84000 in prose.
   - Follow `/Users/christie/Repositories/Pali/kavi/docs/words-to-avoid.md` and `/Users/christie/Repositories/Pali/kavi/src/kavi/glossaries/sanskrit.txt` (`bhikṣu` never `monk`; `awakening` never `enlightenment`; `contingent coarising` never `dependent origination`/`arising`; `realisations` never `noble truths`; `collections` never `aggregates`; `fuel` never `clinging`; `progress`/`practice`/`precepts` never `training`; `focus`/`mental disposition`/`mental cultivation`/`contemplation` never `meditation`/`meditative`; `extinguishment`; `dissatisfaction`; British/Australian spelling). Published titles in APA 7 footnotes stay as published.

## Procedure

### Step 1: Gather starting points on disk

1. Look up the work in `src/data/catalog.json` (and `src/data/translations.json` if translated) to get all `refs:` and the path to the fullest text on disk.
2. If `src/content/introductions/<slug>.md` exists, read it as your starting point for research leads (scholars, parallels, dates, commentaries) — keeping in mind that every single claim and citation must be revalidated independently.

### Step 2: Read the actual text on disk (for `summary:` and `### Summary`)

- Read the actual text on disk (complete file if ≤ 1,000 lines; or all headings + opening + closing + representative sections across the whole text if longer).
- Identify: (a) overall structure, setting, and principal participants; (b) the main points and teachings explicitly stated by the Buddha or speakers (leaving out minor plot episodes).
- Draft `summary:` (1 plain, literal sentence, ≤ 300 chars) and `### Summary` in relaxed prose or clear, natural-sentence bullet points.

### Step 3: Revalidate and research (for `### Background` and `parallels:`)

Run **6–12 focused, single-angle web searches** across two passes (no broad `OR` chains; do not loop chasing paywalled full texts; prefer recent scholarship; check `/Volumes/Cloud/ChrisTham/Buddhism` if mounted):
1. **Pass 1:** Revalidate the key scholars, claims, and parallels from the existing intro (dropping anything that cannot be verified or relies solely on `84000`), and search for recent specialist scholarship on the text's canonical placement, date/provenance, parallel traditions (Pāli, Chinese, Tibetan, Gāndhārī), and classical commentaries.
2. **Pass 2:** Follow up on each scholar you plan to cite to verify both their specific viewpoint about *this text* and exact APA 7 bibliographic metadata (authors, year, exact title, journal/volume/issue/pages or publisher, verified URL/DOI if live).
3. **Parallel URLs:** Verify every parallel URL live using MEOBTIS's standard formats:
   - Pāli: `https://tipitaka2500.github.io/tipitaka/...` (and `https://tidipa.github.io/...` for Chris Tham's translations)
   - Chinese: `https://cbetaonline.dila.edu.tw/en/TXXXX_NNN`
   - Tibetan: `https://84000.co/translation/toh...` (only when verified as published)

### Step 4: Write `works/<slug>.md` and check against every rule

Use [template.md](template.md). Before finishing, read your draft aloud as a general reader and verify:
- Does it read naturally and informally, in flowing prose rather than a stiff wall of facts or telegraphic bullets?
- Is `### Background` completely free of plot/teaching summaries, individual manuscripts/copies/shelfmarks, modern edition histories, outdated detours, and unexplained scholar citations?
- Does every specific historical claim in `### Background` carry a verified inline footnote?
- Is `### Summary` strictly focused on overall structure, participants, and key teachings—with zero scene-by-scene plot narration, zero minor side-episodes, zero thematic inferences, and zero evaluative adjectives?

### Step 5: Sync and verify

```bash
MEOBTIS_SOURCES_DIR=.. node scripts/sync-intros.mjs --work <slug>
MEOBTIS_SOURCES_DIR=.. node scripts/sync-intros.mjs --work <slug> --check
```
Both must exit with **0 errors, 0 drift**.
