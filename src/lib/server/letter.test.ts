import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseLetter } from './letter.ts';

const parse = (fields: Record<string, string>) => {
	const form = new FormData();
	for (const [key, value] of Object.entries(fields)) form.set(key, value);
	return parseLetter(form);
};

test('keeps the wish and turns blank optional fields into null', () => {
	assert.deepEqual(parse({ wish: ' o sanie\r\nroșie\0 ', name: '  ' }), {
		wish: 'o sanie\nroșie',
		name: null,
		contact: null
	});
});

test('rejects empty and oversized input', () => {
	assert.equal(parse({}), null);
	assert.equal(parse({ wish: '   ' }), null);
	assert.equal(parse({ wish: 'a'.repeat(1001) }), null);
	assert.equal(parse({ wish: 'a', name: 'a'.repeat(101) }), null);
	assert.equal(parse({ wish: 'a', contact: 'a'.repeat(201) }), null);
});
