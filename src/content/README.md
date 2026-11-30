# Editing the content

Everything people write or curate on the site is a Markdown file in this folder. Structured fields are in the YAML
front matter at the top of each file (between the `---` lines); running text is below it. The code only lays it out.

| To change | Edit |
| :--- | :--- |
| The home page, About, Sources, Other collections, the reading path | [docs/](docs) |
| A work's introduction, English title, edition histories, parallels | [introductions/](introductions) (one file per work) |
| The translations overview: its text, and the **order of the translations** (`order`) | [pages/translations.md](pages/translations.md) |
| The text lists: opening paragraphs of Texts, All texts and the category pages | [pages/](pages): `texts.md`, `texts-all.md`, `category.md` |
| The notes above a text (source and terms, transliteration) | [pages/](pages): `reader-terms.md`, `reader-transliterated.md` |
| The footer, the line under an introduction, search descriptions, the picture credit | [pages/](pages) |
| A reading order within a category | [orders/](orders) (one file per order) |
| Which texts a commentary belongs to, and **the order of the commentaries** | [catalogue/commentaries.md](catalogue/commentaries.md) |
| Categories and their order | [categories/](categories) (one file per group) |
| A source's name, credit, terms and links, and the order of editions | [sources/](sources) |
| Which editions are one work, titles, categories, link labels, and **which edition Read opens** | [catalogue/](catalogue) |
| The "Related sites" cards | [sites/](sites) |
| The list of other collections | [other-collections/](other-collections) |

The text of a translation is not here: it is in [meobtis/meobtis-en](https://github.com/meobtis/meobtis-en), where its
English title is the `english_title` of the file's front matter.

## Order

Order is always set by hand in front matter:

- translations: the `order` list in `pages/translations.md`;
- files in `sources/`, `categories/`, `sites/`, `other-collections/` and `orders/`: their `order` number;
- categories within a group, works within a reading order, and commentaries under a text: the order of the list.

## Placeholders

Some files in `pages/` contain names in braces, such as `{total}`, which the site replaces with a value. The comment at
the top of each file says what they are. A misspelt placeholder stops the build with the file's name.

## Seeing a change

```bash
pnpm dev
```

- After editing `sources/`, `categories/` or `catalogue/`, rebuild the catalogue first: `pnpm run catalog --offline`.
- After changing the translation order, restart the dev server.
- `pnpm build` checks everything; a wrong name or a missing field stops it with a message naming the file.

Pushing to `main` rebuilds the catalogue and publishes the site.
