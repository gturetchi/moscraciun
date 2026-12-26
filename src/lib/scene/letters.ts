import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { emergence, fly, recycle, scatter, type Bubble } from './fly.js';
import { drawPaper } from './paper.js';
import { DESKTOP, PHONE } from './setup.js';
import { createSpace, HAZE } from './space.js';
import { studio } from './studio.js';

export interface Wish {
	id: number;
	text: string;
}

interface Options {
	/** The first wish was just written by this visitor. */
	own: boolean;
	onopen: (wish: Wish) => void;
	/** The visitor started to look around. */
	onexplore: () => void;
}

const toyUrls = Object.values(
	import.meta.glob<string>('../assets/toys/*.glb', {
		query: '?url',
		import: 'default',
		eager: true
	})
);
const sweetUrls = Object.values(
	import.meta.glob<string>('../assets/sweets/*.glb', {
		query: '?url',
		import: 'default',
		eager: true
	})
);

const SWEET_SIZE = 0.75; // next to the toys
const READING_TIME = 35; // seconds before a letter makes room for the next wish
const OWN_TIME = 10; // seconds the visitor's own letter stays in front of them
const OWN_DISTANCE = 5.2;
const FADE_TIME = 1.2;
const MAX_FLIGHT = 18; // units per second
const GLIDE = 2.2; // how quickly flying slows down
const ARRIVAL_DISTANCE = 6; // from the camera to a letter that was just written
const ARRIVAL_TIME = 6; // seconds it stays there before it drifts away
const PERSONAL_SPACE = 2.2; // things drift aside when the camera flies through

const random = (min: number, max: number) => min + Math.random() * (max - min);
const shuffle = <T>(items: T[]) =>
	items
		.map((item) => ({ item, order: Math.random() }))
		.sort((a, b) => a.order - b.order)
		.map(({ item }) => item);
const ease = (t: number) => 1 - (1 - t) ** 3;

