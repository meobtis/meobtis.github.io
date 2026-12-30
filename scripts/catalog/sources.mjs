// Source adapters. Each source is a GitHub repository in the meobtis organisation containing
// Markdown files with YAML front matter. A repository is meant to be complete (every text of its source); the adapter
// decides which texts MEOBTIS indexes, e.g. SARIT's texts that are not Buddhist are left out here. To add a source, write
// src/content/sources/<id>.md (name, links, terms, credit) and add an entry to ADAPTERS with the extra front matter keys it
// reads from that file (`settings`: hand-kept lists belong there, not here) and a `load(dir, settings)` function that
// returns edition records:
//
//   {
//     source: 'gretil',            // the source's id
//     sourceId: 'sa_…',            // stable ID of the text within the source
//     title: 'Abhidharmakośa',     // as given by the source (IAST or Devanāgarī)
//     name?: 'Abhidharmakośa',     // the title without the source's catalogue prefix, for grouping and the work's title
//     author?: 'Vasubandhu',
//     script: 'iast' | 'deva',
//     path: 'texts/…/x.md',        // path of the Markdown file within the repository
//     originalUrl: 'https://…',    // the text on the original website
//     note?: 'alternative version',// distinguishes several editions from one source
//     seq?: '2013-0241',           // orders the editions of this source within a work, where the IDs do not
//     dsbcCategory?: ['sūtrapiṭaka', 'avadāna'],
//   }

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { listContent } from '../../src/lib/content.mjs';
import { devaToIast } from './text.mjs';

/** Clone (or update) a source repository into the cache directory and return its path. */
function checkout(repo, cacheDir) {
	const dir = join(cacheDir, repo.split('/')[1]);
	const url = `https://github.com/${repo}.git`;
	if (existsSync(join(dir, '.git'))) {
		execFileSync('git', ['-C', dir, 'fetch', '--depth', '1', 'origin'], { stdio: 'inherit' });
		execFileSync('git', ['-C', dir, 'reset', '--hard', 'FETCH_HEAD'], { stdio: 'inherit' });
	} else {
		execFileSync('git', ['clone', '--depth', '1', url, dir], { stdio: 'inherit' });
	}
	return dir;
}

/**
 * The directory a source repository is read from:
 * - with MEOBTIS_SOURCES_DIR set, the local checkout <MEOBTIS_SOURCES_DIR>/<name>, read as it is (never fetched or
 *   changed), including uncommitted work;
 * - with `offline`, the copy already in the cache;
 * - otherwise the cached copy, cloned or updated first (which discards any change made inside the cache).
 */
export function sourceDir(repo, cacheDir, offline) {
	const name = repo.split('/')[1];
	const local = process.env.MEOBTIS_SOURCES_DIR;
	if (!local && !offline) return checkout(repo, cacheDir);
	const dir = local ? resolve(local, name) : join(cacheDir, name);
	if (!existsSync(dir))
		throw new Error(
			local
				? `MEOBTIS_SOURCES_DIR: no checkout of ${repo} at ${dir}`
				: `No copy of ${repo} at ${dir}: run once without --offline`,
		);
	return dir;
}

/** Lists of the repository's texts, which are not texts. */
const INDEX_FILES = new Set(['CATALOG.md', 'TRANSLITERATED.md']);

/** Lightweight introduction metadata cached per file path during readTexts(dir) (no prose in catalog.json). */
const introMetaCache = new Map();

