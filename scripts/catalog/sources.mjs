// Source adapters. Each source is a GitHub repository in the meobtis organisation containing
// Markdown files with YAML front matter. A repository is complete (every text of its source); the adapter
// decides which texts MEOBTIS indexes, e.g. SARIT's texts that are not Buddhist are left out here. To add a source, write
// src/content/sources/<id>.md (name, links, terms, credit) and add a `load(dir)` function to ADAPTERS that returns edition
// records:
//
//   {
//     source: 'gretil',            // the source's id
//     sourceId: 'sa_…',            // stable ID of the text within the source
//     title: 'Abhidharmakośa',     // as given by the source (IAST or Devanāgarī)
//     author?: 'Vasubandhu',
//     script: 'iast' | 'deva',
//     path: 'texts/…/x.md',        // path of the Markdown file within the repository
//     originalUrl: 'https://…',    // the text on the original website
//     note?: 'alternative version',// distinguishes several editions from one source
//     dsbcCategory?: ['sūtrapiṭaka', 'avadāna'],
//   }

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { listContent } from '../../src/lib/content.mjs';
import { devaToIast } from './text.mjs';

/** Clone (or update) a source repository into the cache directory and return its path. */
export function checkout(repo, cacheDir) {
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

/** All Markdown files under `dir/texts`, except catalogue files, with parsed front matter. */
function readTexts(dir) {
	const out = [];
	const walk = (d) => {
		for (const entry of readdirSync(d, { withFileTypes: true })) {
			const p = join(d, entry.name);
			if (entry.isDirectory()) walk(p);
			else if (entry.name.endsWith('.md') && entry.name !== 'CATALOG.md') {
				const m = readFileSync(p, 'utf8').match(/^---\n([\s\S]*?)\n---/);
				if (m) out.push({ path: relative(dir, p).split('\\').join('/'), data: parseYaml(m[1]) });
			}
		}
	};
	walk(join(dir, 'texts'));
	return out.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * Buddhist SARIT texts that MEOBTIS does not index (a decision of this website, not of the repository):
 * - asvaghosa-buddhacarita: coded for linguistic analysis, with markers inside the words (`X(C … C)`, `*`, `+`), so
 *   not readable as it stands; DSBC has two readable editions of the text.
 */
const SARIT_EXCLUDED = new Set(['asvaghosa-buddhacarita']);

/**
 * Buddhist GRETIL texts that GRETIL files outside its two Buddhist sections (under Poetry), so the repository marks
 * them `buddhist: false`. MEOBTIS indexes them anyway: Aśvaghoṣa's Buddhacarita and Saundarananda (two editions each)
 * and the Buddhist dramatic fragments edited by Klaus Wille.
 */
const GRETIL_ALSO_BUDDHIST = new Set([
	'sa_azvaghoSa-buddhacarita',
	'sa_azvaghoSa-buddhacarita-alt',
	'sa_azvaghoSa-saundarAnanda',
	'sa_azvaghoSa-saundarAnanda-edmatsunami',
	'sa_dramatic-fragments-buddhist',
]);

/** A text's script from its front matter: `deva` (formerly also written `devanagari`), else IAST. */
const scriptOf = (data) => (String(data.script).startsWith('deva') ? 'deva' : 'iast');

/**
 * Some IAST editions are machine transliterations of a Devanāgarī edition from the same source (made with
 * Aksharamukha). They say so in their front matter (`transliterated_from`); `original` is the id of that edition.
 */
function transliteration(data, source, original) {
	return data.transliterated_from ? { transliterated: true, transliteratedFrom: `${source}:${original}` } : {};
}

/**
 * GRETIL titles often carry edition notes and descriptions, e.g.
 * "Prajñāpāramitāhṛdayasūtra, saṃkṣiptamātṛkā", "Vasudhārādhāraṇī-Gilgit",
 * "Jñānālokālaṃkārasūtra = JĀA", "Śarīrārthagāthā a chapter of his Yogācārabhūmi".
 * Split them into the work's title and an edition note.
 */
function splitGretilTitle(raw) {
	let title = raw
		.replace(/\s*\((?:[^)]*)\)\s*/g, (m) => (/[?_]/.test(m) ? '' : m)) // "auto(?)-commentary" artefacts
		.replace(/\s+=\s+\S+$/, '')
		.replace(/\s+(a|his) (commentary|chapter)\b.*$|\s+subcommentary on\b.*$/, '')
		.trim();
	const notes = [];
	let m;
	// ", saṃkṣiptamātṛkā" / ", 1-8, 11-12" — but not ", Sumāgadhāvadāna" (a capitalised title).
	if ((m = title.match(/^(.+?),\s*([^A-ZĀĪŪṚŚṢṆṬḌ].*?)[,\s]*$/u))) [title, notes[0]] = [m[1], m[2]];
	if ((m = title.match(/^(.+?)\s+(\d+(?:\s*[-–]\s*\d+)?)$/))) [title, notes[1]] = [m[1], m[2]];
	else if ((m = title.match(/^(.+?)-(fragments?|gilgit|\d+)$/i))) [title, notes[1]] = [m[1], m[2]];
	else if ((m = title.match(/^(.+?)\s+(Sanskrit reconstruction|part [ivx]+)$/i))) [title, notes[1]] = [m[1], m[2]];
	let note = notes
		.filter(Boolean)
		.map((n) => (/^\d/.test(n) && n.length > 12 ? 'selected chapters' : n.replace(/-/g, '–')))
		.reverse()
		.join(', ');
	return { title: title.trim(), note: note || undefined };
}

/** How each source's texts are read. Its name, links, credit and terms are in src/content/sources/<id>.md. */
const ADAPTERS = {
	gretil: {
		load(dir) {
			const manifest = JSON.parse(readFileSync(join(dir, 'data/manifest.json'), 'utf8'));
			const byId = new Map(manifest.map((e) => [e.id, e]));
			// The repository has every Sanskrit text of GRETIL; MEOBTIS indexes the Buddhist ones (`buddhist: true`,
			// GRETIL's sections Religious Literature / Buddhist and Philosophy / Buddhist).
			const all = readTexts(dir);
			const indexed = all.filter(({ data }) => data.buddhist !== false || GRETIL_ALSO_BUDDHIST.has(data.gretil_id));
			this.skipped = all.length - indexed.length;
			return indexed.map(({ path, data }) => {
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
					gretilSection: data.category,
				};
			});
		},
	},
	dsbc: {
		load(dir) {
			// Books are also exported one file per chapter (front matter has `chapter`); index whole books only.
			return readTexts(dir)
				.filter(({ data }) => data.chapter === undefined)
				.map(({ path, data }) => {
					const script = scriptOf(data);
					const parts = String(data.category).split('/');
					return {
						source: 'dsbc',
						sourceId: String(data.book_id),
						title: String(data.title).trim(),
						script,
						path,
						originalUrl: data.source_url,
						dsbcCategory: script === 'deva' ? parts.map(devaToIast) : parts,
						...transliteration(data, 'dsbc', data.transliterated_from_book_id),
					};
				});
		},
	},
	sarit: {
		load(dir) {
			// The repository has every SARIT text; MEOBTIS indexes the Buddhist ones (`buddhist: true`).
			const all = readTexts(dir);
			const indexed = all.filter(({ data }) => data.buddhist !== false && !SARIT_EXCLUDED.has(String(data.sarit_id).replace(/-iast$/, '')));
			this.skipped = all.filter(({ data }) => !('transliterated_from' in data)).length - indexed.filter(({ data }) => !('transliterated_from' in data)).length;
			return indexed.map(({ path, data }) => ({
				source: 'sarit',
				sourceId: String(data.sarit_id),
				title: String(data.title).trim(),
				author: data.author ? String(data.author).trim() : undefined,
				script: scriptOf(data),
				path,
				originalUrl: data.source_url,
				saritCategory: data.category,
				...transliteration(data, 'sarit', String(data.sarit_id).replace(/-iast$/, '')),
			}));
		},
	},
	wikisource: {
		load(dir) {
			// The repository has every transcribed Index of the category; MEOBTIS indexes the Buddhist ones assessed as Sanskrit
			// or Sanskrit mixed with Newar (`language: sa` or `mixed`), each in Devanāgarī and in IAST; the Newar texts are not indexed.
			return readTexts(dir)
				.filter(({ data }) => data.buddhist !== false && (data.language === 'sa' || data.language === 'mixed'))
				.map(({ path, data }) => {
					const id = path.replace(/^.*\//, '').replace(/\.md$/, '');
					const romanized = data.script === 'iast';
					return {
						source: 'wikisource',
						sourceId: romanized ? `${id}-iast` : id,
						title: String(data.title).trim(),
						script: romanized ? 'iast' : 'deva',
						path,
						originalUrl: `https://www.archivenepal.org/search?q=${encodeURIComponent(String(data.title).trim().replace(/\s*\(.*\)$/, ''))}`,
						...(romanized ? { transliterated: true, transliteratedFrom: `wikisource:${id}` } : {}),
					};
				});
		},
	},
	nagarjuna: {
		load(dir) {
			return readTexts(dir).map(({ path, data }) => ({
				source: 'nagarjuna',
				sourceId: path.replace(/^.*\//, '').replace(/\.md$/, ''),
				title: String(data.title).trim(),
				author: data.author ? String(data.author).trim() : undefined,
				script: 'iast',
				path,
				originalUrl: 'https://github.com/meobtis/nagarjuna',
				publisher: path.includes('ratnavali')
					? 'Tibetan Classics Publishing House, Lhasa'
					: path.includes('yonezawa')
						? 'Naritasan Institute for Buddhist Studies'
						: 'Zhongxi Book Company, Shanghai',
				note: path.includes('fragments') ? 'Sanskrit fragments' : undefined,
			}));
		},
	},
	mahavastu: {
		load(dir) {
			return readTexts(dir).map(({ path, data }) => ({
				source: 'mahavastu',
				sourceId: path.replace(/^.*\//, '').replace(/\.md$/, ''),
				title: String(data.title).trim(),
				script: 'iast',
				path,
				originalUrl: 'https://github.com/meobtis/mahavastu',
			}));
		},
	},
	iriab: {
		load(dir) {
			return readTexts(dir).map(({ path, data }) => ({
				source: 'iriab',
				sourceId: path.replace(/^.*\//, '').replace(/\.md$/, ''),
				title: String(data.title).trim(),
				author: data.author ? String(data.author).trim() : undefined,
				script: 'iast',
				path,
				originalUrl: 'https://list.indology.info/pipermail/indology/2019-May/050105.html',
				note: data.source_edition ? String(data.source_edition).replace(/^ARIRIAB\s*/, '') : undefined,
			}));
		},
	},
	bdrc: {
		load(dir) {
			// The repository has every e-text found in OpenPecha-Data that is mainly in Latin or Devanāgarī script; a few are
			// Tibetan (Wylie), English, Pāli or Gāndhārī layers of a work (`language`). MEOBTIS indexes the Sanskrit Buddhist ones in Latin or Devanāgarī script;
			// the Tibetan-script extracts (`script: tibt`) are in the repository but are not works of their own.
			return readTexts(dir)
				.filter(({ data }) => data.buddhist !== false && (data.language ?? 'sa') === 'sa' && data.script !== 'tibt')
				.map(({ path, data }) => {
					const romanizedFromDeva = data.script === 'iast' && data.transliterated_from;
					return {
						source: 'bdrc',
						sourceId: romanizedFromDeva ? `${data.bdrc_id}-iast` : String(data.bdrc_id),
						title: String(data.title).trim(),
						author: undefined,
						script: data.script === 'deva' ? 'deva' : 'iast',
						path,
						originalUrl: data.source_repository,
						note: data.original_collection ? `via ${data.original_collection}` : undefined,
						// "dsbc: texts/…": the file of the DSBC repository whose text this copy was rebuilt from.
						copyOf: data.rebuilt_from ? String(data.rebuilt_from).match(/^dsbc:\s*(.+)$/)?.[1].trim() : undefined,
						...(romanizedFromDeva ? { transliterated: true, transliteratedFrom: `bdrc:${data.bdrc_id}` } : {}),
					};
				});
		},
	},
	schoyen: {
		load(dir) {
			return readTexts(dir).map(({ path, data }) => ({
				source: 'schoyen',
				sourceId: String(data.schoyen_id),
				title: String(data.title).trim(),
				author: data.author ? String(data.author).trim() : undefined,
				script: scriptOf(data),
				path,
				originalUrl: data.source_url,
			}));
		},
	},
	titus: {
		load(dir) {
			return readTexts(dir).map(({ path, data }) => ({
				source: 'titus',
				sourceId: String(data.titus_id),
				title: String(data.title).trim(),
				author: data.author ? String(data.author).trim() : undefined,
				script: 'iast',
				path,
				originalUrl: data.source_url,
			}));
		},
	},
};

/** The sources in the order their editions are listed (`order` in src/content/sources). */
export const SOURCES = listContent('sources').map(({ id, data, body }) => {
	if (!ADAPTERS[id]) throw new Error(`src/content/sources/${id}.md: no adapter in scripts/catalog/sources.mjs`);
	const { order, label, name, homepage, repo, publisher, terms, termsUrl } = data;
	return { id, label, name, homepage, repo, publisher, credit: body, terms, termsUrl, load: ADAPTERS[id].load };
});
for (const id of Object.keys(ADAPTERS))
	if (!SOURCES.some((s) => s.id === id)) throw new Error(`No src/content/sources/${id}.md for the ${id} adapter`);
