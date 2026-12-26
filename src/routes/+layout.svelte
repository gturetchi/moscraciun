<script lang="ts">
	import '../app.css';
	import { afterNavigate } from '$app/navigation';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { getLocale, getLocaleForUrl, overwriteGetLocale } from '#lib/paraglide/runtime.js';
	import Menu from '#lib/Menu.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Tie every text to the reactive URL, so switching language updates the page in place.
	if (browser) overwriteGetLocale(() => getLocaleForUrl(page.url.href));

	// The server sets lang on first load; keep it right when the language changes in place.
	afterNavigate(() => {
		document.documentElement.lang = getLocale();
	});
</script>

<main aria-live="polite">
	{@render children()}
</main>

<Menu />
