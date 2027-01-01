#!/usr/bin/env node
// Build src/data/catalog.json: a single index of Buddhist Sanskrit texts merged from all
// source repositories in SOURCES, organised by the MEOBTIS taxonomy.
//
//   pnpm run catalog            # fetch sources into .cache/sources and rebuild the catalog
//   pnpm run catalog --offline  # rebuild from the existing .cache/sources checkouts
//   pnpm run catalog --report   # also print merge and classification details
//   MEOBTIS_SOURCES_DIR=.. pnpm run catalog  # rebuild from local checkouts <dir>/<source>, as they are

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyGretil, classifyVinaya } from './classify.mjs';
import { counterparts } from './counterparts.mjs';
import { AUTHOR_OVERRIDES, BEST, CATEGORY_OVERRIDES, COMMENTARIES, EDITION_NOTES, EDITION_TITLES, MERGE, PRIMARY, SPLIT, TITLE_DEVA_OVERRIDES, TITLE_OVERRIDES } from './overrides.mjs';
import { SOURCES, sourceDir } from './sources.mjs';
import { TAXONOMY, checkCategory, isVinayaPitaka, mapDsbcCategory, mapSaritCategory } from './taxonomy.mjs';
import { capitalise, devaToIast, hasDevanagari, titleKey } from './text.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const args = new Set(process.argv.slice(2));
const cacheDir = join(root, '.cache/sources');
mkdirSync(cacheDir, { recursive: true });

// 1. Load edition records from every source.
const editions = [];
const sourceInfo = [];
for (const source of SOURCES) {
	const dir = sourceDir(source.repo, cacheDir, args.has('--offline'));
	const { records, skipped } = source.load(dir);
	const refs = new Set();
	for (const r of records) {
		// A source may repeat an ID across files; keep references unique ("…#2").
		r.ref = `${r.source}:${r.sourceId}`;
		for (let n = 2; refs.has(r.ref); n++) r.ref = `${r.source}:${r.sourceId}#${n}`;
		refs.add(r.ref);
		const encodedPath = r.path.split('/').map(encodeURIComponent).join('/');
		r.file = join(dir, r.path);
		r.url = `https://github.com/${source.repo}/blob/main/${encodedPath}`;
		r.rawUrl = `https://raw.githubusercontent.com/${source.repo}/main/${encodedPath}`;
		// Reader page on this site: /read/<source>/<sourceId>/ (a repeated ID gets "-2", "-3", …).
		r.slug = r.ref.replace(':', '/').replace('#', '-');
		r.title = EDITION_TITLES[r.ref] ?? r.title;
		// The title that groups editions and names the work: without the source's catalogue prefix.
		r.name = EDITION_TITLES[r.ref] ?? r.name ?? r.title;
		editions.push(r);
	}
	const { load, ...info } = source;
	sourceInfo.push({
		...info,
		...(skipped !== undefined && { skipped }),
		url: `https://github.com/${source.repo}`,
		editions: records.length,
	});
	console.log(`${source.label}: ${records.length} editions` + (skipped ? ` (${skipped} texts in the repository are not indexed: not Buddhist, empty or excluded)` : ''));
}

// 2. Group editions into works by normalised title, then apply manual merges and splits.
const parent = new Map(editions.map((e) => [e.ref, e.ref]));
const find = (x) => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x))), parent.get(x)));
const union = (a, b) => parent.set(find(a), find(b));
const byRef = new Map(editions.map((e) => [e.ref, e]));

// A copy rebuilt from a DSBC file belongs with that text, whatever it is titled: BDRC titles many such copies by the
// book or journal they appeared in.
const dsbcByPath = new Map(editions.filter((e) => e.source === 'dsbc').map((e) => [e.path.normalize('NFC'), e]));
const originalOf = (e) => (e.copyOf ? dsbcByPath.get(e.copyOf.normalize('NFC')) : undefined);

const firstByKey = new Map();
for (const e of editions) {
	const original = originalOf(e);
	if (original) union(e.ref, original.ref);
	if (original || SPLIT.has(e.ref)) continue;
	const key = titleKey(e.name);
	// A title with no key (a number, a catalogue code) matches nothing.
	if (!key) continue;
	if (firstByKey.has(key)) union(e.ref, firstByKey.get(key));
	else firstByKey.set(key, e.ref);
}
// Every edition named in src/content/catalogue should exist (COMMENTARIES are checked below).
const NAMED = {
	'catalogue/merge.md (merge)': MERGE.flat(),
	'catalogue/split.md (split)': [...SPLIT],
	'catalogue/categories.md (categories)': Object.keys(CATEGORY_OVERRIDES),
	'catalogue/titles.md (titles)': Object.keys(TITLE_OVERRIDES),
	'catalogue/titles.md (authors)': Object.keys(AUTHOR_OVERRIDES),
	'catalogue/titles.md (devanagari)': Object.keys(TITLE_DEVA_OVERRIDES),
	'catalogue/titles.md (editionTitles)': Object.keys(EDITION_TITLES),
	'catalogue/edition-notes.md (notes)': Object.keys(EDITION_NOTES),
	'catalogue/default-editions.md (best)': [...BEST],
	'catalogue/default-editions.md (primary)': [...PRIMARY],
};
for (const [file, refs] of Object.entries(NAMED))
	for (const ref of refs) if (!byRef.has(ref)) console.warn(`src/content/${file}: unknown edition ${ref}`);
