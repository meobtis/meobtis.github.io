import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

/**
 * Parallels may link only to the Pāli on tipitaka2500.github.io, its English translation on tidipa.github.io, or the
 * Chinese on CBETA.
 */
const PARALLEL_HOSTS = ['tipitaka2500.github.io', 'tidipa.github.io', 'cbetaonline.dila.edu.tw'];

/** An edition reference as used in src/data/catalog.json: "<source>:<sourceId>", e.g. "gretil:sa_…", "dsbc:22". */
const editionRef = z.string().regex(/^[a-z]+:[^\s]+$/, 'Expected "<source>:<sourceId>", e.g. "dsbc:22"');

export const collections = {
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),

	/** The text of the pages built in code (src/lib/pages.ts). */
	pages: defineCollection({
		loader: glob({ base: './src/content/pages', pattern: '*.md' }),
		schema: z.looseObject({
			title: z.string().optional(),
			description: z.string().optional(),
			descriptionWithIntroduction: z.string().optional(),
			/** translations.md only: the reading order. */
			order: z.array(z.string()).optional(),
			/** category.md only: the order of the section headings within a category. */
			sections: z.array(z.string()).optional(),
			/** reader-terms.md only: the wording of the link to a source's original, by source id (`false`: no link). */
			links: z
				.record(z.string(), z.union([z.literal(false), z.strictObject({ sentence: z.string(), short: z.string() })]))
				.optional(),
		}),
	}),

	/** The "Related sites" cards on the About page; the body describes the site. */
	sites: defineCollection({
		loader: glob({ base: './src/content/sites', pattern: '*.md' }),
		schema: z.strictObject({
			title: z.string(),
			url: z.url(),
			image: z.string(),
			alt: z.string(),
			order: z.number(),
		}),
	}),

	/** About › Other collections: a file per group (its body describes it) and, in the group's folder, one per collection. */
	otherCollections: defineCollection({
		loader: glob({ base: './src/content/other-collections', pattern: '**/*.md' }),
		schema: z.union([
			z.strictObject({
				name: z.string(),
				order: z.number(),
				access: z.string(),
				/** Why MEOBTIS does not index it. */
				why: z.string(),
				links: z.array(z.strictObject({ label: z.string(), url: z.url() })),
				contents: z
					.strictObject({
						label: z.string(),
						note: z.string(),
						groups: z.array(z.strictObject({ heading: z.string(), entries: z.array(z.string()) })),
					})
					.optional(),
			}),
			z.strictObject({ label: z.string(), order: z.number() }),
		]),
	}),

	/** Reading orders of a category: one file each; the body introduces the order. See src/lib/orders.ts. */
	orders: defineCollection({
		loader: glob({ base: './src/content/orders', pattern: '*.md' }),
		schema: z.strictObject({
			/** "group/category", e.g. "sutra/agama". */
			category: z.string(),
			/** The last part of the order's address. */
			id: z.string(),
			label: z.string(),
			/** Where a category has several orders, which comes first (the first is the category's default page). */
			order: z.number(),
			groups: z.array(
				z.strictObject({
					heading: z.string(),
					note: z.string().optional(),
					works: z.array(z.strictObject({ ref: editionRef, label: z.string().optional() })),
				}),
			),
		}),
	}),

	/**
	 * Introductions: researched descriptions of a work and the history of its editions.
	 * One Markdown file per work, kept here so the source texts stay untouched. The body is
	 * the description of the work, citing its sources as Markdown footnotes ([^key]) whose
	 * definitions at the end of the body are references in APA 7 format. Front matter holds
	 * the English title, a one-line summary and per-edition history (which may cite the same
	 * footnotes). Written with the `augment-text` skill; citations are checked in
	 * src/lib/introductions.ts.
	 */
	introductions: defineCollection({
		loader: glob({ base: './src/content/introductions', pattern: '**/*.md' }),
		// Strict, here and below: a misspelt key is an error, not silently dropped.
		schema: z.strictObject({
			/** Title of the work, for people reading the file; the catalogue's title is shown on the site. */
			title: z.string(),
			/** The best-known English translation of the title, e.g. "The Heart Sūtra". */
			englishTitle: z.string().optional(),
			/** Editions this introduction covers. All must belong to the same work in the catalogue. */
			refs: z.array(editionRef).min(1),
			/** One sentence shown under the title in text lists and used as the page description. */
			summary: z.string().min(20).max(300),
			/** History of particular editions: what each digital text is based on and how it came about.
			 *  May cite the body's footnotes, e.g. "… (Darbhanga, 1961).[^vaidya1961]"
			 *  An optional `summary` overrides the work's summary when that edition is listed on its own. */
			editions: z
				.array(
					z.strictObject({
						ref: editionRef,
						history: z.string().min(20),
						summary: z.string().min(20).max(300).optional(),
					}),
				)
				.default([]),
			/** Pāli and Chinese parallels (e.g. "DN 14", "DA 1 (T 1)"), each linking to the text itself. */
			parallels: z
				.array(
					z.strictObject({
						tradition: z.enum(['pali', 'chinese']),
						/** Conventional reference, e.g. "DN 14" or "SĀ 287 (T 99)". */
						ref: z.string().min(2),
						/** Title in the original language, e.g. "Mahāpadānasutta" or 大本經. */
						title: z.string().optional(),
						url: z.url().refine((u) => PARALLEL_HOSTS.includes(new URL(u).hostname), {
							message: `Link parallels to ${PARALLEL_HOSTS.join(' or ')}`,
						}),
					}),
				)
				.default([]),
			/** Date the introduction was written or last revised. */
			updated: z.coerce.date(),
		}),
	}),
};
