// Shared by the readers that fetch Markdown in the browser (TextReader, TranslationReader).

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
