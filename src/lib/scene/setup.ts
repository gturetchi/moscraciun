import { Vector3 } from 'three';

// Toys and letters only exist inside a bubble that travels with the camera.
// `toys` counts ornaments and sweets together.
// `reach`: its half-size sideways, up and forward. `distance`: from the camera to its middle.
// `clearance`: how far letters stay from toys.
export const DESKTOP = {
	reach: new Vector3(13, 8.5, 15),
	distance: 12.5,
	toys: 24,
	toySize: 1,
	letters: 34,
	particles: 1600,
	paper: 1.7,
	clearance: 2.5
};
export const PHONE = {
	reach: new Vector3(5.5, 8, 13),
	distance: 11,
	toys: 14,
	toySize: 0.8,
	letters: 20,
	particles: 800,
	paper: 1.5,
	clearance: 2.1
};
