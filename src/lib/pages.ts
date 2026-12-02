// The text of the pages built in code, from src/content/pages: front matter and a Markdown body with {placeholders}.
import { getEntry } from 'astro:content';
import { Marked } from 'marked';
import { sourceById, type Edition } from './catalog';

const marked = new Marked();

export type Values = Record<string, string | number>;

/** Replace each {name}; a name the page does not provide is an error, so a typing slip cannot be published. */
export function fill(id: string, text: string, values: Values): string {
	return text.replace(/\{(\w+)\}/g, (_, name: string) => {
		if (!(name in values)) throw new Error(`src/content/pages/${id}.md: unknown placeholder {${name}}`);
		return String(values[name]);
	});
}

/** A page's front matter (`text` fills a field's placeholders) and its body as HTML. */
export async function page(id: string, values: Values = {}) {
	const entry = await getEntry('pages', id);
	if (!entry) throw new Error(`Missing src/content/pages/${id}.md`);
	const text = (name: 'title' | 'description' | 'descriptionWithIntroduction', more: Values = {}) => {
		const value = entry.data[name];
		if (!value) throw new Error(`src/content/pages/${id}.md: "${name}" is missing`);
		return fill(id, value, { ...values, ...more });
	};
	const markdown = () => fill(id, entry.body ?? '', values);
	return {
		data: entry.data,
		text,
		/** The body as paragraphs. */
		html: () => marked.parse(markdown()) as string,
		/** The body as the inside of one paragraph. */
		inline: () => marked.parseInline(markdown()) as string,
	};
}

/**
 * The link to an edition's original, worded as set for its source in src/content/pages/reader-terms.md (`links`), or
 * undefined for a source whose texts have no page of their own to link to.
 */
export async function originalLink(edition: Edition) {
	const links = (await getEntry('pages', 'reader-terms'))?.data.links;
	if (!links?.default) throw new Error('src/content/pages/reader-terms.md: "links" needs a "default"');
	for (const id of Object.keys(links))
		if (id !== 'default' && !sourceById[id])
			throw new Error(`src/content/pages/reader-terms.md: no source "${id}" (in "links")`);
	const link = links[edition.source] ?? links.default;
	if (!link) return undefined;
	const values = { label: sourceById[edition.source].label, originalUrl: edition.originalUrl };
	return {
		url: edition.originalUrl,
		sentence: fill('reader-terms', link.sentence, values),
		short: fill('reader-terms', link.short, values),
	};
}
