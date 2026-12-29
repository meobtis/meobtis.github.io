// Reads the hand-written Markdown of src/content for the code that runs outside Astro's content collections: the
// catalogue and translation scripts and astro.config.mjs. Pages should use the collections (src/content.config.ts).
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';

// Every caller runs from the repository root (pnpm scripts, Astro).
export const CONTENT = resolve(process.cwd(), 'src/content');

/** A file of src/content, e.g. "catalogue/merge.md": its front matter and Markdown body. */
export function readContent(path) {
	const file = join(CONTENT, path);
	const match = readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	if (!match) throw new Error(`src/content/${path}: no front matter`);
	try {
		return { data: parse(match[1]) ?? {}, body: match[2].trim() };
	} catch (error) {
		throw new Error(`src/content/${path}: ${error.message}`);
	}
}

/** The files of a folder of src/content, by their `order` (then name); `id` is the file name without ".md". */
export function listContent(folder) {
	return readdirSync(join(CONTENT, folder))
		.filter((name) => name.endsWith('.md'))
		.map((name) => ({ id: name.slice(0, -3), ...readContent(`${folder}/${name}`) }))
		.sort((a, b) => (a.data.order ?? Infinity) - (b.data.order ?? Infinity) || a.id.localeCompare(b.id));
}

/** A required front matter field of the expected kind ("list" or "map"). */
export function field(path, name, kind) {
	const value = readContent(path).data[name];
	const ok = kind === 'list' ? Array.isArray(value) : value && typeof value === 'object' && !Array.isArray(value);
	if (!ok) throw new Error(`src/content/${path}: "${name}" must be a ${kind}`);
	return value;
}

/**
 * Translations grouped and ordered as set in src/content/pages/translations.md (`groups`).
 * Any translation not listed there follows under "Other translations". Unknown or duplicate slugs fail the build.
 */
export function inTranslationGroups(items) {
	const groups = field('pages/translations.md', 'groups', 'list');
	const bySlug = new Map(items.map((i) => [i.slug, i]));
	const seen = new Set();
	const out = [];
	for (const g of groups) {
		const resolved = [];
		for (const slug of g.items ?? []) {
			const item = bySlug.get(slug);
			if (!item) throw new Error(`src/content/pages/translations.md: no translation "${slug}" (in "${g.heading}")`);
			if (seen.has(slug)) throw new Error(`src/content/pages/translations.md: "${slug}" is listed twice`);
			seen.add(slug);
			resolved.push(item);
		}
		if (resolved.length) out.push({ heading: g.heading, items: resolved });
	}
	const rest = items.filter((i) => !seen.has(i.slug)).sort((a, b) => a.title.localeCompare(b.title));
	if (rest.length) out.push({ heading: 'Other translations', items: rest });
	return out;
}

/** Translations in the flat reading order of src/content/pages/translations.md (`groups`). */
export function inReadingOrder(items) {
	return inTranslationGroups(items).flatMap((g) => g.items);
}
