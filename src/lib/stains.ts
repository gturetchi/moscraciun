export const LAYERS = 6;

const WIDTH = 640;
const HEIGHT = 480;
const SCALE = 1.6; // screen pixels per map pixel; the stretch softens the edges
const PAGE = [0x98, 0x00, 0x01]; // --red

let layers: ImageData[] | undefined;

/** Smooth random patches, as a rank from 0 to 1, so every layer uncovers an equal share. */
function patches() {
	const values = new Float32Array(WIDTH * HEIGHT);
	for (let octave = 0, cell = 36, weight = 1; octave < 4; octave++, cell /= 2, weight *= 0.5) {
		const columns = Math.ceil(WIDTH / cell) + 2;
		const grid = Float32Array.from({ length: columns * (Math.ceil(HEIGHT / cell) + 2) }, () =>
			Math.random()
		);
		for (let y = 0; y < HEIGHT; y++) {
			const row = Math.floor(y / cell);
			const v = smooth(y / cell - row);
			for (let x = 0; x < WIDTH; x++) {
				const column = Math.floor(x / cell);
				const u = smooth(x / cell - column);
				const at = row * columns + column;
				const top = grid[at] + (grid[at + 1] - grid[at]) * u;
				const bottom = grid[at + columns] + (grid[at + columns + 1] - grid[at + columns]) * u;
				values[y * WIDTH + x] += (top + (bottom - top) * v) * weight;
			}
		}
	}
	const sorted = values.toSorted();
	const steps = Float32Array.from({ length: 256 }, (_, i) => sorted[(i * sorted.length) >> 8]);
	return values.map((value) => {
		let low = 0;
		for (let step = 128; step; step >>= 1) if (steps[low + step] <= value) low += step;
		return low / 255;
	});
}
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Layer 0 covers everything, each next one a smaller part, in the colour of the page. */
function createLayers() {
	const ranks = patches();
	return Array.from({ length: LAYERS }, (_, layer) => {
		const image = new ImageData(WIDTH, HEIGHT);
		for (let i = 0; i < ranks.length; i++) {
			const edge = (ranks[i] - layer / LAYERS) / 0.1 + 1;
			image.data.set(PAGE, i * 4);
			image.data[i * 4 + 3] = layer ? 255 * smooth(Math.min(1, Math.max(0, edge))) : 255;
		}
		return image;
	});
}

/** Draws the ink stains once; afterwards only their opacity changes, which the GPU does alone. */
export function paintStains(canvases: HTMLCanvasElement[]) {
	layers ??= createLayers();
	const { offsetWidth, offsetHeight } = canvases[0];
	const width = Math.min(WIDTH, Math.ceil(offsetWidth / SCALE));
	const height = Math.min(HEIGHT, Math.ceil(offsetHeight / SCALE));
	// A different part of the map each time.
	const x = Math.floor(Math.random() * (WIDTH - width));
	const y = Math.floor(Math.random() * (HEIGHT - height));
	canvases.forEach((canvas, i) => {
		canvas.width = width;
		canvas.height = height;
		canvas.getContext('2d')?.putImageData(layers![i], -x, -y);
	});
}
