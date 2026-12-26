<!-- Background music for the whole visit, with the button that turns all sound on or off. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import musicUrl from '#lib/assets/music.mp3';
	import { m } from '#lib/paraglide/messages.js';
	import { setMuted } from '#lib/sound.js';

	let player: HTMLAudioElement;
	let on = $state(true);
	let started = false;

	// Not an <audio> tag: Svelte rewrites its src when the language changes, which stops the music.
	onMount(() => {
		player = new Audio();
		player.loop = true;
		player.preload = 'none';
		player.src = musicUrl;
		return () => player.pause();
	});

	// Browsers refuse to play before the first tap, so every tap tries until it works.
	function play() {
		if (!on || document.hidden || !player.paused) return;
		player.play().then(
			() => (started = true),
			() => {}
		);
	}

	function toggle() {
		on = !on;
		setMuted(!on);
		if (on) play();
		else player.pause();
	}

	// Phones would otherwise keep playing after the visitor leaves the tab.
	function visibility() {
		if (document.hidden) player.pause();
		else if (started) play();
	}
</script>

<svelte:window onclick={play} onkeydown={play} />
<svelte:document onvisibilitychange={visibility} />

<button type="button" onclick={toggle}>{m.audio()}: {on ? 'ON' : 'OFF'}</button>
