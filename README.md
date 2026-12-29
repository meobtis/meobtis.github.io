# MEOBTIS

**Markdown Editions Of Buddhist Texts In Sanskrit**: <https://meobtis.github.io>

MEOBTIS features **readable Markdown editions** of Buddhist texts in Sanskrit from multiple sources, as well as
**[English translations](https://meobtis.github.io/translations/)** of selected texts, including interlinear versions.
Some of these texts are translated into English for the first time.

The collection aims to present Buddhism as a broad movement spanning multiple perspectives and views that have evolved
over time — shaped from the beginning by soteriological aims, community support, competition with other beliefs and the
continuous need for patronage — rather than a simple divide between "early teachings" and "later additions" or a single
"true" or "pure" version of the Buddha's teachings. The site presents a non-sectarian view of Buddhism, taking a Middle
Way that avoids the extremes of Pāli and Theravādin conservatism as well as the exclusionist and revisionist
perspectives of various schools and modern Buddhism (see the [reading path](https://meobtis.github.io/path/)).

Each collection is converted to Markdown in its own repository in the
[meobtis](https://github.com/meobtis) organisation. This repository is the website that
merges them into one catalogue, organised by category, and lets you read every text.

Each text is listed **once**, with a link to every edition of it, and each link names its
source (`GRETIL`, `DSBC`, `DSBC देवनागरी`, …). IAST versions of Devanāgarī texts that were made by machine, with
[Aksharamukha](https://www.aksharamukha.com/python), are labelled `(transliterated)` (`DSBC (transliterated)`). An edition link opens a reader page that
fetches the Markdown from the source repository and renders it in the browser. **No texts
are stored in this repository or in the deployed site**, only the index
(`src/data/catalog.json`: titles, categories and links).

English translations come from [meobtis/meobtis-en](https://github.com/meobtis/meobtis-en) in the same way: the site
keeps only an index of them (`src/data/translations.json`), and each `/translations/<slug>/` page fetches its text.
Where there is an interlinear version, a switch on the page shows it in four lines: Sanskrit, grammatical analysis,
word-by-word gloss and translation.

## Editing the site

**All content is Markdown in [`src/content`](src/content), made to be edited by hand.** Page text, titles, lists and
their order live there, with structured fields in YAML front matter; the code holds layout and logic only.
[`src/content/README.md`](src/content/README.md) says which file to edit for what. `src/data/` holds only generated
indexes.

## Sources

| Source | Markdown repository | Original |
| :--- | :--- | :--- |
| GRETIL: Göttingen Register of Electronic Texts in Indian Languages | [meobtis/gretil](https://github.com/meobtis/gretil) | <https://gretil.sub.uni-goettingen.de/gretil.html> |
| DSBC: Digital Sanskrit Buddhist Canon (IAST and Devanāgarī) | [meobtis/dsbc](https://github.com/meobtis/dsbc) | <https://www.dsbcproject.org> |
| SARIT: Search and Retrieval of Indic Texts (TEI critical editions) | [meobtis/sarit](https://github.com/meobtis/sarit) | <https://sarit.indology.info> |
| Schøyen: one text transcribed from *Buddhist Manuscripts in the Schøyen Collection* (ed. J. Braarvig) | [meobtis/schoyen](https://github.com/meobtis/schoyen) | <https://www.hermesbooks.no/downloads> |
| Archive Nepal: Nepalbhasa manuscripts, as transcribed on Wikisource | [meobtis/wikisource](https://github.com/meobtis/wikisource) | <https://www.archivenepal.org> |
| Critical editions of works of Nāgārjuna (Ye Shaoyong; Li Xuezhu; Phurtsham; Yonezawa) | [meobtis/nagarjuna](https://github.com/meobtis/nagarjuna) | printed editions, named in each text |
| *The Mahāvastu: A New Edition* (Katarzyna Marciniak) | [meobtis/mahavastu](https://github.com/meobtis/mahavastu) | printed edition, named in each text |
| ARIRIAB (Annual Report of the International Research Institute for Advanced Buddhology) and *St Petersburg Sanskrit Fragments* | [meobtis/iriab](https://github.com/meobtis/iriab) | printed editions, named in each text |
| BDRC: e-texts of the Buddhist Digital Resource Center | [meobtis/bdrc](https://github.com/meobtis/bdrc) | <https://www.bdrc.io> |
| TITUS: Thesaurus Indogermanischer Text- und Sprachmaterialien | [meobtis/titus](https://github.com/meobtis/titus) | <https://titus.uni-frankfurt.de/texte/texte2.htm#buskt> |

**The source repositories are meant to be complete; this website decides what to show.** A repository has every text of
its source, whatever the subject (what is still missing is recorded in that repository's README), with the metadata a site needs, for example `buddhist: true` or `false` in `meobtis/sarit`. The
catalogue builder (`scripts/catalog`) then chooses what MEOBTIS indexes and merges editions of the same work. For SARIT it
indexes the Buddhist texts (23 of 83). For GRETIL it indexes the texts in its two Buddhist sections and eight editions of
Buddhist works that GRETIL files elsewhere, listed in [`sources/gretil.md`](src/content/sources/gretil.md) (366 of 826).
Of the DSBC it leaves out books marked not Buddhist (`buddhist: false`) or without a text (`no_text: true`). Of BDRC it
indexes the Buddhist e-texts in Sanskrit, or Sanskrit mixed with another language, in Latin or Devanāgarī script, and
leaves out later copies of an identical text (`duplicate_of`). Of the Wikisource transcriptions it indexes the Buddhist
ones in Sanskrit or mixed with Newar. The others stay in their repositories.

Other collections that are not indexed (the rest of the Schøyen Collection, Nepalese manuscript images, DCS, BuddhaNexus and more) are described, with links, on the site's *Other collections* page: `src/content/docs/about/collections.mdx`, with one file per collection in `src/content/other-collections/`.

The texts are subject to their sources' terms. Each source's terms and credit are in its file in
[`src/content/sources`](src/content/sources), and the site shows them on the About page and on every reader page.

## How it works

```mermaid
flowchart LR
    G["The source repositories<br/>(see Sources)<br/>Markdown + front matter"] --> B
    B["pnpm run catalog<br/>scripts/catalog/build.mjs"] --> C["src/data/catalog.json"]
    E["meobtis/meobtis-en<br/>translations"] --> T["pnpm run translations<br/>scripts/translations.mjs"]
    T --> J["src/data/translations.json"]
    C --> S["Starlight site<br/>category pages, A–Z, sidebar"]
    J --> S
    C --> R["/read/&lt;source&gt;/&lt;id&gt;/<br/>one reader page per edition"]
    J --> P["/translations/&lt;slug&gt;/<br/>one page per translation"]
    R -. "fetch in browser" .-> RAW["raw.githubusercontent.com"]
    P -. "fetch in browser" .-> RAW
```

1. **Load.** `pnpm run catalog` clones or updates each source repository into `.cache/sources/`
   (git-ignored). It reads the YAML front matter of every Markdown file under `texts/`
   (title, author, script, source category, original URL) and turns each file it indexes into an *edition*
   record. With `MEOBTIS_SOURCES_DIR` set it reads local checkouts instead (see [Commands](#commands)).
2. **Merge.** Editions of the same work are grouped by a normalised title key
   (`scripts/catalog/text.mjs`). The key transliterates Devanāgarī to IAST, folds nasal
   variants (ṃ ṁ ṅ ñ ṇ), strips diacritics, *ārya* (also in sandhi, *Āryā-*) / *śrī* / *nāma*, case endings
   (*-sūtram*, *-ḥ*), notes in brackets and part numbers at the end. So `Abhisamayālaṅkāravṛttiḥ sphuṭārthā`,
   `Abhisamayālaṃkāravṛttiḥ sphuṭārthā` and `अभिसमयालङ्कारवृत्तिः स्फुटार्था` become one
   work. A title with fewer than four letters matches nothing. A copy that names the DSBC file it was rebuilt from
   (BDRC's `rebuilt_from`) joins that text instead, whatever it is titled.
3. **Classify.** Each work gets a category in the MEOBTIS taxonomy
   (listed in `src/content/categories/`), in this order of preference:
   1. a manual override (`catalogue/categories.md`);
   2. DSBC's own category (Sūtrapiṭaka › Avadāna, Śāstrapiṭaka › Pramāṇa, …);
   3. SARIT's own category;
   4. title and author rules for GRETIL texts (`catalogue/classification.md`), since
      GRETIL itself only distinguishes "religious literature" from "philosophy".

   How DSBC's and SARIT's categories map to the taxonomy is set in `catalogue/source-categories.md`.
4. **Pair the scripts.** For the reader's script switch, each edition is paired with the edition in the other script that
   holds the same text, found by comparing the texts themselves (`scripts/catalog/counterparts.mjs`). Another volume,
   recension or hymn is not paired.
5. **Write.** The result is written to `src/data/catalog.json`, which is committed (the deploy keeps it current). The
   site builds every page and the catalogue's part of the sidebar from it (the rest of the sidebar is set in
   `src/content/pages/sidebar.md`), so no texts are written into pages by hand.
6. **Read.** Astro builds a static reader page for each edition at
   `/read/<source>/<sourceId>/` (`src/pages/read/[...slug].astro`). It holds only the
   catalogue entry: title, author, category, links to GitHub and, where the source has one, the original (wording in
   `src/content/pages/reader-terms.md`), and switches to the other editions in the same script and to the text in the
   other script. In the browser, `src/components/TextReader.astro` fetches the
   Markdown from `raw.githubusercontent.com` (served with `Access-Control-Allow-Origin: *`).
   It shows the YAML front matter as "Edition details", renders the text with
   [marked](https://marked.js.org), sanitises the HTML with
   [DOMPurify](https://github.com/cure53/DOMPurify), and builds a contents list from the
   headings of every level. The reader therefore always shows the current text in the source repository,
   even before the index is rebuilt. The site search indexes one reader page per work that has an introduction (its first
   edition's), without the fetched text.

Cases the rules get wrong are corrected in
[`src/content/catalogue/`](src/content/catalogue). The overrides can merge
editions the key misses, split editions it wrongly joins, and override a category, a
work's or an edition's title or an edition label, and choose a work's best edition, the one its **Read** button opens (`best` in
`default-editions.md`, where the default order of sources would put a less complete or less readable one first). `pnpm run catalog --report` lists every work merged across sources
and any work that could not be classified. Every run warns about
entries that name an edition no source has.

### Introductions

Every standalone Markdown file in the source repositories and `meobtis/meobtis-en` carries
its own `## Introduction` section and lightweight front matter (`english_title`, `summary`,
`parallels`, `intro_updated`) so each file is self-sufficient when read directly on GitHub or
offline. The website itself renders introductions dynamically in the browser from the
fetched Markdown (`src/lib/markdown-intro.ts`, `TextReader.astro`, `TranslationReader.astro`)
and stores zero introduction prose in the static HTML or generated JSON indexes.

Canonical work-level introductions (`### Background`, `### Summary`, `parallels:`, and APA 7
footnotes) are edited in one place under [`works/`](works) (one Markdown file per work):

```markdown
---
title: Prajñāpāramitāhṛdayasūtra
english_title: The Heart Sūtra
refs: [gretil:sa_…, dsbc:70, dsbc:71]
summary: One plain, literal sentence, shown in text lists and page metadata.
parallels:
  - tradition: chinese
    ref: T 251
    title: 般若波羅蜜多心經
    url: https://cbetaonline.dila.edu.tw/en/T0251_001
updated: 2026-12-30
---

### Background

External historical, canonical and scholarly context for the work itself.[^nattier1992]

### Summary

Overall structure, participants and key teachings derived directly from the text on disk.

[^nattier1992]: Nattier, J. (1992). The Heart Sūtra: A Chinese apocryphal text? *Journal of the International Association of Buddhist Studies, 15*(2), 153–223. https://…
```

`pnpm run sync-intros` (`scripts/sync-intros.mjs`, automated via
`.github/workflows/sync-intros.yml`) propagates each `works/*.md` file's shared sections,
front-matter fields, and cited APA 7 footnotes into every Sanskrit edition file and
`meobtis-en/{en,interlinear}/*.md`, while preserving each target file's own
`### About this edition`, `### About this translation`, witness-specific `summary_override`,
and byte-for-byte text body. `pnpm run intros` (`scripts/sync-intros.mjs --check`) validates
front matter, APA 7 citations, terminology rules, parallel hosts, and zero drift.

Work introductions, edition notes, and translation notes are authored with three skills in
`.claude/skills/` and `.agents/skills/`: `research-work`, `document-edition`, and
`document-translation`.

### Taxonomy

| Group | Categories |
| :--- | :--- |
| Sūtra | Āgama · Mahāyāna sūtras · Prajñāpāramitā · Dhāraṇī · Avadāna · Jātaka · Life of the Buddha |
| Vinaya | Prātimokṣa and karmavācanā · Vinayavastu · Other Vinaya texts |
| Śāstra | Abhidharma · Madhyamaka · Yogācāra · Madhyamaka–Yogācāra · Pramāṇa · Prajñāpāramitā commentaries · Lekha · Other treatises |
| Tantra | Tantras (by class) · Tantra commentaries (by class) · Sādhana and ritual · Songs of realisation |
| Stotra | Hymns to the Buddha · to bodhisattvas · to goddesses and deities (by deity) |
| Literature | Kāvya · Nāṭaka · Nīti and subhāṣita |
| Sciences | Vyākaraṇa · Alaṃkāra and chandas · Jyotiṣa · Cikitsā · Śilpa |
| Other | Modern works · Inscriptions and colophons · Miscellaneous |

Empty categories are hidden.

## Adding a source

1. Convert the **whole** collection to Markdown in a new `meobtis/<name>` repository, not only the Buddhist texts, and mark
   in each text's front matter what a website needs to choose by (such as whether it is Buddhist). Put the texts
   under `texts/`, each with YAML front matter giving at least a title, a script and the
   original URL.
2. Describe it in `src/content/sources/<name>.md` (name, links, terms, credit and `order`), and add an adapter to
   `ADAPTERS` in [`scripts/catalog/sources.mjs`](scripts/catalog/sources.mjs) that maps the front matter
   to edition records (see the comment at the top of that file). Lists the adapter needs (texts to include or leave out,
   publishers, link addresses) go in that same Markdown file, named in the adapter's `settings`. If the source has its
   own categories, map them in `src/content/catalogue/source-categories.md`.
3. Run `pnpm run catalog --report`, review the merges, add overrides where needed, and commit
   the regenerated `src/data/catalog.json`.
4. Copy `.github/workflows/notify-meobtis.yml` from another source repository, so that pushes rebuild the site.

## Adding a translation

Add `en/<name>.md` to `meobtis/meobtis-en`, and `interlinear/<name>.md` beside it if there is an interlinear version.
Front matter gives the `title` and, to link the translation to its Sanskrit work, the `edition` it translates
(`"<source>:<id>"`, as in the reader address `/read/<source>/<id>/`); a DSBC `book_id` or a `gretil_id` also works.
`source_url` and `english_title` are optional. After a push the site rebuilds and the page, the sidebar
entry and the overview appear without any change here. The page address comes from the `title`. A new translation is
listed after the others; place it with the `order` list in `src/content/pages/translations.md`.

## Project structure

```
.
├── .github/workflows/deploy.yml   # rebuild the indexes, build and deploy to GitHub Pages
├── .github/workflows/sync-intros.yml # sync works/*.md into source and translation repositories
├── scripts/catalog/               # catalogue builder
│   ├── build.mjs                  #   entry point: load → merge → classify → write
│   ├── sources.mjs                #   one adapter per source repository
│   ├── taxonomy.mjs               #   reads the categories, and maps the sources' categories to them
│   ├── classify.mjs               #   applies the rules for texts without a source category
│   ├── counterparts.mjs           #   pairs each edition with the same text in the other script
│   ├── overrides.mjs              #   reads the corrections in src/content/catalogue
│   └── text.mjs                   #   Devanāgarī → IAST, title normalisation
├── scripts/translations.mjs       # translation index builder
├── scripts/sync-intros.mjs        # sync & validate works/*.md into standalone edition & translation files
├── works/                         # canonical work-level introductions (Background, Summary, parallels)
├── .claude/skills/                # research-work, document-edition, document-translation (mirrored in .agents/skills/)
├── src/
│   ├── content/                   # all hand-written site content, in Markdown (see its README)
│   │   ├── docs/                  #   home page, About, Sources, reading path (MDX)
│   │   ├── pages/                 #   text of the pages built in code; translation order
│   │   ├── catalogue/             #   merges, splits, titles, categories and their rules, commentaries, default editions
│   │   └── …                      #   categories, sources, orders, sites, other collections
│   ├── data/catalog.json          # generated catalogue (committed)
│   ├── data/translations.json     # generated translation index (committed)
│   ├── lib/                       # typed access to the catalogue, translations, dynamic markdown intros, pages and orders
│   ├── components/
│   │   ├── CategoryView.astro     # a category page, in A–Z or a reading order
│   │   ├── CollectionList.astro   # the list of other collections
│   │   ├── Footer.astro           # Starlight footer plus source credits
│   │   ├── Head.astro             # adds the Noto fonts (Astro Fonts API)
│   │   ├── OrderSwitch.astro      # switch between a category's orders
│   │   ├── PathWorks.astro        # the texts of a step of the reading path
│   │   ├── SiteCards.astro        # the "Related sites" cards
│   │   ├── StartWith.astro        # the home page's "Start with" cards
│   │   ├── TextReader.astro       # fetches and renders an edition's Markdown (and its intro) in the browser
│   │   ├── TranslationReader.astro # fetches and renders a translation (and its intro), plain or interlinear
│   │   ├── TranslationView.astro  # a translation's page
│   │   └── WorkList.astro         # list of works with their edition links
│   ├── pages/texts/               # /texts/, /texts/all/, /texts/<group>/<category>/
│   ├── pages/read/                # /read/<source>/<sourceId>/: one reader page per edition
│   ├── pages/translations/        # /translations/ and one page per translation
│   └── styles/rosely.css          # Rosely colours for Starlight
└── astro.config.mjs               # Starlight config; sidebar from pages/sidebar.md and the catalogue
```

Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build),
using the [Rosely](https://rosely.hellotham.com) palette and the Noto Sans, Noto Sans
Devanagari and Noto Sans Mono fonts.

## Commands

| Command | Action |
| :--- | :--- |
| `pnpm install` | Install dependencies |
| `pnpm run catalog` | Fetch the source repositories and regenerate `src/data/catalog.json` |
| `pnpm run catalog --offline` | Regenerate from the existing checkouts in `.cache/sources/` |
| `pnpm run catalog --report` | Also list merges across sources and unclassified works |
| `MEOBTIS_SOURCES_DIR=.. pnpm run catalog` | Regenerate from local checkouts, `<dir>/<source>` (`../gretil`, `../dsbc`, …), as they are: nothing is fetched or changed |
| `pnpm run translations` | Fetch `meobtis-en` and regenerate `src/data/translations.json` (`--offline` as above) |
| `MEOBTIS_SOURCES_DIR=.. pnpm run translations` | The same from `<dir>/meobtis-en`; `MEOBTIS_EN_DIR=<checkout>` names it directly |
| `MEOBTIS_SOURCES_DIR=.. pnpm run sync-intros` | Sync canonical `works/*.md` into standalone source and translation Markdown files |
| `MEOBTIS_SOURCES_DIR=.. pnpm run intros` | Validate all `works/*.md` and check zero drift across standalone files |
| `pnpm dev` | Start the dev server at `localhost:4321` |
| `pnpm build` | Build the site to `./dist/`, including the search index |
| `pnpm preview` | Preview the build locally (search works only in a build) |

## Deployment

GitHub Actions builds and deploys the site (`.github/workflows/deploy.yml`). In the repository's **Settings → Pages**,
set **Source** to **GitHub Actions**. Each run fetches the source repositories, regenerates both indexes and builds. If an
index changed, a separate job of the run commits it to `main` as `github-actions[bot]` ("Update the generated indexes"),
so run `git pull` before working here. Only that job can write to the repository. Should a local index conflict with that commit, take either version and run
`pnpm run catalog && pnpm run translations`. A run starts:

- on every push to `main` here;
- when a source repository or `meobtis-en` is pushed: its `notify-meobtis.yml` workflow sends a
  `repository_dispatch` event of type `source-updated`;
- once a day at 03:00 UTC, in case a notice was missed;
- by hand from the Actions tab.

A run in progress finishes before the next starts. A run fails, leaving the published site as it was, if an introduction
refers to an edition that its source no longer has.

The notices need a token, because a repository's own workflow token cannot start a workflow elsewhere. Create a
[fine-grained personal access token](https://github.com/settings/personal-access-tokens/new) with resource owner
`meobtis`, access to the `meobtis.github.io` repository only, and the repository permission **Contents: Read and
write**. Store it as an [organisation secret](https://github.com/organizations/meobtis/settings/secrets/actions)
named `MEOBTIS_DISPATCH_TOKEN`, available to the public repositories. Renew it before it expires. Without it the
notify workflows only warn, and changes appear at the daily run.

## Credits

- **Texts:** all texts belong to their sources, the ten listed under [Sources](#sources). The credit and terms of each
  are in [`src/content/sources`](src/content/sources); the About page lists them, and the reader shows each edition's
  source, terms and contributors.
- **Logo and share image:** detail of a Sanskrit manuscript of the
  *Prajñāpāramitāhṛdaya* (Heart Sūtra) in Siddhaṃ script, Bibliothèque nationale de France
  ([Gallica](https://gallica.bnf.fr/ark:/12148/btv1b8305799x)). Public domain, via
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Prajnyaapaaramitaa_Hridaya_Pel.sogd.jpg). Used as `public/meobtis-square.jpeg` (logo and icons) and
  `public/meobtis-og.jpeg` (Open Graph image).
- **Transliteration:** [Aksharamukha](https://www.aksharamukha.com/python) by Vinodh Rajan, used by the source repositories
  to make IAST versions of Devanāgarī texts.
- **Theme:** [Rosely](https://rosely.hellotham.com) palette.
- **Fonts:** Noto Sans, Noto Sans Devanagari and Noto Sans Mono (SIL Open Font License).

## Contributing

Report errors in the index or suggest a source by
[opening an issue](https://github.com/meobtis/meobtis.github.io/issues). Errors in a
converted text belong in the repository of its source.
