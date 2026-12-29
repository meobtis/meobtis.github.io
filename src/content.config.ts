import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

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
			/** translations.md only: categories and reading order. */
			groups: z
				.array(z.strictObject({ heading: z.string(), items: z.array(z.string()) }))
				.optional(),
			/** translations.md only: optional edition-specific sidebar/heading labels. */
			labels: z.record(z.string(), z.string()).optional(),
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
};