for (const value of Object.values(CATEGORY_OVERRIDES))
	checkCategory(typeof value === 'string' ? value : value.category, 'catalogue/categories.md');
for (const group of MERGE) {
	const [first, ...rest] = group.filter((ref) => byRef.has(ref));
	for (const ref of rest) union(ref, first);
}
const groups = new Map();
for (const e of editions) {
	const g = find(e.ref);
	if (!groups.has(g)) groups.set(g, []);
	groups.get(g).push(e);
}

// 3. Build works: choose a display title, author and category.
const SOURCE_ORDER = Object.fromEntries(SOURCES.map((s, i) => [s.id, i]));
const editionOrder = (a, b) =>
	PRIMARY.has(b.ref) - PRIMARY.has(a.ref) ||
	SOURCE_ORDER[a.source] - SOURCE_ORDER[b.source] ||
	(a.script === b.script ? 0 : a.script === 'iast' ? -1 : 1) ||
	(a.transliterated ? 1 : 0) - (b.transliterated ? 1 : 0) ||
	(a.note ? 1 : 0) - (b.note ? 1 : 0) ||
	(a.seq ?? '').localeCompare(b.seq ?? '') ||
	a.sourceId.localeCompare(b.sourceId);

/** Bracketed notes in a title, e.g. "Mahāvastu Avadāna (Vol 2)" → "Vol 2". A siglum ("(= RKP)") is not a note. */
const titleNote = (t) =>
	[...t.matchAll(/[([]([^)\]]+)[)\]]/g)].map((m) => m[1].trim()).find((note) => !note.startsWith('='));
const stripNotes = (t) =>
	t
		.replace(/\s*[([][^)\]]*[)\]]/g, '')
		// A part number ("Madhyamakāvatāra 1-5"), but not the end of a manuscript signature ("MS 2380/1/1 + 2").
		.replace(/(?<![+\/])\s+\d+(-\d+)?$/, '')
		.trim();

/** Placeholders such as "unknown (dhāraṇī)", "Anonymous" or a description of the work in an author field. */
const NOT_AN_AUTHOR = /^(?:unknown|anonymous|various|commentary on)\b/i;

/**
 * The note that tells an edition from the others of its source: the one set in catalogue/edition-notes.md, else the
 * source's own or a bracketed note in the title. A copy rebuilt from a DSBC file also takes that file's note, which
 * names its volume, part or recension.
 */
function noteOf(e) {
	if (EDITION_NOTES[e.ref]) return EDITION_NOTES[e.ref];
	// A citation used as a note ("XVI (2013), pp. 241–253 (…)") is cut after its page range.
	const own = (e.note ?? titleNote(e.title))?.replace(/(pp\. \d+[–-]\d+).*$/, '$1');
	const original = originalOf(e);
	const theirs = original && noteOf(original);
	return theirs && own?.startsWith('via ') ? `${own}, ${theirs}` : own;
}

/** A title without diacritics or case, and the number of its diacritics. */
const ascii = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const diacritics = (t) => t.normalize('NFD').match(/[\u0300-\u036f]/g)?.length ?? 0;

