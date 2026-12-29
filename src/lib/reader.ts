// Shared by the readers that fetch Markdown in the browser (TextReader, TranslationReader).

const SECTION_CHARS = 6000;

/**
 * Laying out a very long text all at once freezes the page. Its blocks are therefore grouped into sections whose
 * off-screen chunks are marked `content-visibility: auto`, so each is laid out only as it comes near the screen
 * (the whole text stays in the page for links, Contents and find-in-page). The first section stays un-deferred so
 * above-the-fold content renders immediately; short texts are left as they are.
 */
export function inSections(blocks: DocumentFragment): Node {
	if ((blocks.textContent?.length ?? 0) <= SECTION_CHARS) return blocks;
	const sections = document.createDocumentFragment();
	let section = document.createElement('div');
	let chars = 0;
	let lines = 0;
	let isFirst = true;
	const close = () => {
		if (!section.hasChildNodes()) return;
		if (!isFirst) {
			section.className = 'text-section';
			// A rough height, used only until the section has first been laid out.
			section.style.setProperty('contain-intrinsic-block-size', `auto ${lines * 28}px`);
		}
		isFirst = false;
		sections.append(section);
		section = document.createElement('div');
		chars = lines = 0;
	};
	for (const node of [...blocks.childNodes]) {
		const length = node.textContent?.length ?? 0;
		chars += length;
		// Wrapped lines, forced breaks and rows, and the gap after the block.
		if (node instanceof Element) lines += Math.ceil(length / 70) + node.querySelectorAll('br, li, tr').length + 1;
		section.append(node);
		if (chars >= SECTION_CHARS) close();
	}
	close();
	return sections;
}

/**
 * The browser looks for a link's #anchor before the content has been fetched, so once it is in the page, scroll to the
 * anchor if it names something in `container`.
 */
export function scrollToAnchor(container: Element) {
	let id = window.location.hash.slice(1);
	try {
		id = decodeURIComponent(id);
	} catch {
		// Not percent-encoded: use it as it is.
	}
	const target = id ? document.getElementById(id) : null;
	if (!target || !container.contains(target)) return;
	target.scrollIntoView();
	// Sections of long content are measured only as they come near the screen, which can move the target: go again.
	requestAnimationFrame(() => requestAnimationFrame(() => target.scrollIntoView()));
}

interface TocEntry {
	id: string;
	label: string;
	children: TocEntry[];
}

const headingSlug = (text: string) =>
	text
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9\u0900-\u097f]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 60) || 'section';

/** Heading text without footnote reference numbers. */
function headingLabel(heading: HTMLElement): string {
	const copy = heading.cloneNode(true) as HTMLElement;
	for (const a of copy.querySelectorAll('a[data-note-ref], a[data-ref-ref], a[data-il-note-ref], a[data-intro-ref-ref]')) {
		(a.closest('sup') ?? a).remove();
	}
	return copy.textContent?.trim() ?? '';
}

function buildTocList(items: TocEntry[], depth: number, isMobile: boolean, scopeAttr?: string): HTMLUListElement {
	const ul = document.createElement('ul');
	if (isMobile) ul.className = 'isMobile';
	ul.style.setProperty('--depth', String(depth));
	if (scopeAttr) ul.setAttribute(scopeAttr, '');

	for (const item of items) {
		const li = document.createElement('li');
		li.style.setProperty('--depth', String(depth));
		if (scopeAttr) li.setAttribute(scopeAttr, '');

		const a = document.createElement('a');
		a.href = `#${item.id}`;
		a.style.setProperty('--depth', String(depth));
		if (scopeAttr) a.setAttribute(scopeAttr, '');

		const span = document.createElement('span');
		span.textContent = item.label;
		span.style.setProperty('--depth', String(depth));
		if (scopeAttr) span.setAttribute(scopeAttr, '');

		a.append(span);
		li.append(a);
		if (item.children.length > 0) {
			li.append(buildTocList(item.children, depth + 1, isMobile, scopeAttr));
		}
		ul.append(li);
	}
	return ul;
}

/**
 * Rebuild Starlight's desktop and mobile "On this page" sidebars from the currently visible headings in `<main>`,
 * including headings injected dynamically from fetched Markdown.
 */
export function syncPageToc() {
	const hosts = [...document.querySelectorAll<HTMLElement>('starlight-toc, mobile-starlight-toc')];
	const main = document.querySelector('main');
	if (!hosts.length || !main) return;

	const minH = parseInt(hosts[0].dataset.minH || '2', 10);
	const maxH = parseInt(hosts[0].dataset.maxH || '6', 10);
	const selector = Array.from({ length: maxH - minH + 1 }, (_, i) => `h${minH + i}`).join(',');
	const headings = [...main.querySelectorAll<HTMLElement>(selector)].filter(
		(h) => !h.closest('[hidden]') && !h.closest('nav') && !h.closest('details:not([open])'),
	);

	const usedIds = new Set(
		[...document.querySelectorAll('[id]')].filter((el) => !headings.includes(el as HTMLElement)).map((el) => el.id),
	);
	const overviewLabel = hosts[0].querySelector('a[href="#_top"]')?.textContent?.trim() || 'Overview';
	const tree: TocEntry[] = [{ id: '_top', label: overviewLabel, children: [] }];
	const stack: { level: number; entry: TocEntry }[] = [];

	for (const h of headings) {
		const label = headingLabel(h);
		if (!label) continue;
		if (!h.id || usedIds.has(h.id)) {
			const base = h.id || headingSlug(label);
			let candidate = base;
			for (let n = 2; usedIds.has(candidate); n++) candidate = `${base}-${n}`;
			h.id = candidate;
		}
		usedIds.add(h.id);

		const level = Number(h.tagName[1]);
		const entry: TocEntry = { id: h.id, label, children: [] };
		while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
		if (stack.length) stack[stack.length - 1].entry.children.push(entry);
		else tree.push(entry);
		stack.push({ level, entry });
	}

	for (const host of hosts) {
		const oldList = host.querySelector('ul');
		if (!oldList) continue;
		const isMobile = host.tagName.toLowerCase() === 'mobile-starlight-toc';
		const scopeAttr = [...oldList.attributes].find((a) => a.name.startsWith('data-astro-cid-'))?.name;

		// Parse into an inert <template> so the replacement custom element upgrades with its full subtree attached.
		const template = document.createElement('template');
		template.innerHTML = host.outerHTML;
		const clone = template.content.firstElementChild!;
		clone.querySelector('ul')?.replaceWith(buildTocList(tree, 0, isMobile, scopeAttr));
		host.replaceWith(document.importNode(template.content, true));
	}
}
