<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import Ink from '#lib/Ink.svelte';
	import { limits } from '#lib/limits.js';
	import { m } from '#lib/paraglide/messages.js';
	import { chime, prepareKeys, typeKey } from '#lib/sound.js';

	type Step = 'when' | 'wish' | 'contact';
	const READING_TIME = 3000;

	let step = $state<Step | null>(null);
	let next: Step | null = null;
	let destination = '';

	let wish = $state('');
	let name = $state('');
	let contact = $state('');
	let sending = $state(false);
	let failed = $state(false);

	let field = $state<HTMLTextAreaElement>();
	let timer: ReturnType<typeof setTimeout>;

	onMount(() => {
		step = 'when';
		void prepareKeys();
		return () => clearTimeout(timer);
	});

	// The current text dissolves first; `arrive` then brings in the next one.
	function leave(to: Step | null) {
		next = to;
		step = null;
		chime();
	}
	function arrive() {
		if (destination) goto(destination);
		else step = next;
	}
</script>

<svelte:head>
	<title>{m.site_title()}</title>
</svelte:head>

{#if step === 'when'}
	<Ink onshown={() => (timer = setTimeout(() => leave('wish'), READING_TIME))} ongone={arrive}>
		<h1>{m.question_when()}</h1>
	</Ink>
{:else if step === 'wish'}
	<Ink onshown={() => field?.focus()} ongone={arrive}>
		<form
			oninput={typeKey}
			onsubmit={(event) => {
				event.preventDefault();
				if (wish.trim()) leave('contact');
				else field?.focus();
			}}
		>
			<h1><label for="wish">{m.question_then()}<br />{m.question_now()}</label></h1>
			<div class="paper">
				<textarea
					id="wish"
					bind:this={field}
					bind:value={wish}
					maxlength={limits.wish}
					rows="3"
					required></textarea>
				{#if !wish}
					<span class="prompt" aria-hidden="true"><i></i>{m.write_here()}</span>
				{/if}
			</div>
			<button class={{ waiting: !wish.trim() }}>{m.next()}</button>
		</form>
	</Ink>
{:else if step === 'contact'}
	<Ink ongone={arrive}>
		<form
			method="POST"
			oninput={typeKey}
			{@attach enhance(({ formData }) => {
				formData.set('wish', wish);
				sending = true;
				failed = false;
				return async ({ result }) => {
					sending = false;
					if (result.type === 'redirect') {
						destination = result.location;
						leave(null);
					} else {
						// Stay here so the letter is not lost.
						failed = true;
					}
				};
			})}
		>
			<h1>{m.contact_title()}</h1>
			<label>
				{m.contact_name()}
				<input name="name" bind:value={name} maxlength={limits.name} autocomplete="name" />
			</label>
			<label>
				{m.contact_details()}
				<input name="contact" bind:value={contact} maxlength={limits.contact} />
			</label>
			<p class="note">{m.contact_note()}</p>
			<button disabled={sending}>{m.send()}</button>
			<p role="alert">{failed ? m.send_failed() : ''}</p>
		</form>
	</Ink>
{/if}

<style>
	form {
		display: grid;
		justify-items: center;
		gap: 1.5rem;
	}
	.paper {
		position: relative;
		width: min(100%, 34rem);
	}
	textarea,
	input {
		box-sizing: border-box;
		width: 100%;
		border: 0;
		border-radius: 0;
		background: none;
		color: inherit;
		text-align: center;
	}
	/* A thicker line marks the active field, like a ruled letter. */
	textarea:focus-visible,
	input:focus-visible {
		outline: 2px solid transparent; /* stays visible in high-contrast mode */
		box-shadow: 0 2px var(--white);
	}
	textarea {
		display: block;
		border-bottom: 1px solid;
		padding: 0.5rem;
		field-sizing: content;
		min-height: 4.5em;
		max-height: 40vh;
		resize: none;
		font-family: var(--font-heading);
		font-size: 1.75rem;
		line-height: 1.35;
	}
	/* While empty, the animated cursor below stands in for the real one. */
	textarea:invalid {
		caret-color: transparent;
	}
	.prompt {
		position: absolute;
		inset: 0.5rem 0.5rem auto;
		font-family: var(--font-heading);
		font-size: 1.75rem;
		font-style: italic;
		line-height: 1.35;
		pointer-events: none;
	}
	.prompt i {
		display: inline-block;
		width: 2px;
		height: 1.1em;
		margin-right: 0.35rem;
		background: currentColor;
		vertical-align: text-bottom;
		animation: blink 1.1s steps(2, jump-none) infinite;
	}
	@keyframes blink {
		to {
			opacity: 0;
		}
	}
	form > label {
		width: min(100%, 24rem);
	}
	input {
		padding: 0.5rem;
		border-bottom: 1px solid;
		font-size: 1.125rem;
	}
	.note {
		max-width: 28rem;
		margin: 0;
		font-size: 0.9rem;
	}
	.waiting {
		visibility: hidden;
	}
	[role='alert'] {
		min-height: 1.6em;
		margin: 0;
	}
</style>
