// Rule-based classification for texts without a usable category from their source, chiefly GRETIL's, which GRETIL
// itself files only under "Buddhist Religious Literature" or "Buddhist Philosophy". The rules, and how they are read,
// are in src/content/catalogue/classification.md. Texts that DSBC also has take DSBC's category instead; texts the
// rules miss or misplace are listed in src/content/catalogue/categories.md.

import { field } from '../../src/lib/content.mjs';
import { checkCategory } from './taxonomy.mjs';

const FILE = 'catalogue/classification.md';
const KEYS = ['category', 'title', 'author', 'and', 'not', 'section'];
/** Besides a category: sort the text by the Vinaya rules, or leave it unclassified. */
const SPECIAL = ['vinaya', 'none'];

const compile = (name) =>
	field(FILE, name, 'list').map((rule, i) => {
		const where = `src/content/${FILE}: rule ${i + 1} of "${name}"`;
		for (const key of Object.keys(rule)) if (!KEYS.includes(key)) throw new Error(`${where}: unknown field "${key}"`);
		if (!SPECIAL.includes(rule.category)) checkCategory(rule.category, FILE);
		const patterns = (key) => {
			const list = rule[key];
			if (list === undefined) return undefined;
			if (!Array.isArray(list) || !list.length) throw new Error(`${where}: "${key}" must be a list`);
			try {
				return new RegExp(list.map((p) => `(?:${String(p).normalize('NFC')})`).join('|'), 'u');
			} catch (error) {
				throw new Error(`${where}, "${key}": ${error.message}`);
			}
		};
		return {
			category: rule.category,
			section: rule.section,
			title: patterns('title'),
			author: patterns('author'),
			and: patterns('and'),
			not: patterns('not'),
		};
	});

const RULES = compile('rules');
const VINAYA = compile('vinaya');

/** The first rule that the (lower-case) title and author match. */
const match = (rules, title, author = '', section) =>
	rules.find(
		(r) =>
			(!r.section || r.section === section) &&
			((!r.title && !r.author) || r.title?.test(title) || r.author?.test(author)) &&
			(!r.and || r.and.test(title)) &&
			!r.not?.test(title),
	);

const lower = (s) => s.toLowerCase().normalize('NFC');

/** Vinaya sub-category from a title. */
export function classifyVinaya(title) {
	const rule = match(VINAYA, lower(title));
	return rule ? { category: rule.category } : null;
}

export function classifyGretil({ title, author = '', catalogTitle = '', gretilSection }) {
	const rule = match(RULES, lower(`${title} ${catalogTitle}`), lower(author), gretilSection);
	if (!rule || rule.category === 'none') return null;
	if (rule.category === 'vinaya') return classifyVinaya(`${title} ${catalogTitle}`);
	return { category: rule.category };
}
