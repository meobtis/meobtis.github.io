## Content is Markdown, maintained by people

The repository must be human editable and maintainable.

- All content is Markdown in `src/content`, with YAML front matter for structured fields: page prose, titles,
  descriptions, notes, curated lists and their order. `src/content/README.md` says which file holds what.
- Order is set in front matter that a person edits, never in code.
- Never order texts alphabetically — always follow a logical, canonical, or chronological sequence (in `src/content/orders/` and `src/content/docs/path.mdx`), and never offer an A–Z order toggle on category pages.
- Components, pages and scripts hold layout and logic only. Short interface labels may stay in components.
- `src/data/` holds only generated indexes; never edit them by hand.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
