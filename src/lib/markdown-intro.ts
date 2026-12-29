// Dynamically extracts and renders the standalone `## Introduction` section and front-matter
// `parallels` / `intro_updated` from a fetched Sanskrit edition or English translation Markdown file.
// Both TextReader.astro and TranslationReader.astro use this helper so meobtis.github.io remains
// a pure dynamic shell with zero static introduction prose embedded in the site repo.
import DOMPurify from 'dompurify';
import { Marked } from 'marked';
import markedFootnote from 'marked-footnote';
import { parse as parseYaml } from 'yaml';

export interface ParallelEntry {
	tradition: 'pali' | 'chinese' | 'tibetan';
	ref: string;
	title?: string;
	url: string;
}

export interface ParsedDocument {
	meta: Record<string, unknown>;
	introMarkdown: string;
	bodyMarkdown: string;
	parallels: ParallelEntry[];
	introUpdated?: string;
}

const INTRO_HEADING = /^##[ \t]+Introduction[ \t]*$/m;
const NEXT_H2 = /^##[ \t]+/m;
const FOOTNOTE_DEF = /^\[\^([^\]\s]+)\]:[ \t]*(.*)$/;
const FOOTNOTE_REF = /\[\^([^\]\s]+)\]/g;

function splitFootnotes(md: string): { text: string; defs: Map<string, string> } {
	const defs = new Map<string, string>();
	const lines: string[] = [];
	for (const line of md.split(/\r?\n/)) {
		const m = line.match(FOOTNOTE_DEF);
		if (m) {
			defs.set(m[1], m[2].trim());
		} else {
			lines.push(line);
		}
	}
	return { text: lines.join('\n').trim(), defs };
}

/**
 * Split a fetched Markdown document into YAML front matter, standalone `## Introduction`
 * (with only the footnote definitions it cites), and the pure text/translation body below it.
 */
