import { MathUtils, Quaternion, Vector3 } from 'three';

export interface Flyer {
	position: Vector3;
	velocity: Vector3;
	phase: number;
}

const MAX_SPEED = 0.6;
// Letters all face the viewer, so they can pass closer to each other than to a toy.
const LETTER_CLEARANCE = 0.75;
const push = new Vector3();
const force = new Vector3();

/** Random spots inside an ellipsoid, each as far as possible from those already in `taken`. */
export function scatter(count: number, room: Vector3, taken: Vector3[] = []) {
	const spots: Vector3[] = [];
	for (let n = 0; n < count; n++) {
		let best = new Vector3();
		let bestGap = -1;
		for (let i = 0; i < 40; i++) {
			const spot = new Vector3().randomDirection();
			spot.multiplyScalar(Math.cbrt(Math.random())).multiply(room);
			const gap = Math.min(99, ...[...taken, ...spots].map((other) => other.distanceTo(spot)));
			if (gap > bestGap) [best, bestGap] = [spot, gap];
		}
		spots.push(best);
	}
	return spots;
}

/** Moves the letters one step: they wander, and steer around toys and each other. */
export function fly(
	flyers: Flyer[],
	toys: Vector3[],
	clearance: number,
	time: number,
	delta: number
) {
	for (const flyer of flyers) {
		const { position, velocity } = flyer;
		const t = time + flyer.phase;
		force.set(Math.sin(t * 0.31), Math.sin(t * 0.23 + 2) * 0.6, Math.sin(t * 0.27 + 4));
		force.multiplyScalar(0.25);

		const avoid = (other: Vector3, distance: number) => {
			push.subVectors(position, other);
			const gap = distance - push.length();
			if (gap > 0) force.addScaledVector(push.normalize(), gap * 2.5);
		};
		for (const toy of toys) avoid(toy, clearance);
		for (const other of flyers)
			if (other !== flyer) avoid(other.position, clearance * LETTER_CLEARANCE);

		velocity.addScaledVector(force, delta).clampLength(0, MAX_SPEED);
		position.addScaledVector(velocity, delta);
	}
}

export interface Bubble {
	center: Vector3;
	/** Where the camera looks; the bubble turns with it. */
	facing: Quaternion;
	reach: Vector3;
}

const local = new Vector3();
const inverse = new Quaternion();

const toLocal = (position: Vector3, { center, facing }: Bubble) =>
	local.subVectors(position, center).applyQuaternion(inverse.copy(facing).invert());

/**
 * Makes the space endless: something that left the bubble re-enters on the opposite side, so what
 * falls behind the camera turns up again far ahead. Returns whether it moved.
 */
export function recycle(position: Vector3, bubble: Bubble, others: Vector3[]) {
	const { center, facing, reach } = bubble;
	const outside = toLocal(position, bubble).divide(reach).length();
	if (outside <= 1) return false;

	const opposite = local.clone().multiplyScalar(-1 / outside);
	let bestGap = -1;
	for (let i = 0; i < 10; i++) {
		const spot = new Vector3()
			.randomDirection()
			.multiplyScalar(0.6)
			.add(opposite)
			.setLength(0.97)
			.multiply(reach)
			.applyQuaternion(facing)
			.add(center);
		const gap = Math.min(99, ...others.map((other) => other.distanceTo(spot)));
		if (gap > bestGap) {
			bestGap = gap;
			position.copy(spot);
		}
	}
	return true;
}

/** 0 at the far edge of the bubble, 1 well inside it: things grow out of the haze. */
export function emergence(position: Vector3, bubble: Bubble) {
	const ahead = toLocal(position, bubble).z < 0;
	return ahead ? 1 - MathUtils.smoothstep(local.divide(bubble.reach).length(), 0.8, 0.97) : 1;
}
