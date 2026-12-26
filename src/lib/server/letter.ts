import { limits } from '../limits.ts';

/** Validates the submitted letter. Returns null when it cannot be saved. */
export function parseLetter(form: FormData) {
	const read = (key: keyof typeof limits) => {
		const value = form.get(key);
		// Browsers submit newlines as \r\n; Postgres text rejects NUL.
		return typeof value === 'string'
			? value.replaceAll('\r\n', '\n').replaceAll('\0', '').trim()
			: '';
	};
	const wish = read('wish');
	const name = read('name');
	const contact = read('contact');

	if (!wish || wish.length > limits.wish) return null;
	if (name.length > limits.name || contact.length > limits.contact) return null;

	return { wish, name: name || null, contact: contact || null };
}
