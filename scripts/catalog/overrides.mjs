// Manual corrections applied by build.mjs. They are edited in src/content/catalogue/*.md; this file only reads them.
// Editions are referred to as "<source>:<sourceId>", e.g. "gretil:sa_zAntideva-bodhicaryAvatAra" or "dsbc:22".
// Run `pnpm run catalog --report` to see how works were merged and which could not be classified.
import { field } from '../../src/lib/content.mjs';

/** Groups of editions that are the same work but whose titles do not match automatically. */
export const MERGE = field('catalogue/merge.md', 'merge', 'list');
/** Editions never merged with others of the same title. */
export const SPLIT = new Set(field('catalogue/split.md', 'split', 'list'));
/** Category (and optional section) for an edition's work: "group/category" or { category, section }. */
export const CATEGORY_OVERRIDES = field('catalogue/categories.md', 'categories', 'map');
/** Display title for an edition's work. */
export const TITLE_OVERRIDES = field('catalogue/titles.md', 'titles', 'map');
/** Author shown for an edition's work. */
export const AUTHOR_OVERRIDES = field('catalogue/titles.md', 'authors', 'map');
/** The title of one edition, replacing a damaged title of the source. */
export const EDITION_TITLES = field('catalogue/titles.md', 'editionTitles', 'map');
/** Devanāgarī title for an edition's work; an empty string shows none. */
export const TITLE_DEVA_OVERRIDES = field('catalogue/titles.md', 'devanagari', 'map');
/** Edition notes shown in link labels where one source has several editions of a work. */
export const EDITION_NOTES = field('catalogue/edition-notes.md', 'notes', 'map');
/** Predetermined default edition (the Read button) for every multi-edition work (required, never automated). */
export const BEST = new Set(field('catalogue/default-editions.md', 'best', 'list'));
/** The commentaries on each text, in listing order. */
export const COMMENTARIES = field('catalogue/commentaries.md', 'commentaries', 'list');
/** Editions ordered first before the work's title, category and labels are decided. */
export const PRIMARY = new Set(field('catalogue/default-editions.md', 'primary', 'list'));
