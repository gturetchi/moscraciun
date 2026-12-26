<!--
	Text that surfaces from a distance like wet ink on the Marauder's Map, and dissolves the same way.
	Stains in the colour of the page lie over the text and fade one after another. Only opacity,
	transform and blur are animated, so it stays smooth. It needs a plain red page behind it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { LAYERS, paintStains } from './stains.js';

	interface Props {
		children: Snippet;
		/** Appearing time in ms; dissolving is a little quicker. */
		duration?: number;
		onshown?: () => void;
		ongone?: () => void;
	}
	let { children, duration = 2400, onshown, ongone }: Props = $props();

	function ink(
		node: HTMLElement,
		{ duration }: { duration: number },
		{ direction }: { direction: 'in' | 'out' | 'both' }
	) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			return { duration: 300, css: (t: number) => `opacity: ${t}` };
		}
		const appear = direction === 'in';
		const text = node.firstElementChild as HTMLElement;
		const stains = [...node.querySelectorAll<HTMLCanvasElement>(':scope > canvas')];
		paintStains(stains);

		// `both` holds the first frame before the start and the last one until removal.
		const play = (element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
			const from = getComputedStyle(element);
			// Leaving halfway through appearing continues from what is on screen.
			if (!appear) frames[0] = { opacity: from.opacity, filter: from.filter, scale: from.scale };
			element.getAnimations().forEach((animation) => animation.cancel());
			element.animate(frames, { fill: appear ? 'backwards' : 'both', ...options });
		};
		const near = { opacity: 1, filter: 'blur(0px)', scale: 1 };
		const far = { opacity: 0, filter: 'blur(7px)', scale: 0.72 };
		if (appear) {
			play(text, [far, { opacity: 1, offset: 0.3 }, near], {
				duration,
				easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)'
			});
		} else {
			play(text, [near, { opacity: 1, offset: 0.75 }, far], { duration, easing: 'ease-in' });
		}
		stains.forEach((stain, i) => {
			const turn = (appear ? i : LAYERS - 1 - i) / (LAYERS - 1);
			play(stain, appear ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], {
				delay: duration * (appear ? 0.05 + 0.5 * turn : 0.55 * turn),
				duration: duration * 0.42,
				easing: 'ease-in-out'
			});
		});
		return { duration };
	}
</script>

<div
	class="ink"
	in:ink|global={{ duration }}
	out:ink|global={{ duration: duration * 0.625 }}
	onintroend={onshown}
	onoutroend={ongone}
>
	<div>{@render children()}</div>
	{#each { length: LAYERS }, i (i)}
		<canvas aria-hidden="true"></canvas>
	{/each}
</div>

<style>
	.ink {
		position: relative;
	}
	canvas {
		position: absolute;
		inset: -1.5rem;
		width: calc(100% + 3rem);
		height: calc(100% + 3rem);
		opacity: 0;
		pointer-events: none;
	}
</style>