const unclassified = [];
const missingDefaults = [];
const duplicateDefaults = [];
const works = [];
for (const eds of groups.values()) {
	eds.sort(editionOrder);
	const iast = eds.find((e) => e.script === 'iast');
	const deva = eds.find((e) => e.script === 'deva');
	const override = (table) => eds.map((e) => table[e.ref]).find(Boolean);

	// Display title: the first IAST title (GRETIL's stem forms read best), unless another spells the same title with more
	// diacritics; without editorial notes in brackets.
	const [best = iast] = iast
		? eds
				.filter((e) => e.script === 'iast' && ascii(stripNotes(e.name)) === ascii(stripNotes(iast.name)))
				.filter((e) => diacritics(stripNotes(e.name)) > diacritics(stripNotes(iast.name)))
				.sort((a, b) => diacritics(stripNotes(b.name)) - diacritics(stripNotes(a.name)))
		: [];
	const title =
		override(TITLE_OVERRIDES) ??
		// (Some titles are in Devanāgarī although the edition is in Latin script.)
		capitalise(devaToIast(stripNotes((best ?? deva).name))).replace(/\s+/g, ' ');
	for (const [file, table] of [['categories.md', CATEGORY_OVERRIDES], ['titles.md', TITLE_OVERRIDES]]) {
		const values = new Set(eds.filter((e) => table[e.ref]).map((e) => JSON.stringify(table[e.ref])));
		if (values.size > 1) console.warn(`src/content/catalogue/${file}: "${title}" is given ${[...values].join(' and ')}`);
	}
	// A fragment's placeholder does not speak for a work with several editions.
	const author =
		override(AUTHOR_OVERRIDES) ??
		eds.find((e) => e.author && (eds.length === 1 || !NOT_AN_AUTHOR.test(e.author)))?.author;
	const devaOverride = eds.map((e) => TITLE_DEVA_OVERRIDES[e.ref]).find((v) => v !== undefined);
	// The first title in Devanāgarī letters, from a Devanāgarī edition if one has it: some of those are titled in Latin
	// letters, and some files in Latin script are titled in Devanāgarī.
	const titleDeva =
		devaOverride ??
		[...eds.filter((e) => e.script === 'deva'), ...eds.filter((e) => e.script !== 'deva')]
			.map((e) => stripNotes(e.name))
			.find(hasDevanagari);

	// Category: manual override › DSBC (IAST, then Devanāgarī) › SARIT › GRETIL rules › DSBC "vividha".
	let placement = override(CATEGORY_OVERRIDES);
	let fallback = null;
	for (const e of eds) {
		if (placement || !e.dsbcCategory) continue;
		const p = isVinayaPitaka(e.dsbcCategory)
			? classifyVinaya(devaToIast((iast ?? e).name))
			: mapDsbcCategory(e.dsbcCategory);
		if (p?.category === 'other/modern') fallback ??= p;
		else if (p) placement = p;
	}
	for (const e of eds) if (!placement && e.saritCategory) placement = mapSaritCategory(e.saritCategory);
	for (const e of eds) if (!placement && e.source === 'gretil') placement = classifyGretil({ ...e, title: e.name });
	placement ??= fallback;
	if (typeof placement === 'string') placement = { category: placement };
	if (!placement) {
		unclassified.push(title);
		placement = { category: 'other/modern' };
	}

	// Link labels name the source and script ("GRETIL", "DSBC", "DSBC देवनागरी"). Where one
	// source has several editions of a work, they are told apart by a note or a number.
	const counts = {};
	const counterpart = counterparts(eds, noteOf);
	const editionsOut = eds.map((e) => {
		const source = SOURCES.find((s) => s.id === e.source);
		const base = e.transliterated ? `${source.label} (transliterated)` : source.label + (e.script === 'deva' ? ' देवनागरी' : '');
		counts[base] = (counts[base] ?? 0) + 1;
		return {
			ref: e.ref,
			source: e.source,
			sourceId: e.sourceId,
			label: base,
			script: e.script,
			title: e.title,
			note: noteOf(e),
			n: counts[base],
			...(e.transliterated && { transliterated: true, transliteratedFrom: e.transliteratedFrom }),
			...(counterpart.has(e.ref) && { counterpart: counterpart.get(e.ref) }),
			...(e.publisher && { publisher: e.publisher }),
			...(e.hasIntro && { hasIntro: true }),
			...(e.summaryOverride && e.summary && { summary: e.summary }),
			slug: e.slug,
			url: e.url,
			rawUrl: e.rawUrl,
			originalUrl: e.originalUrl,
		};
	});
	for (const e of editionsOut) {
		if (counts[e.label] > 1) e.label = e.note ? `${e.label} (${e.note})` : e.n > 1 ? `${e.label} ${e.n}` : e.label;
		delete e.note;
		delete e.n;
	}
	// Editions that would still share a label are numbered.
	const shared = {};
	for (const e of editionsOut) {
		const n = (shared[e.label] = (shared[e.label] ?? 0) + 1);
		if (n > 1) e.label += ` ${n}`;
	}
	// Default edition selection is never automated: every work with more than one Romanised (IAST) edition must have
	// exactly one predetermined default listed in src/content/catalogue/default-editions.md (`best`).
	const iastCount = editionsOut.filter((e) => e.script === 'iast').length;
	const chosen = editionsOut.filter((e) => BEST.has(e.ref));
	if (iastCount > 1) {
		if (chosen.length === 0) {
			missingDefaults.push(`${title}: ${editionsOut.filter((e) => e.script === 'iast').map((e) => e.ref).join(', ')}`);
		} else if (chosen.length > 1) {
			duplicateDefaults.push(`${title}: ${chosen.map((e) => e.ref).join(', ')}`);
		} else {
			const idx = editionsOut.indexOf(chosen[0]);
			if (idx > 0) editionsOut.unshift(editionsOut.splice(idx, 1)[0]);
		}
	} else if (chosen.length === 1) {
		const idx = editionsOut.indexOf(chosen[0]);
		if (idx > 0) editionsOut.unshift(editionsOut.splice(idx, 1)[0]);
	}

	const englishTitle = eds.find((e) => e.englishTitle)?.englishTitle;
	const summary = (eds.find((e) => !e.summaryOverride && e.summary) ?? eds.find((e) => e.summary))?.summary;

	works.push({
		title,
		...(titleDeva && { titleDeva }),
		...(englishTitle && { englishTitle }),
		...(summary && { summary }),
		...(author && { author }),
		category: placement.category,
		...(placement.section && { section: placement.section }),
		editions: editionsOut,
	});
}

