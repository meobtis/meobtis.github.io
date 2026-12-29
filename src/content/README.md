# Editing the content

Everything people write or curate on the site is a Markdown file in this folder. Structured fields are in the YAML
front matter at the top of each file (between the `---` lines); running text is below it. The code only lays it out.

| To change | Edit |
| :--- | :--- |
| The home page, About, Sources, Other collections, the reading path | [docs/](docs) |
| The home page's **"Start with"** cards and their order | `start` in [docs/index.mdx](docs/index.mdx) |
| The **sidebar**: its groups, entries and order | [pages/sidebar.md](pages/sidebar.md) |
| A work's canonical introduction (`Background`, `Summary`, `parallels`, APA 7 footnotes) | [../works/](../works) (one file per work, synced into standalone edition and translation files by `pnpm run sync-intros`) |
| The translations overview: its text, **categories and order** (`groups`), and edition `labels` | [pages/translations.md](pages/translations.md) |
| The text lists: opening paragraphs of Texts, All texts and the category pages | [pages/](pages): `texts.md`, `texts-all.md`, `category.md` |
| The notes above a text (source and terms, transliteration) | [pages/](pages): `reader-terms.md`, `reader-transliterated.md` |
| The wording of each source's link to its original, or no link | `links` in [pages/reader-terms.md](pages/reader-terms.md) |
| **The order of the section headings** within a category (the tantra classes) | `sections` in [pages/category.md](pages/category.md) |
| The footer, the line under an introduction, search descriptions, the site's full name and the picture credit | [pages/](pages) |
| A reading order within a category (the first order is shown by default; never offer A–Z) | [orders/](orders) (one file per order) |
| Which texts a commentary belongs to, and **the order of the commentaries** | [catalogue/commentaries.md](catalogue/commentaries.md) |
| Categories and their order | [categories/](categories) (one file per group) |
| A source's name, credit, terms and links, and the order of editions | [sources/](sources) |
| Which editions are one work, titles, categories, link labels, and **which edition Read opens** | [catalogue/](catalogue): `merge.md`, `split.md`, `titles.md` (also authors and damaged edition titles), `categories.md`, `edition-notes.md`, `default-editions.md` |
| How DSBC's and SARIT's categories map to ours, the tantra classes and which hymns go where | [catalogue/source-categories.md](catalogue/source-categories.md) |
| The title and author rules that classify the other texts, and **their order** | [catalogue/classification.md](catalogue/classification.md) |
| Texts of GRETIL listed although filed outside its Buddhist sections | `alsoIndexed` in [sources/gretil.md](sources/gretil.md) |
| Buddhist SARIT texts not listed | `excluded` in [sources/sarit.md](sources/sarit.md) |
| Publishers of the Nāgārjuna editions | `publishers` in [sources/nagarjuna.md](sources/nagarjuna.md) |
| The addresses behind the original links of ARIRIAB and Archive Nepal | `originals` in [sources/iriab.md](sources/iriab.md), `originalSearch` in [sources/wikisource.md](sources/wikisource.md) |
| Authors' names left out of the start of BDRC titles | `titlePrefixes` in [sources/bdrc.md](sources/bdrc.md) |
| The "Related sites" cards | [sites/](sites) |
| The list of other collections | [other-collections/](other-collections) |

The text of a translation is not here: it is in [meobtis/meobtis-en](https://github.com/meobtis/meobtis-en), where its
English title is the `english_title` of the file's front matter.

## Order

Order is always set by hand in front matter:

- translations: the `groups` list in `pages/translations.md`;
- the sidebar: the order of the lists in `pages/sidebar.md`;
- the home page's "Start with" cards: the `start` list in `docs/index.mdx`;
- section headings within a category: the `sections` list in `pages/category.md`;
- files in `sources/`, `categories/`, `sites/`, `other-collections/` and `orders/`: their `order` number;
- categories within a group, works within a reading order, and commentaries under a text: the order of the list;
- classification rules: the first rule in `catalogue/classification.md` that matches wins.

## Placeholders

Some files in `pages/` contain names in braces, such as `{total}`, which the site replaces with a value. The comment at
the top of each file says what they are. A misspelt placeholder stops the build with the file's name.

## Seeing a change

```bash
pnpm dev
```

- After editing `sources/`, `categories/` or `catalogue/`, rebuild the catalogue first: `pnpm run catalog --offline`
  (or, to read local checkouts of the source repositories, `MEOBTIS_SOURCES_DIR=.. pnpm run catalog`). Read its
  warnings: they name entries that match no edition.
- After changing the translation order or the sidebar, restart the dev server.
- `pnpm build` checks everything; a wrong name or a missing field stops it with a message naming the file.

Pushing to `main` rebuilds the catalogue and publishes the site.
