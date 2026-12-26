import * as THREE from 'three';

/**
 * Mirrored glass only looks like glass when it has something to reflect, so this is a small photo
 * studio: a dim room, softboxes and warm fairy lights. Adapted from the toys' own ornament.js.
 */
export function studio(renderer: THREE.WebGLRenderer) {
	const room = new THREE.Scene();
	room.add(
		new THREE.Mesh(
			new THREE.SphereGeometry(20, 32, 16),
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				vertexShader:
					'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
				fragmentShader: `varying vec3 p; void main(){
					float up = smoothstep(-.2, 1., p.y), side = .5 + .5 * sin(atan(p.x, p.z) * 3. + .6) * smoothstep(0., .8, length(p.xz));
					vec3 c = mix(vec3(.16,.18,.20), vec3(.95,1.,1.05), up * (.35 + .65 * side));
					c += vec3(.30,.33,.35) * smoothstep(.1, -.8, p.y) * (.4 + .6 * side);
					gl_FragColor = vec4(c, 1.); }`
			})
		)
	);
	const box = (
		[x, y, z]: number[],
		[width, height]: number[],
		power: number,
		color: number = 0xffffff
	) => {
		const panel = new THREE.Mesh(
			new THREE.PlaneGeometry(width, height),
			new THREE.MeshBasicMaterial({
				color: new THREE.Color(color).multiplyScalar(power),
				side: THREE.DoubleSide
			})
		);
		panel.position.set(x, y, z);
		panel.lookAt(0, 0, 0);
		room.add(panel);
	};
	// Tall window, front right.
	for (let column = 0; column < 2; column++)
		for (let row = 0; row < 3; row++)
			box([6.2 + column * 2.7, 1.2 + row * 3, 8.2 - column * 2.7], [3.2, 2.6], 5.5);
	box([11, 1, -3], [6, 12], 2.4, 0xe4f4ff);
	box([-10, 3, 3], [2, 10], 5, 0xeaf3ff);
	box([-3, 11, 2], [8, 4], 4);
	box([4, 2, -11], [9, 7], 3, 0xe8f2ff);
	// Warm wood and dark frames give the metal its copper and black streaks.
	box([-8, 0, 7.5], [3.4, 8], 0.55, 0x7a3208);
	box([-4.2, 0, 9.4], [1.6, 9], 0.02, 0x101418);
	box([2.4, -1.5, 11], [1.2, 7], 0.3, 0x5a2a10);
	box([9, -3.5, 4], [5, 2.4], 0.5, 0x8a4a1c);
	box([-2, -9, 6], [10, 5], 2.4, 0xfff0e0);
	for (let i = 0; i < 16; i++) {
		const angle = i * 2.4;
		const height = -3 + ((i * 37) % 80) / 10;
		box([Math.cos(angle) * 9, height, Math.sin(angle) * 9], [0.35, 0.35], 26, 0xffc988);
	}

	const generator = new THREE.PMREMGenerator(renderer);
	const texture = generator.fromScene(room, 0.025).texture;
	generator.dispose();
	room.traverse((object) => {
		if (!(object instanceof THREE.Mesh)) return;
		object.geometry.dispose();
		object.material.dispose();
	});
	return texture;
}
