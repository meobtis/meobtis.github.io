// The footnotes of an introduction, read the same way by the site (src/lib/introductions.ts) and by
// scripts/introductions.mjs. A reference is one line, "[^key]: …"; every other "[^key]" is a citation, also one followed
// by a colon in the middle of a sentence.

const DEFINITION = /^\[\^([^\]\s]+)\]:[ \t]*(.*)$/;
const MARKER = /\[\^([^\]\s]+)\]/g;

/** The keys cited in a piece of text that holds no definitions. */
export const markersIn = (/** @type {string} */ text) => new Set([...text.matchAll(MARKER)].map((m) => m[1]));

/**
 * Split a body into its text and its references (key → APA 7 reference). `problems` lists definitions that would be
 * read wrongly: a key defined twice, an empty definition, or one that runs on to a second line.
 */
export function splitReferences(/** @type {string} */ body) {
	/** @type {Map<string, string>} */
	const references = new Map();
	/** @type {string[]} */
	const problems = [];
	/** @type {string[]} */
	const text = [];
	/** The key of the definition on the line above, and whether blank lines have followed it. */
	let last = '';
	let blank = false;
	for (const line of body.split(/\r?\n/)) {
		const definition = line.match(DEFINITION);
		if (definition) {
			const [, key, reference] = definition;
			if (references.has(key)) problems.push(`reference [^${key}] is defined twice`);
			if (!reference.trim()) problems.push(`reference [^${key}] is empty: write it on the same line`);
			references.set(key, reference.trim());
			[last, blank] = [key, false];
			continue;
		}
		if (!line.trim()) blank = true;
		// An indented line continues a footnote even after a blank line; any line directly below one does too.
		else if (last && (/^[ \t]/.test(line) || !blank)) {
			problems.push(`reference [^${last}] runs on to another line: write each reference on one line`);
			last = '';
		} else last = '';
		text.push(line);
	}
	return { text: text.join('\n').trim(), references, problems };
}
