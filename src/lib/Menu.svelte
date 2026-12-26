<script lang="ts">
	import { page } from '$app/state';
	import Music from '#lib/Music.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, locales, localizeHref } from '#lib/paraglide/runtime.js';

	const locale = $derived(getLocale());
	const nextLocale = $derived(locales[(locales.indexOf(locale) + 1) % locales.length]);
</script>

<nav aria-label={m.menu()}>
	<div class="start">
		{#if page.route.id === '/wishes'}
			<a href={localizeHref('/letter')}>{m.write_letter()}</a>
		{:else}
			<a href={localizeHref('/wishes')}>{m.letters()}</a>
		{/if}
	</div>
	<a class="prasada" href="https://prasada.md" target="_blank" rel="noopener">
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M12 7c2 0 2.6 1.6 3 3.4.5 2.1 3.2 3 3.2 6A6 6 0 0 1 12 22a6 6 0 0 1-6.2-5.6c0-3 2.7-3.9 3.2-6C9.4 8.6 10 7 12 7Z"
			/>
			<path d="M12 7c0-2-.4-3.5-1.5-4.8M12 5.2c.8-2 2.5-2.9 4.8-2.7-.4 2.1-2.2 3.1-4.8 2.7Z" />
		</svg>
		Made by Prasada
	</a>
	<div class="end">
		<!-- One tap moves to the next language: RO, RU, EN, RO… -->
		<a
			href={localizeHref(page.url.pathname, { locale: nextLocale })}
			hreflang={nextLocale}
			aria-label="{m.language()}: {locale.toUpperCase()}"
			data-sveltekit-noscroll
			data-sveltekit-keepfocus
		>
			{locale}
		</a>
		<Music />
	</div>
</nav>

<style>
	nav {
		position: fixed;
		bottom: max(0.75rem, env(safe-area-inset-bottom));
		left: 50%;
		translate: -50%;
		box-sizing: border-box;
		display: grid;
		/* Equal sides keep Prasada exactly in the middle. */
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		column-gap: 0.75rem;
		width: max-content;
		max-width: calc(100% - 1.5rem);
		padding: 0 0.35rem;
		border: 1px solid;
		background: var(--red);
		font-size: 0.6875rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		white-space: nowrap;
	}
	.start {
		justify-self: start;
	}
	.end {
		display: flex;
		justify-self: end;
	}
	nav a,
	nav :global(button) {
		padding: 0.4rem;
		border: 0;
		background: none;
		color: inherit;
		letter-spacing: inherit;
		text-decoration: underline transparent 1px;
		text-transform: inherit;
		text-underline-offset: 0.35em;
	}
	nav .start a {
		display: block;
	}
	nav a:hover,
	nav :global(button:hover:enabled) {
		background: none;
		color: inherit;
		text-decoration-color: currentColor;
	}
	nav a:focus-visible,
	nav :global(button:focus-visible) {
		outline-offset: -2px;
	}
	.prasada {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	svg {
		width: 1rem;
		height: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	/* Phones: Prasada moves to its own centred line. */
	@media (max-width: 30rem) {
		nav {
			grid-template-columns: 1fr auto;
		}
		.prasada {
			grid-area: 2 / 1 / auto / span 2;
			justify-self: center;
		}
	}
</style>
