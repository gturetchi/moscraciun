import keysUrl from '#lib/assets/keys.wav';

// keys.wav holds 8 keystrokes, one every 0.2 seconds.
const KEYS = 8;
const KEY_LENGTH = 0.2;

let context: AudioContext | undefined;
let keys: AudioBuffer | undefined;
let muted = false;

/** Silences the bell and the keys; the music lives in Music.svelte. */
export function setMuted(value: boolean) {
	muted = value;
}

/** Browsers only allow sound after a tap or key press. */
function audio() {
	if (muted) return;
	if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
	context ??= new AudioContext();
	void context.resume();
	return context;
}

/** A soft bell between screens. */
export function chime() {
	const ctx = audio();
	if (!ctx) return;

	[1318.5, 1568, 2093].forEach((frequency, i) => {
		const tone = ctx.createOscillator();
		const volume = ctx.createGain();
		const at = ctx.currentTime + i * 0.14;
		tone.frequency.value = frequency;
		volume.gain.setValueAtTime(0, at);
		volume.gain.linearRampToValueAtTime(0.06, at + 0.01);
		volume.gain.exponentialRampToValueAtTime(0.0001, at + 1.8);
		tone.connect(volume).connect(ctx.destination);
		tone.start(at);
		tone.stop(at + 1.8);
	});
}

/** Call when a page with text fields opens, so the first keystroke is not silent. */
export async function prepareKeys() {
	// iOS needs a tap to unlock sound when someone lands here directly.
	addEventListener('click', audio, { once: true });
	if (keys) return;
	try {
		const file = await (await fetch(keysUrl)).arrayBuffer();
		keys = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(file);
	} catch {
		// Typing works without sound.
	}
}

/** One random keystroke, with a slight change of pitch. */
export function typeKey() {
	const ctx = audio();
	if (!ctx || !keys) return;

	const key = ctx.createBufferSource();
	const volume = ctx.createGain();
	key.buffer = keys;
	key.playbackRate.value = 0.95 + Math.random() * 0.1;
	volume.gain.value = 0.4;
	key.connect(volume).connect(ctx.destination);
	key.start(0, Math.floor(Math.random() * KEYS) * KEY_LENGTH, KEY_LENGTH);
}
