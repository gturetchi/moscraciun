import * as THREE from 'three';

/** What far toys and letters fade into; close to the colour of the space behind them. */
export const HAZE = 0x700304;

const FIELD = 46; // size of the box of particles that travels with the camera

/**
 * The illusion of a space without edges. A sky that turns with the camera but can never be reached,
 * and particles that wrap around the camera, so there is always more snow in every direction.
 */
export function createSpace(particles: number) {
	const time = { value: 0 };

	const sky = new THREE.Mesh(
		new THREE.SphereGeometry(50, 32, 16),
		new THREE.ShaderMaterial({
			side: THREE.BackSide,
			depthWrite: false,
			depthTest: false,
			uniforms: { time },
			vertexShader: `varying vec3 direction;
				void main() {
					direction = position;
					gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
				}`,
			fragmentShader: `varying vec3 direction;
				uniform float time;
				void main() {
					vec3 d = normalize(direction);
					// Slow, wide clouds built from a few waves instead of costly noise.
					vec3 q = d * 2.2 + vec3(0., time * .02, time * .013);
					q += .7 * sin(q.yzx * 1.7 + 1.3);
					q += .4 * sin(q.zxy * 2.9 + time * .03);
					float cloud = .5 + .5 * sin(q.x + q.y) * cos(q.z - q.x * .6);
					float horizon = exp(-3.2 * d.y * d.y);
					vec3 color = mix(vec3(.17, 0., .004), vec3(.62, .02, .016), horizon * (.45 + .55 * cloud));
					color += vec3(.10, .012, .006) * cloud * cloud * horizon;
					// A little grain hides the steps between dark shades.
					float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
					gl_FragColor = vec4(color + (grain - .5) / 128., 1.);
				}`
		})
	);
	sky.frustumCulled = false;
	sky.renderOrder = -1;

	const position = new Float32Array(particles * 3);
	const look = new Float32Array(particles * 3); // size, warmth, phase
	for (let i = 0; i < particles; i++) {
		for (let axis = 0; axis < 3; axis++) position[i * 3 + axis] = Math.random() * FIELD;
		const light = Math.random() < 0.07; // the rest is snow
		look.set(
			[
				light ? 0.5 + Math.random() * 0.9 : 0.035 + Math.random() ** 2 * 0.09,
				light ? 1 : 0,
				Math.random() * 6.28
			],
			i * 3
		);
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
	geometry.setAttribute('look', new THREE.BufferAttribute(look, 3));

	const scale = { value: 1 };
	const snow = new THREE.Points(
		geometry,
		new THREE.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			uniforms: { time, scale },
			vertexShader: `attribute vec3 look;
				uniform float time, scale;
				varying float opacity, warm;
				const float FIELD = ${FIELD.toFixed(1)};
				void main() {
					warm = look.y;
					float phase = look.z;
					vec3 p = position;
					p.y -= time * mix(.22 + .12 * sin(phase * 7.), .03, warm);
					p.x += sin(time * .3 + phase) * .5;
					p.z += cos(time * .23 + phase * 2.) * .5;
					// Wrap around the camera: what leaves on one side returns on the other.
					vec3 offset = mod(p - cameraPosition + FIELD * .5, FIELD) - FIELD * .5;
					float away = length(offset);
					// Fade before the wrap, and close to the lens, so nothing ever pops.
					opacity = (1. - smoothstep(FIELD * .3, FIELD * .49, away)) * smoothstep(.6, 3., away);
					// Lights glow only in the distance, out of focus.
					opacity *= mix(.85, .32 * smoothstep(8., 14., away) * (.7 + .3 * sin(time * .8 + phase * 3.)), warm);
					gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + offset, 1.);
					gl_PointSize = max(1.5, look.x * scale / away);
				}`,
			fragmentShader: `varying float opacity, warm;
				void main() {
					float r = length(gl_PointCoord - .5) * 2.;
					float flake = 1. - smoothstep(.2, 1., r);
					float disc = (1. - smoothstep(.75, 1., r)) * (.65 + .35 * r);
					gl_FragColor = vec4(mix(vec3(1.), vec3(1., .66, .36), warm), opacity * mix(flake, disc, warm));
					if (gl_FragColor.a < .004) discard;
				}`
		})
	);
	snow.frustumCulled = false; // its real position is only known on the graphics card

	return {
		objects: [sky, snow],
		/** `height` is the canvas height in device pixels. */
		resize(height: number, fieldOfView: number) {
			scale.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(fieldOfView / 2)));
		},
		update(now: number, camera: THREE.Camera) {
			time.value = now;
			sky.position.copy(camera.position);
		}
	};
}
