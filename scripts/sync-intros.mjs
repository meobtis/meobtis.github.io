#!/usr/bin/env node
// Sync canonical work-level introductions (works/*.md) into standalone Markdown files across all
// 10 Sanskrit source repositories and meobtis-en (both en/ and interlinear/), preserving each file's
// own `### About this edition`, `### About this translation`, witness-specific summary overrides,
// and byte-for-byte text body.
//
// Usage:
//   MEOBTIS_SOURCES_DIR=.. node scripts/sync-intros.mjs                  # sync all works
//   MEOBTIS_SOURCES_DIR=.. node scripts/sync-intros.mjs --work <slug>    # sync one work
//   MEOBTIS_SOURCES_DIR=.. node scripts/sync-intros.mjs --check          # validate & check for drift (no writes)
//   MEOBTIS_SOURCES_DIR=.. node scripts/sync-intros.mjs --check-only     # validate works/*.md & target files without checking un-migrated files

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { markersIn, splitReferences } from '../src/lib/footnotes.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const worksDir = join(root, 'works');
const sourcesBase = process.env.MEOBTIS_SOURCES_DIR ? resolve(process.env.MEOBTIS_SOURCES_DIR) : resolve(root, '..');
const argv = process.argv.slice(2);
const CHECK = argv.includes('--check');
const workFilterIdx = argv.indexOf('--work');
const WORK_FILTER = workFilterIdx >= 0 ? argv[workFilterIdx + 1] : null;

const catalog = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8'));
const translations = JSON.parse(readFileSync(join(root, 'src/data/translations.json'), 'utf8'));

// Map edition ref -> { repo, relPath, work }
const editionByRef = new Map();
const workByRef = new Map();
for (const w of catalog.works) {
	for (const e of w.editions) {
		const repo = catalog.sources.find((s) => s.id === e.source)?.repo?.split('/')[1] ?? e.source;
		const relPath = decodeURIComponent(e.url.split('/blob/main/')[1]);
		editionByRef.set(e.ref, { repo, relPath, edition: e, work: w });
		workByRef.set(e.ref, w);
	}
}

// Map edition ref -> translation records
const translationsByWork = new Map();
for (const t of translations.items) {
	const ref = t.ref ?? (t.book_id != null ? `dsbc:${t.book_id}` : t.gretil_id ? `gretil:${t.gretil_id}` : null);
	const w = ref ? workByRef.get(ref) : null;
	if (!w) continue;
	if (!translationsByWork.has(w)) translationsByWork.set(w, []);
	translationsByWork.get(w).push({
		...t,
		editionRef: ref,
		enRelPath: decodeURIComponent(t.enUrl.split('/blob/main/')[1]),
		ilRelPath: t.interlinearUrl ? decodeURIComponent(t.interlinearUrl.split('/blob/main/')[1]) : null,
	});
}

// Quality rules (from kavi/docs/words-to-avoid.md & site rules)
const AVOID_PROSE = [
	{ name: 'monk/nun/mendicant', rx: /\b(?:monks?|nuns?|mendicants?)\b/i },
	{ name: 'enlightenment', rx: /\benlighten(?:ment|ed|ing)?\b/i },
	{ name: 'noble truth', rx: /\bnoble\s+truths?\b/i },
	{ name: 'clinging', rx: /\bclinging\b/i },
	{ name: 'fetters', rx: /\bfetters?\b/i },
	{ name: 'effluents/cankers/taints/outflows', rx: /\b(?:effluents?|cankers?|taints?|outflows?)\b/i },
	{ name: 'aggregates', rx: /\baggregates?\b/i },
	{ name: 'volitional/mental formations', rx: /\b(?:volitional|mental)\s+formations?\b/i },
	{ name: 'dependent origination/arising', rx: /\bdependent(?:ly)?\s+(?:origination|originated|arising|arisen|co-arising)\b/i },
	{ name: 'worldling', rx: /\bworldlings?\b/i },
	{ name: 'Blessed One / Venerable', rx: /\b(?:Blessed\s+One|Venerable)\b/ },
	{ name: 'loving-kindness / holy life / mindfulness', rx: /\b(?:loving-kindness|holy\s+life|mindfulness)\b/i },
	{ name: 'training', rx: /\btrainings?\b/i },
	{ name: 'meditation/meditative/meditate', rx: /\bmeditat\w*\b/i },
];
const OPINION_PROSE = [
	{ name: 'evaluative adjective', rx: /\b(?:famous(?:ly)?|celebrated|influential|foundational|best-known|widely\s+(?:known|recited|influential|read)|remarkable|remarkably|striking(?:ly)?|exemplary|masterpiece|surpassing|monumental|seminal|impressive|expansive)\b/i },
];
const REPO_NAMES_RX = /\b(?:GRETIL|DSBC|Digital Sanskrit Buddhist Canon|BDRC|Buddhist Digital Resource Center|TITUS|SARIT|ARIRIAB)\b/;
const EIGHTYFOUR_RX = /\b84000\b|84000\.co/i;
const KAVI_RX = /\bkavi\b/i;
const SELF_LINK_RX = /\/translations\/|translations\s+section/i;
const PARALLEL_HOSTS = new Set(['tipitaka2500.github.io', 'tidipa.github.io', 'cbetaonline.dila.edu.tw', '84000.co']);