/** All Markdown files under `dir/texts`, except catalogue files, with parsed front matter. */
function readTexts(dir) {
	const out = [];
	const walk = (d) => {
		for (const entry of readdirSync(d, { withFileTypes: true })) {
			const p = join(d, entry.name);
			if (entry.isDirectory()) walk(p);
			else if (entry.name.endsWith('.md') && !INDEX_FILES.has(entry.name)) {
				// A byte-order mark and Windows line ends are accepted.
				const raw = readFileSync(p, 'utf8');
				const m = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
				if (m) {
					const data = parseYaml(m[1]) ?? {};
					const body = raw.slice(m[0].length);
					const rel = relative(dir, p).split('\\').join('/');
					const meta = {};
					if (typeof data.english_title === 'string' && data.english_title.trim()) meta.englishTitle = data.english_title.trim();
					if (typeof data.summary === 'string' && data.summary.trim()) meta.summary = data.summary.trim();
					if (data.summary_override) meta.summaryOverride = true;
					if (data.intro_updated && /^##[ \t]+Introduction[ \t]*$/m.test(body)) meta.hasIntro = true;
					introMetaCache.set(join(dir, rel), meta);
					out.push({ path: rel, data });
				} else console.warn(`${p}: no front matter, so it is not indexed`);
			}
		}
	};
	walk(join(dir, 'texts'));
	return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** A list or map in the front matter of src/content/sources/<id>.md. */
function setting(settings, id, name, kind) {
	const value = settings[name];
	const ok = {
		list: Array.isArray(value),
		map: value && typeof value === 'object' && !Array.isArray(value),
		text: typeof value === 'string',
	}[kind];
	if (!ok) throw new Error(`src/content/sources/${id}.md: "${name}" must be a ${kind}`);
	return value;
}

/** Warn about the entries of such a list that match no file of the repository. */
function unmatched(id, name, entries, found) {
	for (const entry of entries)
		if (!found.has(entry)) console.warn(`src/content/sources/${id}.md: "${name}" names ${entry}, which the repository does not have`);
}

/** A text's script from its front matter: `deva` (formerly also written `devanagari`), else IAST. */
const scriptOf = (data) => (String(data.script).startsWith('deva') ? 'deva' : 'iast');

const fileId = (path) => path.replace(/^.*\//, '').replace(/\.md$/, '');

/**
 * Some IAST editions are machine transliterations of a Devanāgarī edition from the same source (made with
 * Aksharamukha). They say so in their front matter (`transliterated_from`); `original` is the id of that edition.
 */
function transliteration(data, source, original) {
	return data.transliterated_from ? { transliterated: true, transliteratedFrom: `${source}:${original}` } : {};
}

/** A part of a title after a comma that describes the edition, not the text: numbers, a recension, a chapter, a state. */
const EDITION_NOTE = /^(?:\d|.*(?:mātṛkā|fragments?|transliteration|translated|version|vastu)(?!\p{L}))/u;

/**
 * GRETIL titles often carry edition notes and descriptions, e.g.
 * "Prajñāpāramitāhṛdayasūtra, saṃkṣiptamātṛkā", "Vasudhārādhāraṇī-Gilgit",
 * "Jñānālokālaṃkārasūtra = JĀA", "Śarīrārthagāthā a chapter of his Yogācārabhūmi".
 * Split them into the work's title and an edition note. A named subtitle ("Vinayaviniścaya, upāliparipṛcchā",
 * "Bodhisattvāvadānakalpalatā 93, Sumāgadhāvadāna") stays in the title.
 */
function splitGretilTitle(raw) {
	let title = raw
		.replace(/\s*\((?:[^)]*)\)\s*/g, (m) => (/[?_]/.test(m) ? '' : m)) // "auto(?)-commentary" artefacts
		.replace(/\s+=\s+\S+$/, '')
		.replace(/\s+(a|his) (commentary|chapter)\b.*$|\s+subcommentary on\b.*$/, '')
		.trim();
	const notes = [];
	let m;
	if ((m = title.match(/^(.+?),\s*([^\s,].*?)[,\s]*$/)) && EDITION_NOTE.test(m[2])) [title, notes[0]] = [m[1], m[2]];
	if ((m = title.match(/^(.+?)\s+(\d+(?:\s*[-–]\s*\d+)?)$/))) [title, notes[1]] = [m[1], m[2]];
	else if ((m = title.match(/^(.+?)-(fragments?|gilgit|\d+)$/i))) [title, notes[1]] = [m[1], m[2]];
	else if ((m = title.match(/^(.+?),?\s+(Sanskrit reconstruction|part [ivx]+)$/i))) [title, notes[1]] = [m[1], m[2]];
	const note = notes
		.filter(Boolean)
		.map((n) => n.replace(/-/g, '–'))
		.reverse()
		.join(', ');
	return { title: title.trim(), note: note || undefined };
}

/** How each source's texts are read. Its name, links, credit and terms are in src/content/sources/<id>.md. */
const ADAPTERS = {
	gretil: {
		settings: ['alsoIndexed'],
		load(dir, settings) {
			const manifest = JSON.parse(readFileSync(join(dir, 'data/manifest.json'), 'utf8'));
			const byId = new Map(manifest.map((e) => [e.id, e]));
			// The repository has every Sanskrit text of GRETIL; MEOBTIS indexes the Buddhist ones (`buddhist: true`,
			// GRETIL's sections Religious Literature / Buddhist and Philosophy / Buddhist) and those listed in
			// `alsoIndexed`.
			const all = readTexts(dir);
			const also = new Set(setting(settings, 'gretil', 'alsoIndexed', 'list'));
			unmatched('gretil', 'alsoIndexed', also, new Set(all.map(({ data }) => data.gretil_id)));
			const indexed = all.filter(({ data }) => data.buddhist !== false || also.has(data.gretil_id));
			const records = indexed.map(({ path, data }) => {
				const entry = byId.get(data.gretil_id);
				const catalogTitle = entry?.catalog_title ?? '';
				// Bracketed notes in GRETIL's catalogue distinguish versions, e.g. "[alternative version]".
				const catalogNote = catalogTitle
					.match(/\[([^\]]+)\]/g)
					?.map((n) => n.slice(1, -1))
					.find((n) => /version|ed\.|only|extracted|fragment/i.test(n));
				const { title, note } = splitGretilTitle(String(data.title));
				return {
					source: 'gretil',
					sourceId: data.gretil_id,
					title,
					note: note ?? catalogNote,
					author: data.author ? String(data.author).trim() : undefined,
					script: 'iast',
					path,
					originalUrl: data.source_url,
					catalogTitle,
					gretilSection: data.source_category ?? data.category,
				};
			});
			return { records, skipped: all.length - indexed.length };
		},
	},
	dsbc: {
		load(dir) {
			// Books are also exported one file per chapter (front matter has `chapter`); index whole books only. Books
			// marked not Buddhist (`buddhist: false`) or without a text (`no_text: true`, where DSBC's own pages are empty)
			// are not indexed, nor is a transliteration of such a book.
			const books = readTexts(dir).filter(({ data }) => data.chapter === undefined);
			const listed = books.filter(({ data }) => data.buddhist !== false && data.no_text !== true);
			const ids = new Set(listed.map(({ data }) => String(data.book_id)));
			const indexed = listed.filter(
				({ data }) => !data.transliterated_from || ids.has(String(data.transliterated_from_book_id)),
			);
			const records = indexed.map(({ path, data }) => {
				const script = scriptOf(data);
				// A book listed under Devanāgarī names its categories in that script, whatever script its text is in.
				const parts = String(data.source_category ?? data.category).split('/').map(devaToIast);
				return {
					source: 'dsbc',
					sourceId: String(data.book_id),
					title: String(data.title).trim(),
					// Named where DSBC's own record or a colophon gives one.
					author: data.author ? String(data.author).trim() : undefined,
					script,
					path,
					originalUrl: data.source_url,
					dsbcCategory: parts,
					...transliteration(data, 'dsbc', data.transliterated_from_book_id),
				};
			});
			return { records, skipped: books.length - indexed.length };
		},
	},
	sarit: {
		settings: ['excluded'],
		load(dir, settings) {
			// The repository has every SARIT text; MEOBTIS indexes the Buddhist ones (`buddhist: true`) that are not
			// listed in `excluded`.
			const all = readTexts(dir);
			const idOf = (data) => String(data.sarit_id).replace(/-iast$/, '');
			const excluded = new Set(setting(settings, 'sarit', 'excluded', 'list'));
			unmatched('sarit', 'excluded', excluded, new Set(all.map(({ data }) => idOf(data))));
			const indexed = all.filter(({ data }) => data.buddhist !== false && !excluded.has(idOf(data)));
			// Texts, not files: a transliteration is a second file of the same text.
			const texts = (list) => list.filter(({ data }) => !data.transliterated_from).length;
			const records = indexed.map(({ path, data }) => ({
				source: 'sarit',
				sourceId: String(data.sarit_id),
				title: String(data.title).trim(),
				author: data.author ? String(data.author).trim() : undefined,
				script: scriptOf(data),
				path,
				originalUrl: data.source_url,
				saritCategory: data.source_category ?? data.category,
				...transliteration(data, 'sarit', idOf(data)),
			}));
			return { records, skipped: texts(all) - texts(indexed) };
		},
	},
	wikisource: {
		settings: ['originalSearch'],
		load(dir, settings) {
			// The repository has every transcribed Index of the category; MEOBTIS indexes the Buddhist ones assessed as Sanskrit
			// or Sanskrit mixed with Newar (`language: sa` or `mixed`), each in Devanāgarī and in IAST; the Newar texts are not indexed.
			const search = setting(settings, 'wikisource', 'originalSearch', 'text');
			const records = readTexts(dir)
				.filter(({ data }) => data.buddhist !== false && (data.language === 'sa' || data.language === 'mixed'))
				.map(({ path, data }) => {
					const id = fileId(path);
					const romanized = data.script === 'iast';
					const title = String(data.title).trim();
					return {
						source: 'wikisource',
						sourceId: romanized ? `${id}-iast` : id,
						title,
						script: romanized ? 'iast' : 'deva',
						path,
						originalUrl: search.replace('{title}', encodeURIComponent(title.replace(/\s*\(.*\)$/, ''))),
						...(romanized ? { transliterated: true, transliteratedFrom: `wikisource:${id}` } : {}),
					};
				});
			return { records };
		},
	},
	nagarjuna: {
		settings: ['publishers'],
		load(dir, settings) {
			const publishers = setting(settings, 'nagarjuna', 'publishers', 'map');
			const records = readTexts(dir).map(({ path, data }) => {
				const id = fileId(path);
				if (!publishers[id]) console.warn(`src/content/sources/nagarjuna.md: no publisher for ${id} (in "publishers")`);
				return {
					source: 'nagarjuna',
					sourceId: id,
					title: String(data.title).trim(),
					author: data.author ? String(data.author).trim() : undefined,
					script: 'iast',
					path,
					originalUrl: `https://github.com/${settings.repo}`,
					publisher: publishers[id],
				};
			});
			unmatched('nagarjuna', 'publishers', Object.keys(publishers), new Set(records.map((r) => r.sourceId)));
			return { records };
		},
	},
	mahavastu: {
		load(dir, settings) {
			const records = readTexts(dir).map(({ path, data }) => ({
				source: 'mahavastu',
				sourceId: fileId(path),
				title: String(data.title).trim(),
				script: 'iast',
				path,
				originalUrl: `https://github.com/${settings.repo}`,
			}));
			return { records };
		},
	},
	iriab: {
		settings: ['originals'],
		load(dir, settings) {
			const originals = Object.entries(setting(settings, 'iriab', 'originals', 'map'));
			const records = readTexts(dir).map(({ path, data }) => {
				const edition = String(data.source_edition ?? '');
				const original = originals.find(([series]) => edition.startsWith(series))?.[1];
				if (!original) console.warn(`src/content/sources/iriab.md: no "originals" address for ${path} ("${edition}")`);
				// Instalments follow the order of publication (year, then page), not of their file names.
				const year = edition.match(/\((\d{4})\)/)?.[1] ?? '';
				const page = edition.match(/\bpp?\.\s*(\d+)/)?.[1] ?? '';
				return {
					source: 'iriab',
					sourceId: fileId(path),
					title: String(data.title).trim(),
					author: data.author ? String(data.author).trim() : undefined,
					script: 'iast',
					path,
					originalUrl: original ?? settings.homepage,
					note: edition ? edition.replace(/^ARIRIAB\s*/, '') : undefined,
					seq: `${year}-${page.padStart(4, '0')}`,
				};
			});
			return { records };
		},
	},
	bdrc: {
		settings: ['titlePrefixes'],
		load(dir, settings) {
			const prefixes = setting(settings, 'bdrc', 'titlePrefixes', 'list');
			const prefix = prefixes.length ? new RegExp(`^(?:${prefixes.join('|')})\\s*:\\s*`, 'u') : undefined;
			// The repository has every e-text found in OpenPecha-Data that is mainly in Latin or Devanāgarī script; a few are
			// Tibetan (Wylie), English, Chinese, Newar, Pāli or Gāndhārī layers of a work (`language`). MEOBTIS indexes the
			// Buddhist ones in Sanskrit or Sanskrit mixed with another language (`language: sa` or `mixed`) in Latin or
			// Devanāgarī script, one for each text: an e-text with the same body as an earlier one (`duplicate_of`) is left
			// out. The Tibetan-script extracts (`script: tibt`) are in the repository but are not works of their own.
			const records = readTexts(dir)
				.filter(
					({ data }) =>
						data.buddhist !== false &&
						['sa', 'mixed'].includes(data.language ?? 'sa') &&
						data.script !== 'tibt' &&
						!data.duplicate_of,
				)
				.map(({ path, data }) => {
					const romanizedFromDeva = data.script === 'iast' && data.transliterated_from;
					const title = String(data.title).trim();
					return {
						source: 'bdrc',
						sourceId: romanizedFromDeva ? `${data.bdrc_id}-iast` : String(data.bdrc_id),
						title,
						name: prefix ? title.replace(prefix, '') : title,
						// Copied from the DSBC file a copy was rebuilt from.
						author: data.author ? String(data.author).trim() : undefined,
						script: data.script === 'deva' ? 'deva' : 'iast',
						path,
						originalUrl: data.source_repository,
						note: data.original_collection ? `via ${data.original_collection}` : undefined,
						// "dsbc: texts/…": the file of the DSBC repository whose text this copy was rebuilt from.
						copyOf: data.rebuilt_from ? String(data.rebuilt_from).match(/^dsbc:\s*(.+)$/)?.[1].trim() : undefined,
						...(romanizedFromDeva ? { transliterated: true, transliteratedFrom: `bdrc:${data.bdrc_id}` } : {}),
					};
				});
			return { records };
		},
	},
	schoyen: {
		load(dir) {
			const records = readTexts(dir).map(({ path, data }) => ({
				source: 'schoyen',
				sourceId: String(data.schoyen_id),
				title: String(data.title).trim(),
				author: data.author ? String(data.author).trim() : undefined,
				script: scriptOf(data),
				path,
				originalUrl: data.source_url,
			}));
			return { records };
		},
	},
	titus: {
		load(dir) {
			const records = readTexts(dir).map(({ path, data }) => ({
				source: 'titus',
				sourceId: String(data.titus_id),
				title: String(data.title).trim(),
				author: data.author ? String(data.author).trim() : undefined,
				script: 'iast',
				path,
				originalUrl: data.source_url,
			}));
			return { records };
		},
	},
};

/** The front matter every file of src/content/sources may have; an adapter adds its own `settings`. */
const SOURCE_KEYS = ['order', 'label', 'name', 'homepage', 'repo', 'publisher', 'terms', 'termsUrl'];

/**
 * The sources in the order their editions are listed (`order` in src/content/sources). `load(dir)` returns the edition
 * records and, where the adapter leaves some texts out, their number (`skipped`).
 */
export const SOURCES = listContent('sources').map(({ id, data, body }) => {
	const adapter = ADAPTERS[id];
	if (!adapter) throw new Error(`src/content/sources/${id}.md: no adapter in scripts/catalog/sources.mjs`);
	const known = [...SOURCE_KEYS, ...(adapter.settings ?? [])];
	for (const key of Object.keys(data))
		if (!known.includes(key)) throw new Error(`src/content/sources/${id}.md: unknown field "${key}"`);
	const { label, name, homepage, repo, publisher, terms, termsUrl } = data;
	const info = { id, label, name, homepage, repo, publisher, credit: body, terms, termsUrl };
	return {
		...info,
		load: (dir) => {
			const res = adapter.load(dir, data);
			for (const r of res.records) {
				const meta = introMetaCache.get(join(dir, r.path));
				if (meta) Object.assign(r, meta);
			}
			return res;
		},
	};
});
for (const id of Object.keys(ADAPTERS))
	if (!SOURCES.some((s) => s.id === id)) throw new Error(`No src/content/sources/${id}.md for the ${id} adapter`);
