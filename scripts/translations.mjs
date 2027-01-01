#!/usr/bin/env node
// Build src/data/translations.json from meobtis/meobtis-en: lightweight metadata and GitHub URLs
// for each English and interlinear translation. No translation text is copied into this repo;
// TranslationReader fetches the Markdown directly from raw.githubusercontent.com in the browser.
//
// Run after the catalogue is built: titles are taken from the work each translation belongs to.
//
//   pnpm run translations            # fetch meobtis/meobtis-en into .cache/sources and rebuild index
//   pnpm run translations --offline  # rebuild from the existing .cache/sources/meobtis-en checkout
//   MEOBTIS_EN_DIR=../meobtis-en pnpm run translations  # rebuild from a local checkout, as it is
//   MEOBTIS_SOURCES_DIR=.. pnpm run translations        # the same, from <dir>/meobtis-en (as for the catalogue)
//
// A page's English title is the `english_title` of the translation's front matter, else the title in
// parentheses in its "# Title (English Title)" heading. The run fails, keeping the old index, if it finds no
// translations.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { sourceDir } from './catalog/sources.mjs';

const REPO = 'meobtis/meobtis-en';
const root = fileURLToPath(new URL('..', import.meta.url));
const args = new Set(process.argv.slice(2));
const cacheDir = join(root, '.cache/sources');
const targetFile = join(root, 'src/data/translations.json');

const slugify = (s) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

const encodePath = (p) => p.normalize('NFC').split('/').map(encodeURIComponent).join('/');

function walkMarkdown(dir) {
	const out = [];
	if (!existsSync(dir)) return out;
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const p = join(dir, entry.name);
		if (entry.isDirectory()) out.push(...walkMarkdown(p));
		else if (entry.name.endsWith('.md')) out.push(p);
	}
	return out.sort();
}

if (!process.env.MEOBTIS_EN_DIR) mkdirSync(cacheDir, { recursive: true });
const checkoutDir = process.env.MEOBTIS_EN_DIR
	? resolve(process.env.MEOBTIS_EN_DIR)
	: sourceDir(REPO, cacheDir, args.has('--offline'));

// The site shows a translation under the same title as the work it translates.
const catalog = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8'));
const workTitle = new Map(catalog.works.flatMap((w) => w.editions.map((e) => [e.ref, w.title])));

/** The English title in the "# Title (English Title)" heading that opens a translation. */
const headingTitle = (markdown) =>
	markdown
		.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---/, '')
		.match(/^# [^\n]*$/m)?.[0]
		.match(/\(([^()]+)\)\s*$/)?.[1]
		.trim();

const enRoot = join(checkoutDir, 'en');
const ilRoot = join(checkoutDir, 'interlinear');
const enFiles = walkMarkdown(enRoot);
if (!enFiles.length) throw new Error(`No translations in ${enRoot}: ${targetFile} is left as it is`);

const items = [];
for (const enPath of enFiles) {
	const rel = enPath.slice(enRoot.length + 1).split('\\').join('/');
	const raw = readFileSync(enPath, 'utf8');
	const fm = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
	const data = fm ? (parseYaml(fm[1]) ?? {}) : {};
	const name = String(data.title ?? rel.replace(/\.md$/, '')).trim();
	// Two translations with the same title get "-2", "-3", … so that each keeps a page of its own.
	// A title in another script has no letters for an address: the file name then gives it.
	const stem = slugify(name) || slugify(rel.replace(/\.md$/, ''));
	if (!stem) throw new Error(`${rel}: neither the title nor the file name gives a page address`);
	let slug = stem;
	for (let n = 2; items.some((i) => i.slug === slug); n++) slug = `${stem}-${n}`;
	// `edition` names any edition ("<source>:<id>"); `book_id` (DSBC) and `gretil_id` are the older ways.
	const named = typeof data.edition === 'string' ? data.edition.trim() : '';
	const ref =
		named ||
		(data.book_id != null && data.book_id !== '' ? `dsbc:${data.book_id}` : data.gretil_id ? `gretil:${data.gretil_id}` : undefined);
	if (ref && !workTitle.has(ref)) console.warn(`${rel}: no edition "${ref}" in the catalogue`);
	const title = workTitle.get(ref) ?? name;
	const englishTitle = String(data.english_title ?? headingTitle(raw) ?? '').trim();
	const summary = typeof data.summary === 'string' && data.summary.trim() ? data.summary.trim() : '';
	const bodyAfterFm = fm ? raw.slice(fm[0].length) : raw;
	const hasIntro = Boolean(data.intro_updated) && /^##[ \t]+Introduction[ \t]*$/m.test(bodyAfterFm);

	const enRepoPath = `en/${rel}`;
	const enEncoded = encodePath(enRepoPath);
	const record = {
		slug,
		title,
		...(englishTitle ? { englishTitle } : {}),
		...(summary ? { summary } : {}),
		...(hasIntro ? { hasIntro: true } : {}),
		...(named ? { ref: named } : {}),
		...(data.book_id != null && data.book_id !== '' ? { book_id: data.book_id } : {}),
		...(typeof data.gretil_id === 'string' && data.gretil_id ? { gretil_id: data.gretil_id } : {}),
		...(typeof data.source_url === 'string' && data.source_url ? { source_url: data.source_url } : {}),
		enUrl: `https://github.com/${REPO}/blob/main/${enEncoded}`,
		enRawUrl: `https://raw.githubusercontent.com/${REPO}/main/${enEncoded}`,
	};

	const ilPath = join(ilRoot, rel);
	if (existsSync(ilPath)) {
		const ilRepoPath = `interlinear/${rel}`;
		const ilEncoded = encodePath(ilRepoPath);
		record.interlinearUrl = `https://github.com/${REPO}/blob/main/${ilEncoded}`;
		record.interlinearRawUrl = `https://raw.githubusercontent.com/${REPO}/main/${ilEncoded}`;
	}

	items.push(record);
}

// The reading order is set in src/content/pages/translations.md and applied by the site; the index is by title.
items.sort((a, b) => a.title.localeCompare(b.title));

mkdirSync(dirname(targetFile), { recursive: true });
writeFileSync(targetFile, JSON.stringify({ repo: REPO, items }, null, '\t') + '\n', 'utf8');

console.log(`Indexed ${items.length} translations into ${targetFile}`);