function splitFrontmatter(raw) {
	const m = raw.match(/^(\uFEFF?)---\r?\n([\s\S]*?)\r?\n---(\r?\n?)/);
	if (!m) return { bom: '', data: null, rawFm: '', body: raw };
	return {
		bom: m[1],
		data: parseYaml(m[2]) ?? {},
		rawFm: m[2],
		body: raw.slice(m[0].length),
	};
}

/** Parse ### Subsections inside a Markdown block (without footnotes). */
function parseSubsections(md) {
	const sections = new Map();
	let current = '_preamble';
	let buf = [];
	for (const line of md.split(/\r?\n/)) {
		const m = line.match(/^###[ \t]+(.+?)[ \t]*$/);
		if (m) {
			if (buf.length) sections.set(current, buf.join('\n').trim());
			current = m[1].trim();
			buf = [];
		} else {
			buf.push(line);
		}
	}
	if (buf.length) sections.set(current, buf.join('\n').trim());
	if (!sections.get('_preamble')) sections.delete('_preamble');
	return sections;
}

/** Extract `## Introduction` block (and body after it) from a target standalone Markdown file. */
function splitTargetBody(body, hasMeobtisIntro = true) {
	const h1Match = body.match(/^(\s*#\s+[^\n]*\r?\n+)/);
	const h1 = h1Match ? h1Match[1] : '';
	const afterH1 = h1Match ? body.slice(h1.length) : body;

	const introMatch = hasMeobtisIntro
		? afterH1.match(/^##[ \t]+Introduction[ \t]*$/m)
		: afterH1.match(/^##[ \t]+Introduction[ \t]*(?=\r?\n+###[ \t]+(?:Background|Summary|About this edition|About this translation))/m);
	if (!introMatch || introMatch.index == null) {
		return { h1, hasIntro: false, introRaw: '', rest: afterH1.replace(/^\r?\n+/, '') };
	}
	const afterIntroHeading = afterH1.slice(introMatch.index + introMatch[0].length);
	const nextH2 = afterIntroHeading.match(/^##[ \t]+/m);
	if (nextH2 && nextH2.index != null) {
		return {
			h1,
			hasIntro: true,
			introRaw: afterIntroHeading.slice(0, nextH2.index).trim(),
			rest: afterIntroHeading.slice(nextH2.index),
		};
	}
	return { h1, hasIntro: true, introRaw: afterIntroHeading.trim(), rest: '' };
}

/** Build a clean default `About this edition` paragraph from an edition file's own YAML front matter. */
function fallbackEditionNote(data, sourceId) {
	const parts = [];
	if (data.source_edition) parts.push(`Based on ${String(data.source_edition).trim().replace(/\.$/, '')}.`);
	else if (data.bibliography && typeof data.bibliography === 'object') {
		const b = data.bibliography;
		const pieces = [b.Editor && `edited by ${b.Editor}`, b.Title && `*${b.Title}*`, b.Publisher, b.Year].filter(Boolean);
		if (pieces.length) parts.push(`Based on ${pieces.join(', ')}.`);
	}
	if (data.manuscript) parts.push(`Manuscript witness: ${String(data.manuscript).trim().replace(/\.$/, '')}.`);
	if (data.omitted) parts.push(String(data.omitted).trim().replace(/\.$/, '') + '.');
	if (data.rebuilt_from) parts.push(`Rebuilt from ${String(data.rebuilt_from).trim()}.`);
	if (!parts.length) parts.push(`Digital Sanskrit text from ${sourceId}.`);
	return parts.join(' ');
}

function validateProse(label, text, { allowRepoNames = false, checkOpinions = false } = {}, errors) {
	if (!text) return;
	if (EIGHTYFOUR_RX.test(text)) errors.push(`${label}: mentions 84000 in prose (84000 belongs only in parallels:)`);
	if (KAVI_RX.test(text)) errors.push(`${label}: mentions internal tool "kavi" in prose`);
	if (SELF_LINK_RX.test(text)) errors.push(`${label}: contains recursive /translations/ link or "translations section"`);
	if (!allowRepoNames && REPO_NAMES_RX.test(text)) {
		const hit = text.match(REPO_NAMES_RX)?.[0];
		errors.push(`${label}: names digital repository "${hit}" in shared work prose (keep edition provenance in About this edition)`);
	}
	for (const { name, rx } of AVOID_PROSE) {
		if (rx.test(text)) errors.push(`${label}: uses avoided term (${name}): "${text.match(rx)?.[0]}"`);
	}
	if (checkOpinions) {
		for (const { name, rx } of OPINION_PROSE) {
			if (rx.test(text)) errors.push(`${label}: uses opinionated/evaluative wording (${name}): "${text.match(rx)?.[0]}"`);
		}
	}
}

function validateParallels(label, parallels, errors) {
	for (const p of parallels ?? []) {
		if (!['pali', 'chinese', 'tibetan'].includes(p.tradition)) {
			errors.push(`${label}: invalid parallel tradition "${p.tradition}"`);
		}
		try {
			const host = new URL(p.url).hostname;
			if (!PARALLEL_HOSTS.has(host)) errors.push(`${label}: parallel URL host "${host}" not allowed`);
		} catch {
			errors.push(`${label}: invalid parallel URL "${p.url}"`);
		}
	}
}

function composeIntroBlock(sections, allDefs) {
	const ORDER = ['Background', 'Summary', 'About this edition', 'About this translation', 'Additional notes'];
	const orderedKeys = [
		...ORDER.filter((k) => sections.has(k) && sections.get(k).trim()),
		...[...sections.keys()].filter((k) => !ORDER.includes(k) && sections.get(k).trim()),
	];
	const blocks = orderedKeys.map((k) => `### ${k}\n\n${sections.get(k).trim()}`);
	const prose = blocks.join('\n\n');
	const cited = [...markersIn(prose)];
	const usedDefs = cited.filter((k) => allDefs.has(k)).map((k) => `[^${k}]: ${allDefs.get(k)}`);
	const missing = cited.filter((k) => !allDefs.has(k));
	const body = usedDefs.length ? `## Introduction\n\n${prose}\n\n${usedDefs.join('\n')}` : `## Introduction\n\n${prose}`;
	return { body, missing };
}

function ensureTextDivider(rest, isTranslation) {
	const trimmed = rest.trimStart();
	if (!trimmed) return '';
	if (/^##[ \t]+/.test(trimmed)) return trimmed;
	return isTranslation ? `## Translation\n\n${trimmed}` : `## Text\n\n${trimmed}`;
}

function syncOneFile(filePath, workData, workSections, workDefs, opts, errors) {
	const { isTranslation, sourceLabel, mirrorFromEn, category, section } = opts;
	if (!existsSync(filePath)) {
		errors.push(`missing file: ${filePath}`);
		return { changed: false };
	}
	const raw = readFileSync(filePath, 'utf8');
	const { bom, data, body } = splitFrontmatter(raw);
	if (!data) {
		errors.push(`${filePath}: missing YAML front matter`);
		return { changed: false };
	}

	const { h1, introRaw, rest } = splitTargetBody(body, Boolean(data.intro_updated));
	const { text: existingProse, references: existingDefs } = splitReferences(introRaw);
	const existingSections = parseSubsections(existingProse);

	const mergedDefs = new Map([...existingDefs, ...workDefs]);
	const newSections = new Map();

	if (mirrorFromEn) {
		// Mirror complete intro from en/ file into interlinear/ file so interlinear is 100% standalone.
		for (const [k, v] of mirrorFromEn.sections) newSections.set(k, v);
		for (const [k, v] of mirrorFromEn.defs) mergedDefs.set(k, v);
	} else {
		if (workSections.has('Background')) newSections.set('Background', workSections.get('Background'));
		if (data.summary_override && existingSections.has('Summary')) {
			newSections.set('Summary', existingSections.get('Summary'));
		} else if (workSections.has('Summary')) {
			newSections.set('Summary', workSections.get('Summary'));
		}
		// Preserve file's own About this edition (or create from front matter if absent).
		const edNote = existingSections.get('About this edition') || fallbackEditionNote(data, sourceLabel);
		newSections.set('About this edition', edNote);

		if (isTranslation) {
			if (existingSections.has('About this translation')) {
				newSections.set('About this translation', existingSections.get('About this translation'));
			} else {
				errors.push(`${filePath}: missing "### About this translation" section`);
			}
		} else if (existingSections.has('About this translation')) {
			errors.push(`${filePath}: Sanskrit edition must not contain "### About this translation"`);
		}

		// Additional notes: work-level + any file-specific additional notes preserved.
		if (workSections.has('Additional notes')) {
			newSections.set('Additional notes', workSections.get('Additional notes'));
		} else if (existingSections.has('Additional notes')) {
			newSections.set('Additional notes', existingSections.get('Additional notes'));
		}
	}

	// Validate prose of target file's own sections
	validateProse(`${filePath} [About this edition]`, newSections.get('About this edition'), { allowRepoNames: true }, errors);
	if (isTranslation) {
		validateProse(`${filePath} [About this translation]`, newSections.get('About this translation'), { allowRepoNames: true }, errors);
	}

	const { body: introBlock, missing } = composeIntroBlock(newSections, mergedDefs);
	for (const k of missing) errors.push(`${filePath}: footnote [^${k}] cited in Introduction has no reference`);

	// Update shared front matter keys cleanly while keeping existing keys intact.
	const newData = { ...data };
	if (mirrorFromEn) {
		if (mirrorFromEn.englishTitle) newData.english_title = mirrorFromEn.englishTitle;
		if (mirrorFromEn.summaryOverride) newData.summary_override = true;
		else delete newData.summary_override;
		if (mirrorFromEn.summary) newData.summary = mirrorFromEn.summary;
	} else {
		// Translations may keep their own specific English title (e.g. Extended Version, Gilgit, Sūtra of the Rice Stalk).
		if (workData.english_title && !(isTranslation && newData.english_title)) {
			newData.english_title = workData.english_title;
		}
		if (!newData.summary_override && workData.summary) {
			newData.summary = workData.summary;
		}
	}
	if (workData.parallels?.length) newData.parallels = workData.parallels;
	else delete newData.parallels;
	if (category) {
		if (newData.source_category == null && data.category != null && data.category !== category) {
			newData.source_category = data.category;
		}
		newData.category = category;
	}
	if (section) newData.section = section;
	delete newData.meobtis_category;
	delete newData.meobtis_section;
	if (workData.updated) newData.intro_updated = workData.updated instanceof Date ? workData.updated.toISOString().slice(0, 10) : String(workData.updated);

	const newFm = stringifyYaml(newData, { lineWidth: 0 }).trimEnd();
	const dividerRest = ensureTextDivider(rest, isTranslation);
	const titleLine = h1 ? `${h1.trim()}\n\n` : `# ${newData.title ?? workData.title}\n\n`;
	const nextRaw = `${bom}---\n${newFm}\n---\n\n${titleLine}${introBlock}\n\n${dividerRest.trimEnd()}\n`;

	const changed = nextRaw !== raw;
	if (changed && !CHECK) {
		writeFileSync(filePath, nextRaw, 'utf8');
	}
	return {
		changed,
		sections: newSections,
		defs: mergedDefs,
		englishTitle: newData.english_title,
		summary: newData.summary,
		summaryOverride: Boolean(newData.summary_override),
	};
}

function main() {
	if (!existsSync(worksDir)) {
		console.log('No works/ directory yet.');
		return;
	}
	const files = readdirSync(worksDir)
		.filter((f) => f.endsWith('.md'))
		.filter((f) => !WORK_FILTER || f === `${WORK_FILTER}.md` || f === WORK_FILTER)
		.sort();

	const errors = [];
	let syncedFiles = 0;
	let driftedFiles = 0;

	for (const file of files) {
		const workPath = join(worksDir, file);
		const raw = readFileSync(workPath, 'utf8');
		const { data, body } = splitFrontmatter(raw);
		if (!data) {
			errors.push(`works/${file}: missing YAML front matter`);
			continue;
		}
		for (const req of ['title', 'summary', 'refs', 'updated']) {
			if (!data[req]) errors.push(`works/${file}: missing required key "${req}"`);
		}
		validateProse(`works/${file} [summary]`, data.summary, { allowRepoNames: false, checkOpinions: true }, errors);
		validateParallels(`works/${file}`, data.parallels, errors);

		const { text, references: workDefs, problems } = splitReferences(body);
		for (const p of problems) errors.push(`works/${file}: ${p}`);
		const workSections = parseSubsections(text);

		if (!workSections.has('Background')) errors.push(`works/${file}: missing "### Background"`);
		if (!workSections.has('Summary')) errors.push(`works/${file}: missing "### Summary"`);
		validateProse(`works/${file} [Background]`, workSections.get('Background'), { allowRepoNames: false, checkOpinions: false }, errors);
		validateProse(`works/${file} [Summary]`, workSections.get('Summary'), { allowRepoNames: false, checkOpinions: true }, errors);
		validateProse(`works/${file} [Additional notes]`, workSections.get('Additional notes'), { allowRepoNames: false, checkOpinions: false }, errors);

		const workCited = markersIn(text);
		for (const k of workCited) {
			if (!workDefs.has(k)) errors.push(`works/${file}: footnote [^${k}] has no reference`);
		}
		for (const [k, def] of workDefs) {
			if (!/\((\d{4}[a-z]?(?:[–-]\d{4})?|n\.d\.)(, [^)]+)?\)\./.test(def)) {
				errors.push(`works/${file}: reference [^${k}] missing APA 7 date: ${def.slice(0, 60)}`);
			}
		}

		// Resolve all catalog editions of this work
		const matchedWorks = new Set();
		for (const ref of data.refs ?? []) {
			const w = workByRef.get(ref);
			if (!w) errors.push(`works/${file}: unknown ref "${ref}"`);
			else matchedWorks.add(w);
		}
		if (matchedWorks.size !== 1) {
			errors.push(`works/${file}: refs must resolve to exactly 1 work (got ${matchedWorks.size})`);
			continue;
		}
		const catalogWork = [...matchedWorks][0];

		// 1. Sync all Sanskrit edition files of this work across source repos
		for (const ed of catalogWork.editions) {
			const info = editionByRef.get(ed.ref);
			if (!info) continue;
			const targetPath = join(sourcesBase, info.repo, info.relPath);
			const res = syncOneFile(
				targetPath,
				data,
				workSections,
				workDefs,
				{
					isTranslation: false,
					sourceLabel: ed.label,
					category: catalogWork.category,
					section: catalogWork.section,
				},
				errors,
			);
			if (res.changed) {
				syncedFiles++;
				if (CHECK) {
					driftedFiles++;
					errors.push(`drift: ${info.repo}/${info.relPath} is out of sync with works/${file}`);
				}
			}
		}

		// 2. Sync all translations (en/ and interlinear/) of this work in meobtis-en
		for (const tr of translationsByWork.get(catalogWork) ?? []) {
			const enPath = join(sourcesBase, 'meobtis-en', tr.enRelPath);
			const enRes = syncOneFile(
				enPath,
				data,
				workSections,
				workDefs,
				{
					isTranslation: true,
					sourceLabel: tr.editionRef ?? tr.title,
					category: catalogWork.category,
					section: catalogWork.section,
				},
				errors,
			);
			if (enRes.changed) {
				syncedFiles++;
				if (CHECK) {
					driftedFiles++;
					errors.push(`drift: meobtis-en/${tr.enRelPath} is out of sync with works/${file}`);
				}
			}
			if (tr.ilRelPath) {
				const ilPath = join(sourcesBase, 'meobtis-en', tr.ilRelPath);
				const ilRes = syncOneFile(
					ilPath,
					data,
					workSections,
					workDefs,
					{
						isTranslation: true,
						sourceLabel: tr.editionRef ?? tr.title,
						category: catalogWork.category,
						section: catalogWork.section,
						mirrorFromEn: enRes.sections
							? {
									sections: enRes.sections,
									defs: enRes.defs,
									englishTitle: enRes.englishTitle,
									summary: enRes.summary,
									summaryOverride: enRes.summaryOverride,
								}
							: null,
					},
					errors,
				);
				if (ilRes.changed) {
					syncedFiles++;
					if (CHECK) {
						driftedFiles++;
						errors.push(`drift: meobtis-en/${tr.ilRelPath} is out of sync with meobtis-en/${tr.enRelPath}`);
					}
				}
			}
		}
	}

	if (errors.length) {
		console.error(`\n${errors.length} problem(s):`);
		for (const e of errors) console.error(`  ✗ ${e}`);
		process.exit(1);
	}
	if (CHECK) {
		console.log(`✓ Checked ${files.length} work(s): 0 errors, 0 drift.`);
	} else {
		console.log(`✓ Synced ${files.length} work(s): updated ${syncedFiles} standalone Markdown file(s).`);
	}
}

main();
