// MEOBTIS taxonomy: group → category (one page each) → optional section (heading within a page).
// Groups and categories are listed in display order. How the sources' own categories map to them is set in
// src/content/catalogue/source-categories.md, and the title rules in src/content/catalogue/classification.md.

import { field, listContent } from '../../src/lib/content.mjs';

/** Groups and their categories, in the order shown: edit them in src/content/categories (one file per group). */
export const TAXONOMY = listContent('categories').map(({ id, data, body }) => ({
	id,
	label: data.label,
	description: body,
	categories: data.categories.map((c) => ({ id: c.id, label: c.label, description: c.description })),
}));

export const CATEGORY_IDS = new Set(TAXONOMY.flatMap((g) => g.categories.map((c) => `${g.id}/${c.id}`)));

/** A category named in a file of src/content, checked against src/content/categories. */
export function checkCategory(category, file) {
	if (!CATEGORY_IDS.has(category)) throw new Error(`src/content/${file}: unknown category "${category}"`);
	return category;
}

const MAPPING = 'catalogue/source-categories.md';
const DSBC = field(MAPPING, 'dsbc', 'map');
for (const name of ['sutrapitaka', 'sastrapitaka', 'tantraClasses'])
	if (!DSBC[name] || typeof DSBC[name] !== 'object') throw new Error(`src/content/${MAPPING}: "dsbc.${name}" must be a map`);
for (const name of ['buddhaHymns', 'bodhisattvaHymns'])
	if (!Array.isArray(DSBC[name])) throw new Error(`src/content/${MAPPING}: "dsbc.${name}" must be a list`);
if (!DSBC.otherTantras) throw new Error(`src/content/${MAPPING}: "dsbc.otherTantras" is missing`);
const SARIT = field(MAPPING, 'sarit', 'map');
for (const table of [DSBC.sutrapitaka, DSBC.sastrapitaka, SARIT])
	for (const category of Object.values(table)) checkCategory(category, MAPPING);

/** ASCII key for a DSBC category name: "yoginītantraṭīkā" / "yoginītantraṭikā" → "yoginitantratika". */
const fold = (s) =>
	s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');

/** Section heading for a DSBC stotra sub-category, e.g. "avalokiteśvara" → "Avalokiteśvara". */
const stotraSection = (s) => s[0].toUpperCase() + s.slice(1).replace(/ṁ/g, 'ṃ');

/**
 * Map a DSBC category path (romanised, e.g. ["sūtrapiṭaka", "tantra", "yoga tantra"])
 * to { category, section? } in the MEOBTIS taxonomy. Returns null for the Vinayapiṭaka
 * (classified per text by classifyVinaya) and for unknown categories.
 */
export function mapDsbcCategory(parts) {
	const [pitaka, cat = '', sub = ''] = parts.map(fold);
	if (pitaka === 'sutrapitaka') {
		if (cat === 'tantra') return { category: 'tantra/tantras', section: DSBC.tantraClasses[sub] ?? DSBC.otherTantras };
		return DSBC.sutrapitaka[cat] ? { category: DSBC.sutrapitaka[cat] } : null;
	}
	if (pitaka === 'sastrapitaka') {
		if (cat === 'stotra') {
			const section = sub ? stotraSection(parts[2].normalize('NFC')) : undefined;
			if (DSBC.buddhaHymns.includes(sub)) return { category: 'stotra/stotra-buddha', section };
			if (DSBC.bodhisattvaHymns.includes(sub)) return { category: 'stotra/stotra-bodhisattva', section };
			return { category: 'stotra/stotra-deity', section };
		}
		const category = DSBC.sastrapitaka[cat];
		if (!category) return null;
		return DSBC.tantraClasses[cat] ? { category, section: DSBC.tantraClasses[cat] } : { category };
	}
	return null;
}

export const isVinayaPitaka = (parts) => fold(parts[0] ?? '') === 'vinayapitaka';

/** Map the category a SARIT text carries in its front matter to the MEOBTIS taxonomy. */
export const mapSaritCategory = (category) => (SARIT[category] ? { category: SARIT[category] } : null);
