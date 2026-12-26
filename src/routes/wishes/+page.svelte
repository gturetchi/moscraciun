<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	const CHECK_TIME = 20_000; // between looks for new letters

	let { data }: PageProps = $props();

	// The plain list is for screen readers, reduced motion, and devices without 3D.
	let view = $state<'loading' | 'scene' | 'list'>('loading');
	let stage: HTMLDivElement;
	let dialog: HTMLDialogElement;
	let opened = $state('');
	let explored = $state(false);

	// Letters written by others while this page is open.
	let arrived = $state.raw<PageProps['data']['wishes']>([]);
	const wishes = $derived([
		...arrived.filter(({ id }) => !data.wishes.some((wish) => wish.id === id)),
		...data.wishes
	]);
	let scene: ReturnType<typeof import('#lib/scene/letters.js').mountLetters> | undefined;

	onMount(() => {
		let latest = Math.max(0, ...data.wishes.map((wish) => wish.id));
		let checking = false;
		async function check() {
			if (checking || document.hidden || view === 'loading') return;
			checking = true;
			try {
				const response = await fetch(`/wishes/new?after=${latest}`);
				if (!response.ok) return;
				for (const wish of (await response.json()) as typeof arrived) {
					latest = wish.id;
					arrived = [wish, ...arrived];
					scene?.add(wish);
				}
			} catch {
				// Offline for a moment; the next check catches up.
			} finally {
				checking = false;
			}
		}
		const timer = setInterval(check, CHECK_TIME);
		document.addEventListener('visibilitychange', check);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', check);
		};
	});

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			view = 'list';
			return;
		}
		let left = false;
		import('#lib/scene/letters.js')
			.then(({ mountLetters }) => {
				if (left) return;
				scene = mountLetters(stage, data.wishes, {
					own: data.own,
					onopen(wish) {
						opened = wish.text;
						dialog.showModal();
					},
					onexplore: () => (explored = true)
				});
				view = 'scene';
			})
			.catch((error) => {
				console.error('3D scene unavailable, showing the list', error);
				stage.replaceChildren();
				view = 'list';
			});
		return () => {
			left = true;
			scene?.remove();
			scene = undefined;
		};
	});
</script>

<svelte:head>
	<title>{m.letters()} · {m.site_title()}</title>
</svelte:head>

<div class={['stage', view === 'scene' && 'ready']} bind:this={stage} aria-hidden="true"></div>

<div class="wall">
	<h1 class="sr-only">{m.letters()}</h1>
	{#if view === 'scene'}
		<p class={['hint', explored && 'gone']} aria-hidden="true">{m.explore_hint()}</p>
	{/if}
	<ul class={{ 'sr-only': view !== 'list' }}>
		{#each wishes as wish (wish.id)}
			<li>{wish.text}</li>
		{/each}
	</ul>
</div>

<!-- A click outside the text closes it, like Escape does. -->
<dialog
	bind:this={dialog}
	aria-label={m.letter()}
	onclick={(event) => event.target === dialog && dialog.close()}
>
	<div class="paper">
		<p>{opened}</p>
		<button type="button" onclick={() => dialog.close()}>{m.close()}</button>
	</div>
</dialog>

<style>
	.stage {
		position: fixed;
		inset: 0;
		opacity: 0;
		transition: opacity 1.5s;
	}
	/* Darker corners draw the eye into the distance. */
	.stage::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(farthest-corner, transparent 45%, rgb(20 0 0 / 0.55));
		pointer-events: none;
	}
	.stage.ready {
		opacity: 1;
	}
	.wall {
		position: relative;
		width: 100%;
		align-self: start;
		pointer-events: none;
		animation: appear 1.5s 1s backwards; /* lets the previous page dissolve first */
	}
	ul:not(.sr-only) {
		columns: 18rem;
		column-gap: 3rem;
		margin: 0;
		padding: 0;
		list-style: none;
		pointer-events: auto;
	}
	li {
		margin-bottom: 2.5rem;
		break-inside: avoid;
		overflow-wrap: anywhere;
		white-space: pre-line;
		font-family: var(--font-heading);
		font-size: 1.5rem;
		line-height: 1.3;
	}
	.hint {
		width: fit-content;
		max-width: 20rem;
		margin: 0 auto;
		padding: 0.5rem 1rem;
		background: var(--red);
		font-size: 0.875rem;
		text-wrap: balance;
		transition: opacity 0.8s;
	}
	.gone {
		opacity: 0;
	}
	dialog {
		box-sizing: border-box;
		width: min(100% - 2rem, 34rem);
		max-height: 80svh;
		padding: 0.75rem;
		border: 0;
		background: var(--white);
		color: var(--black);
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.5);
	}
	.paper {
		display: grid;
		justify-items: center;
		gap: 2rem;
		padding: 2.5rem 1.5rem 1.5rem;
		border: 1px solid var(--red);
	}
	.paper p {
		margin: 0;
		overflow-wrap: anywhere;
		white-space: pre-line;
		font-family: var(--font-heading);
		font-size: 1.75rem;
		font-weight: 500;
		line-height: 1.3;
	}
	dialog button {
		border-color: var(--red);
		color: var(--red);
	}
	dialog button:hover:enabled {
		background: var(--red);
		color: var(--white);
	}
	dialog button:focus-visible {
		outline-color: var(--red);
	}
	@keyframes appear {
		from {
			opacity: 0;
		}
	}
</style>
