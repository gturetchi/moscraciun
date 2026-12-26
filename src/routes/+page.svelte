<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { chime } from '#lib/sound.js';
	import Ink from '#lib/Ink.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { locales, localizeHref } from '#lib/paraglide/runtime.js';

	const names = { ro: 'Română', ru: 'Русский', en: 'English' };

	let shown = $state(false);
	let next = '';

	// The sound hint takes turns in each language.
	const HINT_TIME = 2200;
	let hint = $state(0);
	let hintShown = $state(true);
	let timer: ReturnType<typeof setTimeout>;

	onMount(() => {
		shown = true;
		return () => clearTimeout(timer);
	});

	function holdHint() {
		timer = setTimeout(() => (hintShown = false), HINT_TIME);
	}
	function nextHint() {
		if (!shown) return;
		hint = (hint + 1) % locales.length;
		hintShown = true;
	}

	function choose(event: MouseEvent & { currentTarget: HTMLAnchorElement }) {
		if (event.metaKey || event.ctrlKey || event.shiftKey) return;
		event.preventDefault();
		next = event.currentTarget.href;
		clearTimeout(timer);
		shown = false;
		chime();
	}
</script>

<svelte:head>
	<title>{m.site_title()}</title>
	<meta name="description" content={m.site_description()} />
</svelte:head>

<h1 class="sr-only">{m.site_title()}</h1>

{#if shown}
	<Ink
		ongone={() => {
			// Empty when leaving through the menu instead.
			if (next) goto(next);
		}}
	>
		<nav>
			{#each locales as locale (locale)}
				<a
					href={localizeHref('/letter', { locale })}
					hreflang={locale}
					lang={locale}
					onclick={choose}
				>
					{names[locale]}
				</a>
			{/each}
		</nav>
		<!-- Screen readers get all three at once instead of an endless rotation. -->
		<p class="sr-only">
			{#each locales as locale (locale)}
				<span lang={locale}>{m.sound_hint({}, { locale })}.</span>
			{/each}
		</p>
		<div class="hint" aria-hidden="true">
			{#if hintShown}
				<Ink duration={1300} onshown={holdHint} ongone={nextHint}>
					{m.sound_hint({}, { locale: locales[hint] })}
				</Ink>
			{/if}
		</div>
	</Ink>
{/if}

<style>
	nav {
		display: grid;
		justify-items: center;
		gap: clamp(0.75rem, 2.5vh, 1.25rem);
	}
	a {
		padding: 0.35rem 1rem;
		color: inherit;
		font-family: var(--font-heading);
		font-size: clamp(2rem, 6vw, 2.75rem);
		line-height: 1.1;
		text-decoration: underline transparent 1px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.4s;
	}
	a:hover {
		text-decoration-color: currentColor;
	}
	.hint {
		height: 1.6em; /* keeps the page still while the text changes */
		margin-top: clamp(2rem, 6vh, 3.5rem);
		font-size: 0.875rem;
		white-space: nowrap;
	}
</style>