export function parseMarkdownDocument(raw: string): ParsedDocument {
	const fmMatch = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
	const meta = fmMatch ? ((parseYaml(fmMatch[1]) as Record<string, unknown> | null) ?? {}) : {};
	let content = fmMatch ? raw.slice(fmMatch[0].length) : raw;
	// Drop leading "# Title", which duplicates the Starlight page <h1>.
	content = content.replace(/^\s*#\s+[^\n]*\r?\n+/, '');

	const parallels = Array.isArray(meta.parallels)
		? (meta.parallels as ParallelEntry[]).filter((p) => p && p.tradition && p.ref && p.url)
		: [];
	const introUpdated = meta.intro_updated ? String(meta.intro_updated) : undefined;

	// Only treat `## Introduction` as a MEOBTIS standalone introduction when it opens the document
	// (or carries `intro_updated`), so a Sanskrit text's own internal `## Introduction` heading is never hijacked.
	const introMatch = introUpdated ? content.match(INTRO_HEADING) : null;
	if (!introMatch || introMatch.index == null) {
		return { meta, introMarkdown: '', bodyMarkdown: content, parallels, introUpdated };
	}

	const before = content.slice(0, introMatch.index).trim();
	const afterHeading = content.slice(introMatch.index + introMatch[0].length);
	const nextMatch = afterHeading.match(NEXT_H2);

	let rawIntro: string;
	let rest: string;
	if (nextMatch && nextMatch.index != null) {
		rawIntro = afterHeading.slice(0, nextMatch.index).trim();
		rest = afterHeading.slice(nextMatch.index).trim();
	} else {
		rawIntro = afterHeading.trim();
		rest = '';
	}

	// Strip a bare "## Text" or "## Translation" divider heading that separates Introduction from unheaded body text.
	rest = rest.replace(/^##[ \t]+(?:Text|Translation)[ \t]*\r?\n+/, '');

	// Collect footnote definitions from the intro block (and file end if defined there).
	const { text: introProse, defs: introDefs } = splitFootnotes(rawIntro);
	const cited = new Set([...introProse.matchAll(FOOTNOTE_REF)].map((m) => m[1]));

	// Also allow definitions placed at the bottom of the file, stripping only intro-only ones from body.
	let bodyMarkdown = before ? `${before}\n\n${rest}`.trim() : rest;
	if ([...cited].some((k) => !introDefs.has(k))) {
		const { defs: bodyDefs } = splitFootnotes(bodyMarkdown);
		for (const k of cited) {
			if (!introDefs.has(k) && bodyDefs.has(k)) introDefs.set(k, bodyDefs.get(k)!);
		}
		const bodyCited = new Set(
			[...splitFootnotes(bodyMarkdown).text.matchAll(FOOTNOTE_REF)].map((m) => m[1]),
		);
		// Remove intro-only footnote definitions from body so they don't render twice.
		bodyMarkdown = bodyMarkdown
			.split(/\r?\n/)
			.filter((ln) => {
				const m = ln.match(FOOTNOTE_DEF);
				return !(m && cited.has(m[1]) && !bodyCited.has(m[1]));
			})
			.join('\n')
			.trim();
	}

	const usedDefs = [...cited]
		.filter((k) => introDefs.has(k))
		.map((k) => `[^${k}]: ${introDefs.get(k)}`);
	const introMarkdown = usedDefs.length ? `${introProse}\n\n${usedDefs.join('\n')}\n` : introProse;

	return { meta, introMarkdown, bodyMarkdown, parallels, introUpdated };
}

function escapeHtml(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function parallelHost(p: ParallelEntry): { label: string; host: string; lang?: string } {
	try {
		const hostname = new URL(p.url).hostname;
		if (hostname === 'tidipa.github.io') return { label: 'Pāli', host: 'Tidipa, English translation' };
		if (hostname === '84000.co') return { label: 'Tibetan', host: '84000' };
	} catch {
		// fall through
	}
	if (p.tradition === 'pali') return { label: 'Pāli', host: 'World Tipiṭaka Edition', lang: 'pi-Latn' };
	if (p.tradition === 'tibetan') return { label: 'Tibetan', host: '84000', lang: 'bo' };
	return { label: 'Chinese', host: 'CBETA', lang: 'zh-Hant' };
}

function formatDate(iso?: string): string {
	if (!iso) return '';
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

const introMarked = new Marked({ gfm: true }).use(
	markedFootnote({ description: 'References', headingClass: 'references-heading', prefixId: 'intro-ref-' }),
);

/**
 * Render the extracted Introduction markdown, parallels, and status line into a sanitised DOM fragment.
 */
export async function renderIntroFragment(
	doc: ParsedDocument,
	githubUrl: string,
): Promise<DocumentFragment | null> {
	if (!doc.introMarkdown && doc.parallels.length === 0) return null;

	const renderedBody = doc.introMarkdown
		? (await introMarked.parse(doc.introMarkdown))
				.replace(/<h2 id="intro-ref-label" class="references-heading">(.*?)<\/h2>/, '<h3 id="intro-ref-label">$1</h3>')
				.replace(/<\/sup><sup>/g, '</sup><sup aria-hidden="true">,</sup><sup>')
				.replace(/(data-intro-ref-backref[^>]*>)↩/g, '$1↑')
		: '';

	let parallelsHtml = '';
	if (doc.parallels.length > 0) {
		const items = doc.parallels
			.map((p) => {
				const info = parallelHost(p);
				const langAttr = info.lang ? ` lang="${info.lang}"` : '';
				const titlePart = p.title ? ` · ${escapeHtml(p.title)}` : '';
				return `<li><span class="tradition">${escapeHtml(info.label)}</span> <a href="${escapeHtml(p.url)}"${langAttr}>${escapeHtml(p.ref)}${titlePart}</a> <span class="host">${escapeHtml(info.host)} ↗</span></li>`;
			})
			.join('');
		parallelsHtml = `<div class="parallels"><h3 id="parallels">Parallels</h3><ul>${items}</ul></div>`;
	}

	const dateText = formatDate(doc.introUpdated);
	const statusParts = [
		'<a href="/about/#introductions">About the introductions</a>',
		...(dateText ? [`Updated ${escapeHtml(dateText)}`] : []),
		`<a href="${escapeHtml(githubUrl)}">Suggest a correction</a>`,
	];
	const statusHtml = `<p class="intro-status">${statusParts.join(' · ')}</p>`;

	const html = `<section class="introduction" aria-labelledby="introduction" lang="en"><h2 id="introduction">Introduction</h2>${renderedBody}${parallelsHtml}${statusHtml}</section>`;
	return DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true });
}
