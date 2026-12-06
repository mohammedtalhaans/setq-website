import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { surfaces, canvasTexture } from '../gfx/textures.js';
import { S } from './stack.js';

// Shared materials for every machine on the floor.
let M = null;
function mats() {
  if (M) return M;
  const lib = surfaces();
  M = {
    frame: new THREE.MeshPhysicalMaterial({ color: 0x23252a, metalness: 0.45, roughness: 0.48, normalMap: lib.satin([3, 12], 1.0), normalScale: new THREE.Vector2(0.15, 0.15) }),
    pad: new THREE.MeshPhysicalMaterial({ color: 0x141416, metalness: 0, roughness: 0.52, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x30323a), normalMap: lib.satin([6, 6], 1.4), normalScale: new THREE.Vector2(0.3, 0.3) }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xeef0f3, metalness: 1, roughness: 0.09 }),
    grip: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.85 }),
    stack: new THREE.MeshPhysicalMaterial({
      metalness: 0.75,
      roughness: 0.45,
      map: canvasTexture(64, 512, (c, W, H) => {
        c.fillStyle = '#2a2c31';
        c.fillRect(0, 0, W, H);
        for (let i = 0; i < 16; i++) {
          c.fillStyle = '#050506';
          c.fillRect(0, i * 32, W, 3);
          c.fillStyle = '#6a6d74';
          c.fillRect(0, i * 32 + 3, W, 1.4);
        }
      }),
    }),
    beam: new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.7, 0.4), toneMapped: false, fog: false }),
  };
  return M;
}

// Twelve machines share three designs, so each distinct shape is built once and reused.
const shapes = new Map();
const shape = (key, make) => shapes.get(key) ?? (shapes.set(key, make()), shapes.get(key));

function tube(points, r, mat, seg = 40) {
  const geo = shape(`tube:${points.join(';')}:${r}:${seg}`, () => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.2);
    return new THREE.TubeGeometry(curve, seg, r, 12, false);
  });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}
function pad(w, h, d, x, y, z, rx = 0) {
  const m = new THREE.Mesh(shape(`pad:${w}:${h}:${d}`, () => new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.32)), mats().pad);
  m.position.set(x, y, z);
  m.rotation.x = rx;
  m.castShadow = true;
  return m;
}
function bar(w, h, d, x, y, z, mat = mats().frame) {
  const m = new THREE.Mesh(shape(`bar:${w}:${h}:${d}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.2)), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// The station a member sits at. It stands behind the tower, so the stack faces the aisle.
export function buildStation(kind = 'press', floorY = -0.65) {
  const m = mats();
  const g = new THREE.Group();
  const f = floorY;
  // Floor rails.
  g.add(bar(0.7, 0.5, 13, -2.3, f + 0.25, -7.2));
  g.add(bar(0.7, 0.5, 13, 2.3, f + 0.25, -7.2));
  g.add(bar(6.6, 0.5, 0.7, 0, f + 0.25, -13.4));
  g.add(bar(6.6, 0.5, 0.7, 0, f + 0.25, -1.4));
  if (kind === 'press') {
    g.add(bar(0.7, 5.2, 0.7, 0, f + 2.9, -8.2));
    g.add(pad(3.6, 0.7, 3.6, 0, f + 4.6, -8.6));
    g.add(pad(3.2, 6.4, 0.7, 0, f + 8.2, -6.7, 0.16));
    g.add(bar(0.6, 10, 0.6, 0, f + 5.4, -5.6));
    for (const sx of [-1, 1]) {
      g.add(tube([[sx * 0.6, f + 10.6, -5.6], [sx * 2.6, f + 10.9, -6.6], [sx * 3.3, f + 9.6, -9.2], [sx * 3.1, f + 8.4, -11.2]], 0.2, m.frame));
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.5, 16), m.grip);
      grip.position.set(sx * 3.1, f + 8.0, -11.3);
      g.add(grip);
    }
  } else if (kind === 'pull') {
    g.add(bar(0.7, 4.4, 0.7, 0, f + 2.4, -9.4));
    g.add(pad(3.4, 0.7, 3.2, 0, f + 4.3, -9.6));
    g.add(pad(4.4, 0.9, 1.1, 0, f + 6.6, -7.9));
    g.add(bar(0.7, 19.5, 0.7, 0, f + 9.9, -3.2));
    g.add(tube([[0, f + 19.4, -3.2], [0, f + 20.6, -5.5], [0, f + 20.4, -9.0]], 0.26, m.frame));
    const b = tube([[-4.2, f + 16.2, -9.2], [-3.2, f + 16.9, -9.0], [0, f + 17.1, -9.0], [3.2, f + 16.9, -9.0], [4.2, f + 16.2, -9.2]], 0.13, m.chrome);
    g.add(b);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 8), m.grip);
    cab.position.set(0, f + 18.7, -9.0);
    g.add(cab);
  } else {
    g.add(bar(0.7, 3.6, 0.7, 0, f + 2.0, -8.4));
    g.add(pad(3.6, 0.7, 4.2, 0, f + 4.0, -8.2));
    g.add(pad(3.2, 5.6, 0.7, 0, f + 7.0, -5.9, 0.3));
    g.add(tube([[-2.2, f + 3.6, -10.4], [-2.4, f + 2.2, -11.6], [-2.2, f + 1.2, -12.2]], 0.2, m.frame));
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.6, 24), m.pad);
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0, f + 1.3, -12.3);
    roll.castShadow = true;
    g.add(roll);
    for (const sx of [-1, 1]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.3, 14), m.grip);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(sx * 2.3, f + 4.9, -8.2);
      g.add(grip);
    }
  }
  return g;
}

// A simpler tower for the other machines on the floor: the same proportions, seen from far away.
export function buildTower(lift = 0, floorY = -0.65) {
  const m = mats();
  const g = new THREE.Group();
  const H = S.TOP + 1;
  for (const sx of [-1, 1]) g.add(bar(0.5, H, 0.9, sx * 2.45, H / 2 - 0.6, -0.62));
  g.add(bar(5.4, H, 0.12, 0, H / 2 - 0.6, -1.14));
  g.add(bar(5.4, 1.3, 2.0, 0, S.TOP + 0.65, -0.3));
  g.add(bar(5.4, 0.5, 1.9, 0, -0.4, -0.3));
  g.add(bar(5.8, Math.abs(floorY) - 0.15 + 0.01, 2.2, 0, floorY / 2 - 0.33, -0.3));
  for (const sx of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(S.ROD_R, S.ROD_R, S.TOP + 0.6, 12), m.chrome);
    rod.position.set(sx * S.ROD_X, (S.TOP + 0.6) / 2 - 0.3, 0);
    g.add(rod);
  }
  const n = S.PLATES;
  const liftN = 5;
  const restH = (n - liftN) * S.PITCH;
  const lower = new THREE.Mesh(new THREE.BoxGeometry(S.W, restH, S.D), m.stack);
  lower.position.y = restH / 2;
  const upH = liftN * S.PITCH + S.HEAD_T;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(S.W, upH, S.D), m.stack);
  upper.position.y = restH + upH / 2 + lift;
  lower.castShadow = upper.castShadow = true;
  g.add(lower, upper);
  const top = restH + upH + lift + 0.14;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), m.beam);
  beam.scale.y = S.TOP - top;
  beam.position.set(-0.56, top + (S.TOP - top) / 2, 0.16);
  g.add(beam);
  return { group: g, upper, beam, restH, upH };
}

export const stationKinds = ['press', 'pull', 'leg'];