if (missingDefaults.length || duplicateDefaults.length) {
	if (missingDefaults.length) {
		console.error(`\nMissing predetermined default edition in src/content/catalogue/default-editions.md (${missingDefaults.length} work(s)):`);
		for (const m of missingDefaults) console.error(`  - ${m}`);
	}
	if (duplicateDefaults.length) {
		console.error(`\nMultiple default editions listed for the same work in src/content/catalogue/default-editions.md (${duplicateDefaults.length} work(s)):`);
		for (const d of duplicateDefaults) console.error(`  - ${d}`);
	}
	process.exit(1);
}

const collator = new Intl.Collator('en', { sensitivity: 'base' });
// As the A–Z page files titles (src/pages/texts/all.astro): without the signs before the first letter (the asterisk of
// a reconstructed title) and the honorific "Ārya" as written ("Āryānityatā…" is a sandhi form and stays under A).
const sortKey = (t) =>
	t
		.normalize('NFC')
		.replace(/^[^\p{L}\p{N}]+/u, '')
		.replace(/^(ārya|arya)\s*/i, '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '');
works.sort((a, b) => collator.compare(sortKey(a.title), sortKey(b.title)));

// 4. Tie each commentary to its text: `commentaryOn` and `commentaries` name works by their first edition.
const workByRef = new Map(works.flatMap((w) => w.editions.map((e) => [e.ref, w])));
const known = (ref) => workByRef.get(ref) ?? console.warn(`commentaries: unknown edition ${ref}`);
/** Whether `work` is `of`, or a text `of` comments on, directly or through another commentary. */
const isAbove = (work, of) => Boolean(of) && (work === of || isAbove(work, workByRef.get(of.commentaryOn)));
for (const { text, commentaries } of COMMENTARIES) {
	const root = known(text);
	if (!root) continue;
	for (const ref of commentaries) {
		const work = known(ref);
		if (!work) continue;
		if (work.commentaryOn || isAbove(work, root)) {
			console.warn(`commentaries: ${ref} already has a text, or is the text itself`);
			continue;
		}
		work.commentaryOn = root.editions[0].ref;
		(root.commentaries ??= []).push(work.editions[0].ref);
	}
}

// 5. Write the catalogue.
const count = (pred) => works.filter(pred).length;
const catalog = {
	generated: new Date().toISOString(),
	sources: sourceInfo.map((s) => ({ ...s, works: count((w) => w.editions.some((e) => e.source === s.id)) })),
	groups: TAXONOMY.map((g) => ({
		...g,
		count: count((w) => w.category.startsWith(`${g.id}/`)),
		categories: g.categories.map((c) => ({ ...c, count: count((w) => w.category === `${g.id}/${c.id}`) })),
	})),
	works,
};
const out = join(root, 'src/data/catalog.json');
mkdirSync(join(root, 'src/data'), { recursive: true });
// The date changes only when the contents do: an unchanged catalogue stays the same file, so the deploy has nothing to save.
const previous = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : undefined;
const undated = (c) => JSON.stringify({ ...c, generated: '' });
if (previous && undated(previous) === undated(catalog)) catalog.generated = previous.generated;
writeFileSync(out, JSON.stringify(catalog, null, '\t') + '\n');

console.log(`\n${works.length} works from ${editions.length} editions → src/data/catalog.json`);
console.log(`  in more than one source: ${count((w) => new Set(w.editions.map((e) => e.source)).size > 1)}`);
for (const g of catalog.groups) console.log(`  ${g.label}: ${g.count}`);
if (unclassified.length) {
	console.warn(`\n${unclassified.length} works could not be classified (filed under Other › Miscellaneous):`);
	if (args.has('--report')) unclassified.forEach((t) => console.warn(`  - ${t}`));
}
if (args.has('--report')) {
	console.log('\nMerged across sources:');
	for (const w of works.filter((w) => new Set(w.editions.map((e) => e.source)).size > 1))
		console.log(`  ${w.title}  ⟵  ${w.editions.map((e) => `${e.label}: ${e.title}`).join(' | ')}`);
}
