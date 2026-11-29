#!/usr/bin/env node
// Build src/data/translations.json from meobtis/meobtis-en: lightweight metadata and GitHub URLs
// for each English and interlinear translation. No translation text is copied into this repo;
// TranslationReader fetches the Markdown directly from raw.githubusercontent.com in the browser.
//
// Run after the catalogue is built: titles are taken from the work each translation belongs to.
//
//   pnpm run translations            # fetch meobtis/meobtis-en into .cache/sources and rebuild index
//   pnpm run translations --offline  # rebuild from the existing .cache/sources/meobtis-en checkout
//   MEOBTIS_EN_DIR=../meobtis-en pnpm run translations  # rebuild from a local checkout
//
// A page's English title is the `english_title` of the translation's front matter, else the title in
// parentheses in its "# Title (English Title)" heading, else the one in the work's introduction.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { checkout } from './catalog/sources.mjs';

const REPO = 'meobtis/meobtis-en';
const root = fileURLToPath(new URL('..', import.meta.url));
const args = new Set(process.argv.slice(2));
const cacheDir = join(root, '.cache/sources');
const targetFile = join(root, 'src/data/translations.json');

// Optional reading order for curated texts; any newly added text appears after these alphabetically.
const READING_ORDER = [
	'pratityasamutpadamahayanasutra',
	'satyasutra',
	'catusparisat-sutram',
	'ajitasenavyakarana',
	'salistambasutram',
	'prajnaparamitahrdayasutram-samksiptamatrka',
];

const slugify = (s) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

const encodePath = (p) => p.split('/').map(encodeURIComponent).join('/');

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

let sourceDir;
if (process.env.MEOBTIS_EN_DIR) {
	sourceDir = resolve(process.env.MEOBTIS_EN_DIR);
} else if (args.has('--offline')) {
	sourceDir = join(cacheDir, 'meobtis-en');
} else {
	mkdirSync(cacheDir, { recursive: true });
	sourceDir = checkout(REPO, cacheDir);
}

// The site shows a translation under the same title as the work it translates.
const catalog = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8'));
const workTitle = new Map(catalog.works.flatMap((w) => w.editions.map((e) => [e.ref, w.title])));

/** The English title in "# Title (English Title)"; a bracketed IAST note does not count. */
const headingTitle = (markdown) =>
	markdown.replace(/^---\r?\n[\s\S]*?\r?\n---/, '').match(/^\s*#\s+[^\n]*?\(([^()\n]+)\)\s*$/m)?.[1].trim();

const enRoot = join(sourceDir, 'en');
const ilRoot = join(sourceDir, 'interlinear');
const enFiles = walkMarkdown(enRoot);

const items = [];
for (const enPath of enFiles) {
	const rel = enPath.slice(enRoot.length + 1).split('\\').join('/');
	const raw = readFileSync(enPath, 'utf8');
	const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	const data = fm ? (parseYaml(fm[1]) ?? {}) : {};
	const name = String(data.title ?? rel.replace(/\.md$/, '')).trim();
	// Two translations with the same title get "-2", "-3", … so that each keeps a page of its own.
	let slug = slugify(name);
	for (let n = 2; items.some((i) => i.slug === slug); n++) slug = `${slugify(name)}-${n}`;
	const ref =
		data.book_id != null && data.book_id !== '' ? `dsbc:${data.book_id}` : data.gretil_id ? `gretil:${data.gretil_id}` : undefined;
	const title = workTitle.get(ref) ?? name;
	const englishTitle = String(data.english_title ?? headingTitle(raw) ?? '').trim();

	const enRepoPath = `en/${rel}`;
	const enEncoded = encodePath(enRepoPath);
	const record = {
		slug,
		title,
		...(englishTitle ? { englishTitle } : {}),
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

const orderOf = (slug) => {
	const idx = READING_ORDER.indexOf(slug);
	return idx >= 0 ? idx : READING_ORDER.length;
};
items.sort((a, b) => orderOf(a.slug) - orderOf(b.slug) || a.title.localeCompare(b.title));

mkdirSync(dirname(targetFile), { recursive: true });
writeFileSync(targetFile, JSON.stringify({ repo: REPO, items }, null, '\t') + '\n', 'utf8');

console.log(`Indexed ${items.length} translations into ${targetFile}`);
