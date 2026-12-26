import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wrapText } from './wrap.ts';

const wrap = (text: string, width = 10, lines = 3) =>
	wrapText(text, width, lines, (part) => part.length);

test('wraps on words and keeps line breaks', () => {
	assert.deepEqual(wrap('o sanie roșie'), ['o sanie', 'roșie']);
	assert.deepEqual(wrap('una\n\ndoi'), ['una', 'doi']);
});

test('splits long words and shortens long text within the width', () => {
	assert.deepEqual(wrap('abcdefghijklm no'), ['abcdefghij', 'klm no']);
	const long = wrap('unu doi trei patru cinci șase șapte opt nouă');
	assert.equal(long.length, 3);
	assert.ok(long[2].endsWith('…'));
	assert.ok(long.every((line) => line.length <= 10));
	assert.deepEqual(wrap(''), []);
});
