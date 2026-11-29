// Source adapters. Each source is a GitHub repository in the meobtis organisation containing
// Markdown files with YAML front matter. A repository is complete (every text of its source); the adapter
// decides which texts MEOBTIS indexes, e.g. SARIT's texts that are not Buddhist are left out here. To add a source, add an entry to SOURCES with a
// `load(dir)` function that returns edition records:
//
//   {
//     source: 'gretil',            // SOURCES[].id
//     sourceId: 'sa_…',            // stable ID of the text within the source
//     title: 'Abhidharmakośa',     // as given by the source (IAST or Devanāgarī)
//     author?: 'Vasubandhu',
//     script: 'iast' | 'deva',
//     path: 'texts/…/x.md',        // path of the Markdown file within the repository
//     originalUrl: 'https://…',    // the text on the original website
//     note?: 'alternative version',// distinguishes several editions from one source
//     dsbcCategory?: ['sūtrapiṭaka', 'avadāna'],
//   }
//
// Each source also gives its attribution: `publisher`, `credit` (one sentence shown with every
// edition) and its terms of use (`terms`, `termsUrl`).

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';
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

export const SOURCES = [
	{
		id: 'gretil',
		label: 'GRETIL',
		name: 'Göttingen Register of Electronic Texts in Indian Languages',
		homepage: 'https://gretil.sub.uni-goettingen.de/gretil.html',
		repo: 'meobtis/gretil',
		// Attribution shown with every edition, in the footer and on the About and Sources pages.
		publisher: 'Göttingen State and University Library',
		credit:
			'Text from GRETIL, the Göttingen Register of Electronic Texts in Indian Languages, ' +
			'maintained by the Göttingen State and University Library (SUB Göttingen), ' +
			'and its contributors named in the edition details.',
		terms: 'Licence as stated in each text; most are licensed CC BY-NC-SA 4.0.',
		termsUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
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
	{
		id: 'dsbc',
		label: 'DSBC',
		name: 'Digital Sanskrit Buddhist Canon',
		homepage: 'https://www.dsbcproject.org',
		repo: 'meobtis/dsbc',
		publisher: 'University of the West',
		credit:
			'Text from the Digital Sanskrit Buddhist Canon (DSBC), a project of the University of the West ' +
			'with the Nagarjuna Institute, Kathmandu, and the input and proof-reading staff named in the edition details.',
		terms: 'For non-commercial educational and research use, under the DSBC usage policy.',
		termsUrl: 'https://www.dsbcproject.org/pages/usage-policy',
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
	{
		id: 'sarit',
		label: 'SARIT',
		name: 'Search and Retrieval of Indic Texts',
		homepage: 'https://sarit.indology.info',
		repo: 'meobtis/sarit',
		publisher: 'the SARIT project',
		credit:
			'Text from SARIT (Search and Retrieval of Indic Texts), a library of TEI-encoded Indic texts developed with ' +
			'funding from the German Research Foundation (DFG) and the US National Endowment for the Humanities (NEH), ' +
			'with the editors and the data-entry and encoding contributors named in the edition details.',
		terms: 'Licence as stated in each text: CC BY-SA 4.0 or 3.0 (attribution and share-alike). Changes made in converting it are listed in the edition details.',
		termsUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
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
	{
		id: 'wikisource',
		label: 'Archive Nepal',
		name: 'Archive Nepal: Nepalbhasa manuscripts',
		homepage:
			'https://www.archivenepal.org/search?size=n_100_n&filters%5B0%5D%5Bfield%5D=type&filters%5B0%5D%5Bvalues%5D%5B0%5D=Manuscript&filters%5B0%5D%5Btype%5D=all&filters%5B1%5D%5Bfield%5D=collection&filters%5B1%5D%5Bvalues%5D%5B0%5D=Nepalbhasa%20manuscripts&filters%5B1%5D%5Btype%5D=all',
		repo: 'meobtis/wikisource',
		publisher: 'Archive Nepal',
		credit:
			'Text from the Nepalbhasa manuscripts collection of Archive Nepal, digitised with UNESCO and the Asha Archives. ' +
			'Archive Nepal stores the manuscripts on Wikisource, where volunteers transcribed them; some pages are unproofread ' +
			'automatic transcription, and the proofreading levels are given in the edition details.',
		terms: 'The transcriptions are on Wikisource under the Creative Commons Attribution-ShareAlike licence (CC BY-SA 4.0).',
		termsUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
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
	{
		id: 'nagarjuna',
		label: 'Nāgārjuna editions',
		name: 'Critical editions of works of Nāgārjuna (Ye Shaoyong; Li Xuezhu; Phurtsham; Yonezawa)',
		homepage: 'https://github.com/meobtis/nagarjuna',
		repo: 'meobtis/nagarjuna',
		publisher: 'Zhongxi Book Company; Tibetan Classics Publishing House; Naritasan Institute for Buddhist Studies',
		credit:
			'Sanskrit text of the critical editions by Ye Shaoyong (Mūlamadhyamakakārikā, 2011) and Li Xuezhu and Ye Shaoyong ' +
			'(Yuktiṣaṣṭikākārikā, 2014) in the Sanskrit–Tibetan–Chinese Buddhist Texts Series (Zhongxi Book Company, Shanghai), and by ' +
			'Phurtsham (Ratnāvalī, Tibetan Classics Publishing House, Lhasa), and the transliteration of the Vigrahavyāvartanī manuscript by ' +
			'Yoshiyasu Yonezawa (Journal of the Naritasan Institute for Buddhist Studies 31, 2008). The readings are the work of the editors; the Tibetan ' +
			'and Chinese texts, translations, notes and apparatus are not reproduced.',
		terms: 'The editions are in copyright; the Sanskrit text is offered for research and study. Cite the printed editions.',
		termsUrl: 'https://github.com/meobtis/nagarjuna',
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
	{
		id: 'mahavastu',
		label: 'Marciniak',
		name: 'The Mahāvastu: A New Edition (Katarzyna Marciniak)',
		homepage: 'https://github.com/meobtis/mahavastu',
		repo: 'meobtis/mahavastu',
		publisher: 'International Research Institute for Advanced Buddhology, Soka University',
		credit:
			"Sanskrit text of Katarzyna Marciniak's new edition of the Mahāvastu, Vols. II (2020) and III (2019), Bibliotheca " +
			'Philologica et Philosophica Buddhica XIV (International Research Institute for Advanced Buddhology, Soka University). The ' +
			'readings are the work of the editor; the introduction, apparatus and footnotes are not reproduced.',
		terms: 'The edition is in copyright; the Sanskrit text is offered for research and study. Cite the printed volumes.',
		termsUrl: 'https://github.com/meobtis/mahavastu',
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
	{
		id: 'iriab',
		label: 'ARIRIAB',
		name: 'Annual Report of the International Research Institute for Advanced Buddhology (ARIRIAB) and St Petersburg Sanskrit Fragments',
		homepage: 'https://list.indology.info/pipermail/indology/2019-May/050105.html',
		repo: 'meobtis/iriab',
		publisher: 'International Research Institute for Advanced Buddhology, Soka University',
		credit:
			'Sanskrit text transcribed from an edition in the Annual Report of the International Research Institute for Advanced Buddhology ' +
			'at Soka University (ARIRIAB) or in St Petersburg Sanskrit Fragments I. The readings are the work of the editor named in the ' +
			'edition details; the edition\'s introduction, translation, notes and apparatus are not reproduced.',
		terms: 'The editions are © IRIAB, Soka University, and their authors. The transcriptions are offered for research and study; cite the printed edition.',
		termsUrl: 'https://github.com/meobtis/iriab',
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
	{
		id: 'bdrc',
		label: 'BDRC',
		name: 'Buddhist Digital Resource Center e-texts',
		homepage: 'https://www.bdrc.io',
		repo: 'meobtis/bdrc',
		publisher: 'Buddhist Digital Resource Center',
		credit:
			'Text from the e-texts published by the Buddhist Digital Resource Center (BDRC) as open data in OpenPecha-Data. ' +
			'The original collection (GRETIL, DSBC or another), editor and input details are given in the edition details.',
		terms: 'BDRC publishes its e-texts as open data; the original collection\'s terms apply to the text.',
		termsUrl: 'https://www.bdrc.io',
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
						...(romanizedFromDeva ? { transliterated: true, transliteratedFrom: `bdrc:${data.bdrc_id}` } : {}),
					};
				});
		},
	},
	{
		id: 'schoyen',
		label: 'Schøyen',
		name: 'Buddhist Manuscripts in the Schøyen Collection',
		homepage: 'https://www.hermesbooks.no/downloads',
		repo: 'meobtis/schoyen',
		publisher: 'Hermes Publishing, Oslo',
		credit:
			'Text transcribed from an edition in Buddhist Manuscripts in the Schøyen Collection (general editor Jens Braarvig; ' +
			'Hermes Publishing, Oslo). The readings and restorations are the work of the editor named in the edition details; ' +
			'the edition\'s introduction, notes, parallel texts and translation are not reproduced.',
		terms: 'The edition is in copyright, all rights reserved. The transcription is offered for research and study; no licence is granted. Cite the printed edition.',
		termsUrl: 'https://github.com/meobtis/schoyen/blob/main/LICENSE.md',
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
	{
		id: 'titus',
		label: 'TITUS',
		name: 'Thesaurus Indogermanischer Text- und Sprachmaterialien',
		homepage: 'https://titus.uni-frankfurt.de/texte/texte2.htm#buskt',
		repo: 'meobtis/titus',
		publisher: 'Goethe-Universität Frankfurt am Main',
		credit:
			'Text from TITUS (Thesaurus Indogermanischer Text- und Sprachmaterialien), Goethe-Universität Frankfurt am Main, ' +
			'with the data-entry contributors named in the edition details.',
		terms: 'For scholarly research and study; no parts may be republished without permission from the TITUS project.',
		termsUrl: 'https://titus.uni-frankfurt.de/texte/texte2.htm#buskt',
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
];
