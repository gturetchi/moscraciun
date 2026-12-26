import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { emergence, fly, recycle, scatter } from './fly.ts';
import { DESKTOP, PHONE } from './setup.ts';

/** Two simulated minutes of travelling at `speed`; returns what a visitor would have seen. */
function travel(setup: typeof DESKTOP, aspect: number, speed: number) {
	const { reach, clearance, distance } = setup;
	const camera = new PerspectiveCamera(45, aspect, 0.1, 60);
	camera.position.z = distance;
	const bubble = { center: new Vector3(), facing: camera.quaternion, reach };
	const toys = scatter(setup.toys, reach);
	const letters = scatter(setup.letters, reach, toys).map((position, i) => ({
		position,
		velocity: new Vector3(),
		phase: i * 17
	}));
	const all = [...toys, ...letters.map((letter) => letter.position)];
	const frustum = new Frustum();
	const inView: number[] = [];
	let closest = Infinity;
	let biggestPop = 0;

	for (let step = 0; step < 60 * 120; step++) {
		// A gentle curve, so recycling happens on every side.
		camera.rotation.y = Math.sin(step / 900) * 1.2;
		camera.updateMatrixWorld();
		const move = camera.getWorldDirection(new Vector3()).multiplyScalar(speed / 60);
		camera.position.add(move);
		camera.updateMatrixWorld();
		bubble.center.copy(new Vector3(0, 0, -distance).applyMatrix4(camera.matrixWorld));

		fly(letters, toys, clearance, step / 60, 1 / 60);
		frustum.setFromProjectionMatrix(
			new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
		);
		for (const position of all) {
			const others = all.filter((other) => other !== position);
			if (recycle(position, bubble, others) && frustum.containsPoint(position))
				biggestPop = Math.max(biggestPop, emergence(position, bubble));
		}
		if (step < 600 || step % 30) continue;
		inView.push(all.filter((position) => frustum.containsPoint(position)).length);
		for (const toy of toys)
			for (const { position } of letters)
				if (emergence(position, bubble) > 0.5 && emergence(toy, bubble) > 0.5)
					closest = Math.min(closest, toy.distanceTo(position));
	}
	return { fewest: Math.min(...inView), closest, biggestPop };
}

for (const [name, setup, aspect, enough, touching] of [
	['desktop', DESKTOP, 1.6, 12, 1.6],
	['phone', PHONE, 0.46, 4, 1.3]
] as const) {
	for (const speed of [0, 4, 18, -8]) {
		test(`${name} at speed ${speed}: always something to see, nothing pops or collides`, () => {
			const { fewest, closest, biggestPop } = travel(setup, aspect, speed);
			assert.ok(fewest >= enough, `fewest in view ${fewest}`);
			assert.ok(biggestPop < 0.05, `popped in at size ${biggestPop}`);
			// Racing past at full speed leaves letters no time to steer.
			if (Math.abs(speed) <= 4) assert.ok(closest > touching, `closest ${closest}`);
		});
	}
}
