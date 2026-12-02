// Which edition the reader's script switch opens: the same text in the other script. Titles cannot tell (a book's
// volumes, two recensions or two hymns share one), so the texts themselves are compared.

import { readFileSync } from 'node:fs';
import { devaToIast, hasDevanagari } from './text.mjs';

/** Length of the letter sequences compared, and the share of them kept (one in SAMPLE, the same ones for every text). */
const LENGTH = 12;
const SAMPLE = 4;
/** Two editions are the same text if the sequences they share are at least this share of the longer one's. */
const SAME_TEXT = 0.3;
/** One edition holds another (an excerpt, a partial file) if it has at least this share of the other's sequences. */
const HOLDS = 0.8;

const signatures = new Map();

/** A sample of the letter sequences of a text, in either script, ignoring diacritics, nasals, spacing and markup. */
function signature(edition) {
	if (signatures.has(edition.ref)) return signatures.get(edition.ref);
	const body = readFileSync(edition.file, 'utf8').replace(/^﻿?---\r?\n[\s\S]*?\r?\n---/, '');
	const letters = (hasDevanagari(body) ? devaToIast(body) : body)
		.normalize('NFC')
		.toLowerCase()
		.replace(/[ṃṁṅñṇ]|m̐/g, 'n')
		.normalize('NFD')
		.replace(/[^a-z]/g, '')
		.replace(/m/g, 'n');
	// A rolling hash of each sequence, mixed so that the sample is spread evenly.
	const set = new Set();
	let top = 1;
	for (let i = 1; i < LENGTH; i++) top = Math.imul(top, 31);
	let hash = 0;
	for (let i = 0; i < letters.length; i++) {
		if (i >= LENGTH) hash = (hash - Math.imul(letters.charCodeAt(i - LENGTH), top)) | 0;
		hash = (Math.imul(hash, 31) + letters.charCodeAt(i)) | 0;
		if (i < LENGTH - 1) continue;
		let mixed = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
		mixed ^= mixed >>> 16;
		if ((mixed >>> 0) % SAMPLE === 0) set.add(hash);
	}
	signatures.set(edition.ref, set);
	return set;
}

/** The sequences two editions have in common, as a share of the longer text and of each text. */
function compare(a, b) {
	const [x, y] = [signature(a), signature(b)];
	const [small, large] = x.size < y.size ? [x, y] : [y, x];
	let common = 0;
	for (const hash of small) if (large.has(hash)) common++;
	return { same: common / (large.size || 1), ofA: common / (x.size || 1), ofB: common / (y.size || 1) };
}

const ROMAN = { i: 1, v: 5, x: 10, l: 50 };
const toNumber = (s) =>
	/^\d+$/.test(s)
		? Number(s)
		: [...s].reduce((n, c, i) => n + (ROMAN[c] < ROMAN[s[i + 1]] ? -ROMAN[c] : ROMAN[c]), 0);

/** The volume or part an edition's note names, e.g. "Vol II", "Vol.2", "Part VI". */
const volumeOf = (note = '') => {
	const m = note.toLowerCase().match(/\b(?:vol(?:ume)?|part)\b\.?\s*(\d+|[ivxl]+)\b/);
	return m ? toNumber(m[1]) : undefined;
};

/**
 * For each edition of a work, the edition the reader's script switch opens: a transliteration and its original; then
 * the same source's two scripts paired one to one by the text they share (DSBC gives each script its own book ID); and
 * for an edition left over, the edition in the other script that shares most with it (its own source first among
 * equals), or else one that holds the whole of it. An edition whose text is not in the other script (another volume,
 * recension or hymn, or a fragment read differently) has none. `noteOf` gives an edition's note, which names its volume.
 */
export function counterparts(eds, noteOf) {
	const out = new Map();
	const free = (e) => !out.has(e.ref);
	for (const e of eds) {
		const original = eds.find((o) => o.ref === e.transliteratedFrom);
		if (original) out.set(original.ref, e.ref).set(e.ref, original.ref);
	}
	if (new Set(eds.map((e) => e.script)).size < 2) return out;
	/** Whether a volume of the text may serve `e`: only if `e` is the same volume. */
	const volumeFits = (e, o) => {
		const volume = volumeOf(noteOf(o));
		return volume === undefined || volume === volumeOf(noteOf(e));
	};
	const category = (e) => (e.dsbcCategory ?? []).join('/').normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
	const apart = ({ d, i }) => Math.abs(Number(d.sourceId) - Number(i.sourceId)) || 0;
	eds
		.filter((d) => d.script === 'deva' && free(d))
		.flatMap((d) =>
			eds
				.filter((i) => i.script === 'iast' && i.source === d.source && free(i))
				.filter((i) => volumeFits(d, i) && volumeFits(i, d))
				.map((i) => ({ d, i, ...compare(d, i), category: Number(category(d) === category(i)) })),
		)
		// A source's two files of one book may be of unequal length.
		.filter((pair) => pair.same >= SAME_TEXT || Math.max(pair.ofA, pair.ofB) >= HOLDS)
		// Between equals, DSBC's two scripts of one book share a category and have neighbouring IDs.
		.sort((a, b) => b.same.toFixed(2) - a.same.toFixed(2) || b.category - a.category || apart(a) - apart(b))
		.forEach(({ d, i }) => free(d) && free(i) && out.set(d.ref, i.ref).set(i.ref, d.ref));
	for (const e of eds.filter(free)) {
		const [best] = eds
			.filter((o) => o.script !== e.script && volumeFits(e, o))
			.map((o) => ({ o, ...compare(e, o), own: Number(o.source === e.source) }))
			.filter((c) => c.same >= SAME_TEXT || c.ofA >= HOLDS)
			.sort(
				(a, b) =>
					Number(b.same >= SAME_TEXT) - Number(a.same >= SAME_TEXT) ||
					b.same.toFixed(2) - a.same.toFixed(2) ||
					b.own - a.own ||
					b.same - a.same,
			);
		if (best) out.set(e.ref, best.o.ref);
	}
	return out;
}
