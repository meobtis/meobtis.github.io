// Reading orders for a category (src/content/orders): a curated logical sequence of works in groups.
// The first order (lowest `order` number) is shown directly on /texts/<group>/<category>/; any additional
// orders for the same category get their own page at /texts/<group>/<category>/<id>/. Works are named by
// any edition reference, so the files stay valid when titles change. Unplaced works follow under "Other works".
import { getCollection, type CollectionEntry } from 'astro:content';
import { marked } from 'marked';
import { catalog, type Work } from './catalog';

export interface OrderGroup {
	heading: string;
	note?: string;
	works: Work[];
	/** Short badge per work, e.g. its position in the collection ("DĀ (Skt) 4"). */
	badges: Map<Work, string>;
}

export interface Order {
	id: string;
	label: string;
	note: string;
	groups: OrderGroup[];
}

const workByRef = new Map<string, Work>();
for (const w of catalog.works) for (const e of w.editions) workByRef.set(e.ref, w);

/**
 * Every order must name a category that has a page, and its `id` (the last part of its address) must be its own within
 * that category: an order that matched no page would otherwise vanish without a word.
 */
function checkOrders(entries: CollectionEntry<'orders'>[]) {
	const categories = new Set(
		catalog.groups.flatMap((g) => g.categories.filter((c) => c.count > 0).map((c) => `${g.id}/${c.id}`)),
	);
	const seen = new Set<string>();
	for (const { id, data } of entries) {
		const file = `src/content/orders/${id}.md`;
		if (!categories.has(data.category)) throw new Error(`${file}: no category "${data.category}" with texts`);
		const address = `${data.category}/${data.id}`;
		if (seen.has(address)) throw new Error(`${file}: another order of ${data.category} has the id "${data.id}"`);
		seen.add(address);
	}
}

/** Orders defined for a category ("group/category"), with works resolved; fails the build on a bad reference. */
export async function ordersOf(categoryKey: string, works: Work[]): Promise<Order[]> {
	const all = await getCollection('orders');
	checkOrders(all);
	const defined = all
		.filter((entry) => entry.data.category === categoryKey)
		.sort((a, b) => a.data.order - b.data.order);
	return defined.map((entry) => {
		const o = entry.data;
		const file = `src/content/orders/${entry.id}.md`;
		const placed = new Set<Work>();
		const groups: OrderGroup[] = o.groups.map((g) => {
			const badges = new Map<Work, string>();
			const list = g.works.map(({ ref, label }) => {
				const w = workByRef.get(ref);
				if (!w) throw new Error(`${file}: unknown edition "${ref}"`);
				if (w.category !== categoryKey) throw new Error(`${file}: "${w.title}" (${ref}) is in ${w.category}, not ${categoryKey}`);
				if (placed.has(w)) throw new Error(`${file}: "${w.title}" is listed twice`);
				placed.add(w);
				if (label) badges.set(w, label);
				return w;
			});
			return { heading: g.heading, note: g.note, works: list, badges };
		});
		const rest = works.filter((w) => !placed.has(w));
		if (rest.length) groups.push({ heading: 'Other works', works: rest, badges: new Map() });
		return {
			id: o.id,
			label: o.label,
			note: marked.parseInline(entry.body?.trim() ?? '') as string,
			groups,
		};
	});
}
