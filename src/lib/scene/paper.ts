import * as THREE from 'three';
import { wrapText } from './wrap.js';

const WIDTH = 640;
const MARGIN = 64;
const FONT_SIZE = 62;
const LINE = 72;
const MAX_LINES = 7;
const FONT = `600 ${FONT_SIZE}px 'Cormorant Garamond Variable', Georgia, serif`;

/** Draws a wish on a sheet of paper. `aspect` is height divided by width. */
export async function drawPaper(text: string) {
	// Loads only the alphabets this wish needs; a missing font falls back to Georgia.
	await document.fonts.load(FONT, text).catch(() => {});

	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d')!;
	context.font = FONT;
	const lines = wrapText(
		text,
		WIDTH - MARGIN * 2,
		MAX_LINES,
		(part) => context.measureText(part).width
	);

	canvas.width = WIDTH;
	canvas.height = Math.max(400, lines.length * LINE + MARGIN * 2);
	context.fillStyle = '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.strokeStyle = '#980001';
	context.lineWidth = 3;
	context.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

	context.font = FONT;
	context.fillStyle = '#000';
	context.textAlign = 'center';
	context.textBaseline = 'middle';
	const top = (canvas.height - (lines.length - 1) * LINE) / 2;
	lines.forEach((line, i) => context.fillText(line, WIDTH / 2, top + i * LINE));

	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;
	return { texture, aspect: canvas.height / canvas.width };
}
