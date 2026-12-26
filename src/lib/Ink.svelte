<!-- Text that surfaces from a distance like wet ink on the Marauder's Map, and dissolves the same way. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cubicInOut, cubicOut } from 'svelte/easing';

	interface Props {
		children: Snippet;
		/** Appearing time in ms; dissolving is a little quicker. */
		duration?: number;
		onshown?: () => void;
		ongone?: () => void;
	}
	let { children, duration = 2400, onshown, ongone }: Props = $props();

	const id = $props.id();
	let displace: SVGFEDisplacementMapElement;
	let blur: SVGFEGaussianBlurElement;
	let wash: SVGFECompositeElement;
	let stain: SVGFEColorMatrixElement;

	function ink(node: HTMLElement, { duration: total }: { duration: number }) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			return { duration: 300, css: (t: number) => `opacity: ${t}` };
		}
		return {
			duration: total,
			// ponytail: the filter is redrawn every frame; shrink the text area or lower numOctaves if old phones stutter
			tick: (t: number) => {
				if (t === 1) {
					node.style.cssText = '';
					return;
				}
				const near = cubicOut(t);
				displace.setAttribute('scale', String((1 - near) * 90));
				blur.setAttribute('stdDeviation', String((1 - near) * 5));
				wash.setAttribute('k3', String((1 - t) * 1.6));
				// Noise decides which patches of ink show first.
				stain.setAttribute(
					'values',
					`0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  6 0 0 0 ${-4.6 + 5.6 * cubicInOut(t)}`
				);
				node.style.filter = `url("#${id}")`;
				node.style.opacity = String(Math.min(1, t * 4));
				node.style.transform = `scale(${0.7 + 0.3 * near})`;
			}
		};
	}
</script>

<svg width="0" height="0" aria-hidden="true">
	<filter {id} x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
		<feTurbulence
			type="fractalNoise"
			baseFrequency="0.018"
			numOctaves="4"
			seed="24"
			result="noise"
		/>
		<feDisplacementMap
			bind:this={displace}
			in="SourceGraphic"
			in2="noise"
			scale="0"
			xChannelSelector="R"
			yChannelSelector="G"
			result="wet"
		/>
		<feGaussianBlur bind:this={blur} in="wet" stdDeviation="0" result="soft" />
		<feGaussianBlur in="wet" stdDeviation="16" result="bloom" />
		<feComposite
			bind:this={wash}
			in="soft"
			in2="bloom"
			operator="arithmetic"
			k1="0"
			k2="1"
			k3="0"
			k4="0"
			result="painted"
		/>
		<feColorMatrix bind:this={stain} in="noise" type="matrix" result="stain" />
		<feComposite in="painted" in2="stain" operator="in" />
	</filter>
</svg>

<div
	in:ink|global={{ duration }}
	out:ink|global={{ duration: duration * 0.625 }}
	onintroend={onshown}
	onoutroend={ongone}
>
	{@render children()}
</div>

<style>
	svg {
		position: absolute;
	}
</style>