/** Fills `element` with a 3D space of toys and flying letters, until `remove` is called. */
export function mountLetters(element: HTMLElement, wishes: Wish[], options: Options) {
	const setup = element.clientWidth < 640 ? PHONE : DESKTOP;

	const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	renderer.toneMapping = THREE.NeutralToneMapping;
	renderer.toneMappingExposure = 1.12;
	const canvas = renderer.domElement;
	canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab';
	element.append(canvas);

	const scene = new THREE.Scene();
	const environment = studio(renderer);
	scene.environment = environment;
	// Far things sink into the haze, which makes the depth readable.
	scene.fog = new THREE.Fog(HAZE, 10, 34);
	const space = createSpace(setup.particles);
	scene.add(...space.objects);
	const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
	camera.position.set(0, 0.8, setup.distance);

	const controls = new OrbitControls(camera, canvas);
	controls.enableDamping = true;
	controls.dampingFactor = 0.04;
	controls.rotateSpeed = 0.6;
	controls.enableZoom = false; // replaced by flying, which has no end
	controls.minPolarAngle = Math.PI * 0.12;
	controls.maxPolarAngle = Math.PI * 0.88;
	controls.autoRotate = true;
	controls.autoRotateSpeed = 0.35;
	let idle: ReturnType<typeof setTimeout>;
	let ownTime = options.own ? OWN_TIME : 0;
	function rest() {
		clearTimeout(idle);
		idle = setTimeout(() => (controls.autoRotate = true), 6000);
	}
	function explore() {
		clearTimeout(idle);
		controls.autoRotate = false;
		ownTime = 0;
		options.onexplore();
	}
	controls.addEventListener('start', explore);
	controls.addEventListener('end', rest);

	const bubble: Bubble = {
		center: controls.target,
		facing: camera.quaternion,
		reach: setup.reach
	};

	let disposed = false;

	// The first letter starts in front of the camera, with nothing in between.
	const front = new THREE.Vector3(0, 0, setup.distance - OWN_DISTANCE);
	const view = [front, new THREE.Vector3(0, 0.4, setup.distance - 2)];
	const toySpots = scatter(setup.toys, setup.reach, view);
	const letterCount = Math.min(wishes.length, setup.letters);
	const letterSpots = [
		front,
		...scatter(Math.max(0, letterCount - 1), setup.reach, [...view, ...toySpots])
	];

	// ---- Toys ----
	// Toys and sweets take turns, each in random order, so every visit shows a mix of both.
	const pools = [shuffle(toyUrls), shuffle(sweetUrls)];
	const models = Array.from(
		{ length: Math.min(setup.toys, toyUrls.length + sweetUrls.length) },
		(_, i) => {
			const sweet = pools[0].length === 0 || (i % 2 === 1 && pools[1].length > 0);
			return { url: pools[sweet ? 1 : 0].pop()!, sweet };
		}
	);
	const toys = toySpots.map((home) => {
		const group = new THREE.Group();
		group.rotation.y = random(0, Math.PI * 2);
		scene.add(group);
		return {
			group,
			home,
			place: home.clone(),
			size: random(0.85, 1.1) * setup.toySize,
			spin: random(0.12, 0.3) * (Math.random() < 0.5 ? -1 : 1),
			phase: random(0, 100),
			shown: 0,
			loaded: false
		};
	});
	const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
	models.forEach(async ({ url, sweet }, i) => {
		try {
			const model = (await loader.loadAsync(url)).scene;
			if (disposed) return free(model);
			// The model's origin is the top of its cap; spin around the middle instead.
			const box = new THREE.Box3().setFromObject(model);
			model.position.sub(box.getCenter(new THREE.Vector3()));
			const item = new THREE.Group().add(model);
			if (sweet) {
				// Toys hang from their cap; sweets tumble any way up.
				item.scale.setScalar(SWEET_SIZE);
				item.rotation.set(random(-0.7, 0.7), 0, random(0, Math.PI * 2));
			}
			// With more spots than models, some toys appear twice and share their geometry.
			for (let n = i; n < toys.length; n += models.length) {
				toys[n].group.add(n === i ? item : item.clone());
				toys[n].loaded = true;
			}
		} catch (error) {
			console.error('Toy failed to load', error); // The others still float.
		}
	});

	function placeToys(time: number, delta: number) {
		for (const toy of toys) {
			if (toy.loaded) toy.shown = Math.min(1, toy.shown + delta / 1.4);
			recycle(toy.home, bubble, spots(toy.home));
			const t = time + toy.phase;
			toy.place.set(
				toy.home.x + Math.sin(t * 0.21) * 0.25,
				toy.home.y + Math.sin(t * 0.33) * 0.28,
				toy.home.z + Math.sin(t * 0.18 + 1) * 0.25
			);
			toy.group.position.copy(toy.place);
			stepAside(toy.group.position);
			toy.group.rotation.x = Math.sin(t * 0.27) * 0.22;
			toy.group.rotation.y += toy.spin * delta;
			toy.group.rotation.z = Math.sin(t * 0.31) * 0.28;
			toy.group.scale.setScalar(
				Math.max(0.0001, toy.size * ease(toy.shown) * emergence(toy.place, bubble))
			);
		}
	}

	// ---- Letters ----
	const sheet = new THREE.PlaneGeometry(1, 1, 16, 1);
	const points = sheet.attributes.position;
	for (let i = 0; i < points.count; i++) {
		points.setZ(i, Math.sin(points.getX(i) * Math.PI * 1.6) * 0.07); // a gentle fold
	}
	sheet.computeVertexNormals();

	const waiting = [...wishes];
	function createLetter(position: THREE.Vector3, speed: number, age: number) {
		const mesh = new THREE.Mesh(
			sheet,
			new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide })
		);
		mesh.visible = false;
		scene.add(mesh);
		return {
			mesh,
			position,
			velocity: new THREE.Vector3().randomDirection().multiplyScalar(speed),
			phase: random(0, 100),
			aspect: 1,
			shown: 0,
			age,
			held: 0,
			wish: undefined as Wish | undefined
		};
	}
	const letters = letterSpots.slice(0, letterCount).map((position, i) =>
		// Different ages, so letters change one at a time.
		i ? createLetter(position, 0.3, random(0, READING_TIME * 0.7)) : createLetter(position, 0.05, 0)
	);
	type Letter = (typeof letters)[number];

	async function write(letter: Letter) {
		if (letter.wish) waiting.push(letter.wish);
		const wish = waiting.shift()!;
		letter.wish = wish;
		letter.shown = 0;
		letter.mesh.visible = false;
		const { texture, aspect } = await drawPaper(wish.text);
		if (disposed || letter.wish !== wish) return texture.dispose();
		letter.mesh.material.map?.dispose();
		letter.mesh.material.map = texture;
		letter.mesh.material.needsUpdate = true;
		letter.aspect = aspect;
		letter.mesh.visible = true;
	}
	letters.forEach((letter) => void write(letter));

	/** A spot the visitor is looking at, with as little as possible in front of it or near it. */
	function spotAhead() {
		const things = spots();
		// Where the camera will be once it stops gliding.
		const eye = camera.position.clone().addScaledVector(heading, Math.max(0, speed) / GLIDE);
		const height = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * ARRIVAL_DISTANCE;
		const width = height * camera.aspect;
		const line = new THREE.Line3(eye);
		const nearest = new THREE.Vector3();
		let best = new THREE.Vector3();
		let bestGap = -1;
		for (let i = 0; i < 30; i++) {
			const spot = new THREE.Vector3(
				random(-1, 1) * Math.max(0, width * 0.7 - setup.paper / 2),
				random(-0.45, 0.45) * height,
				-ARRIVAL_DISTANCE
			)
				.applyQuaternion(camera.quaternion)
				.add(eye);
			line.end = spot;
			const gap = Math.min(
				99,
				...things.map((thing) => line.closestPointToPoint(thing, true, nearest).distanceTo(thing))
			);
			if (gap > bestGap) [best, bestGap] = [spot, gap];
		}
		return best;
	}

	/** Shows a letter that was just written, in front of the visitor wherever they are. */
	function add(wish: Wish) {
		const spot = spotAhead();
		let letter: Letter;
		if (letters.length < setup.letters) {
			letter = createLetter(spot, 0.05, 0);
			letters.push(letter);
		} else {
			// Full: the letter farthest away makes room, and its wish returns later.
			const distance = (other: Letter) => other.position.distanceTo(camera.position);
			letter = letters
				.slice(ownTime > 0 ? 1 : 0)
				.reduce((a, b) => (distance(b) > distance(a) ? b : a));
			letter.position.copy(spot);
			letter.velocity.setLength(0.05);
			letter.age = 0;
		}
		letter.held = ARRIVAL_TIME;
		waiting.unshift(wish);
		void write(letter);
	}

	const sway = new THREE.Quaternion();
	const tilt = new THREE.Euler();
	function placeLetters(time: number, delta: number) {
		fly(
			letters,
			toys.map((toy) => toy.place),
			setup.clearance,
			time,
			delta
		);
		if (ownTime > 0 && letters[0]) {
			// Hold the visitor's own letter in front of them until they look around.
			const [own] = letters;
			own.position.set(0, 0, -OWN_DISTANCE).applyMatrix4(camera.matrixWorld);
			own.velocity.set(0, 0, 0);
			own.age = 0;
			if (own.shown === 1) ownTime -= delta;
		}
		for (const letter of letters) {
			const { mesh } = letter;
			if (letter.held > 0) {
				letter.held -= delta;
				letter.velocity.set(0, 0, 0); // the others make way
			}
			// A letter left behind comes back ahead, with the next wish if there is one.
			if (recycle(letter.position, bubble, spots(letter.position)) && waiting.length > 0) {
				letter.age = 0;
				void write(letter);
			}
			if (!mesh.visible) continue;
			letter.age += delta;
			const leaving = waiting.length > 0 && letter.age > READING_TIME;
			letter.shown = THREE.MathUtils.clamp(
				letter.shown + (leaving ? -delta : delta) / FADE_TIME,
				0,
				1
			);
			if (leaving && letter.shown === 0) {
				letter.age = 0;
				void write(letter);
				continue;
			}

			mesh.position.copy(letter.position);
			stepAside(mesh.position);
			// Always turned to the viewer, with a little flutter, so it can be read from any side.
			const t = time + letter.phase;
			tilt.set(Math.sin(t * 0.6) * 0.14, Math.sin(t * 0.42) * 0.32, Math.sin(t * 0.35) * 0.16);
			mesh.quaternion.copy(camera.quaternion).multiply(sway.setFromEuler(tilt));
			const size = Math.max(
				0.0001,
				setup.paper * ease(letter.shown) * emergence(letter.position, bubble)
			);
			mesh.scale.set(size, size * letter.aspect, size);
		}
	}

	/** Everything a recycled toy or letter should keep away from. */
	const spots = (except?: THREE.Vector3) =>
		[...toys.map((toy) => toy.home), ...letters.map((letter) => letter.position)].filter(
			(spot) => spot !== except
		);

	const away = new THREE.Vector3();
	function stepAside(position: THREE.Vector3) {
		away.subVectors(position, camera.position);
		const distance = away.length();
		if (distance < PERSONAL_SPACE && distance > 0)
			position.addScaledVector(away, (PERSONAL_SPACE - distance) / distance);
	}

	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	/** Points the raycaster from the camera through a spot on the screen. */
	function aim(clientX: number, clientY: number) {
		const box = canvas.getBoundingClientRect();
		pointer.set(
			((clientX - box.left) / box.width) * 2 - 1,
			1 - ((clientY - box.top) / box.height) * 2
		);
		raycaster.setFromCamera(pointer, camera);
	}

	// ---- Flying ----
	// Scrolling or pinching pushes the camera towards the pointer; then it glides to a stop.
	const heading = new THREE.Vector3(0, 0, -1);
	let speed = 0;
	function pushTowards(clientX: number, clientY: number, amount: number) {
		aim(clientX, clientY);
		heading.copy(raycaster.ray.direction);
		speed = THREE.MathUtils.clamp(speed + amount, -MAX_FLIGHT, MAX_FLIGHT);
		explore();
		rest();
	}
	canvas.addEventListener(
		'wheel',
		(event) => {
			event.preventDefault();
			// Mice may report lines instead of pixels; a trackpad pinch reports tiny steps with ctrlKey.
			const pixels = event.deltaY * (event.deltaMode === 1 ? 30 : 1) * (event.ctrlKey ? 8 : 1);
			pushTowards(event.clientX, event.clientY, -pixels * 0.045);
		},
		{ passive: false }
	);

	const fingers = new Map<number, { x: number; y: number }>();
	const spread = () => {
		const [a, b] = [...fingers.values()];
		return Math.hypot(a.x - b.x, a.y - b.y);
	};
	canvas.addEventListener('pointerdown', (event) => {
		if (event.pointerType === 'touch')
			fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
	});
	canvas.addEventListener('pointermove', (event) => {
		const finger = fingers.get(event.pointerId);
		if (!finger) return;
		const before = fingers.size === 2 ? spread() : 0;
		finger.x = event.clientX;
		finger.y = event.clientY;
		if (fingers.size !== 2) return;
		const [a, b] = [...fingers.values()];
		pushTowards((a.x + b.x) / 2, (a.y + b.y) / 2, (spread() - before) * 0.12);
	});
	const lift = (event: PointerEvent) => fingers.delete(event.pointerId);
	canvas.addEventListener('pointerup', lift);
	canvas.addEventListener('pointercancel', lift);

	function moveCamera(delta: number) {
		controls.update(delta);
		if (Math.abs(speed) < 0.01) return;
		// Camera and centre travel together, so there is always as much space ahead as before.
		camera.position.addScaledVector(heading, speed * delta);
		controls.target.addScaledVector(heading, speed * delta);
		speed *= Math.exp(-GLIDE * delta);
	}

	// ---- Opening a letter ----
	function letterAt(event: MouseEvent) {
		aim(event.clientX, event.clientY);
		const hit = raycaster.intersectObjects(
			letters.filter((letter) => letter.mesh.visible).map((letter) => letter.mesh)
		)[0];
		return letters.find((letter) => letter.mesh === hit?.object)?.wish;
	}
	const pressed = new THREE.Vector2();
	canvas.addEventListener('pointerdown', (event) => {
		pressed.set(event.clientX, event.clientY);
	});
	canvas.addEventListener('click', (event) => {
		// Dragging to look around also ends in a click.
		if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 6) return;
		const wish = letterAt(event);
		if (wish) options.onopen(wish);
	});
	canvas.addEventListener('pointermove', (event) => {
		canvas.style.cursor = event.buttons ? 'grabbing' : letterAt(event) ? 'pointer' : 'grab';
	});

	// ---- Drawing ----
	const observer = new ResizeObserver(() => {
		const { clientWidth: width, clientHeight: height } = element;
		if (!width || !height) return;
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		renderer.setSize(width, height, false);
		space.resize(canvas.height, camera.fov);
		renderer.render(scene, camera);
	});
	observer.observe(element);

	let time = 0;
	let last = 0;
	renderer.setAnimationLoop((now) => {
		// A hidden tab stops the loop; the cap avoids a jump when it returns.
		const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
		last = now;
		time += delta;
		moveCamera(delta);
		space.update(time, camera);
		placeToys(time, delta);
		placeLetters(time, delta);
		renderer.render(scene, camera);
	});

	function remove() {
		disposed = true;
		clearTimeout(idle);
		renderer.setAnimationLoop(null);
		observer.disconnect();
		controls.dispose();
		free(scene);
		environment.dispose();
		renderer.dispose();
		// Browsers allow only a few live 3D contexts; do not wait for garbage collection.
		renderer.forceContextLoss();
		canvas.remove();
	}

	return { add, remove };
}

function free(root: THREE.Object3D) {
	root.traverse((object) => {
		if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return;
		object.geometry.dispose();
		for (const value of Object.values(object.material))
			if (value instanceof THREE.Texture) value.dispose();
		object.material.dispose();
	});
}
