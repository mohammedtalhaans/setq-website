import * as THREE from 'three';
import { surfaces, canvasTexture as drawTexture } from '../gfx/textures.js';
import { slab as makeSlab } from './stack.js';

// Every sensor is identical, so its extruded bodies and drawn maps are made for the first one and
// reused by the rest. Builds are deterministic: the nth request is always for the same thing.
const made = { list: [], i: 0 };
const once = (make) => {
  const i = made.i++;
  return made.list[i] ?? (made.list[i] = make());
};
const slab = (...a) => once(() => makeSlab(...a));
const canvasTexture = (...a) => once(() => drawTexture(...a));

// The sensor: 58 x 36 x 14 mm. One unit is 10 cm.
export const B = { L: 0.58, W: 0.36, H: 0.14 };

function rr(w, d, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + d - r);
  s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + d);
  s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
function rrPath(w, d, r, cx = 0, cy = 0) {
  const p = new THREE.Path();
  const x = cx - w / 2;
  const y = cy - d / 2;
  p.moveTo(x + r, y);
  p.absarc(x + r, y + r, r, Math.PI * 1.5, Math.PI, true);
  p.lineTo(x, y + d - r);
  p.absarc(x + r, y + d - r, r, Math.PI, Math.PI / 2, true);
  p.lineTo(x + w - r, y + d);
  p.absarc(x + w - r, y + d - r, r, Math.PI / 2, 0, true);
  p.lineTo(x + w, y + r);
  p.absarc(x + w - r, y + r, r, 0, -Math.PI / 2, true);
  p.lineTo(x + r, y);
  return p;
}

// Lay a texture flat across the top of a slab, so a print reads the right way up from above.
function planarUV(geo, w, d) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (-pos.getZ(i) + d / 2) / d);
  return geo;
}

const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
};

export function buildSensor() {
  made.i = 0;
  const lib = surfaces();
  const group = new THREE.Group();

  const alu = new THREE.MeshPhysicalMaterial({
    color: 0x8b8e95,
    metalness: 1,
    roughness: 0.36,
    normalMap: lib.bead([10, 6], 1.0),
    normalScale: new THREE.Vector2(0.16, 0.16),
  });
  const polymer = new THREE.MeshPhysicalMaterial({ color: 0x0d0e10, metalness: 0, roughness: 0.62, normalMap: lib.satin([8, 5], 1.0), normalScale: new THREE.Vector2(0.15, 0.15) });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x070708, roughness: 0.9 });

  // Window print: the two optical apertures and the mark sit under black glass.
  const glassMap = canvasTexture(1024, 512, (c, W, H) => {
    c.fillStyle = '#030304';
    c.fillRect(0, 0, W, H);
    const ap = (x, y, r, inner) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, inner);
      g.addColorStop(0.55, '#12080a');
      g.addColorStop(0.8, '#1c1d21');
      g.addColorStop(0.86, '#3a3c42');
      g.addColorStop(1, '#030304');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };
    ap(W * 0.5, H * 0.5, 74, '#5a0d08');
    ap(W * 0.5 + 190, H * 0.5, 52, '#1a0606');
    c.fillStyle = 'rgba(150,154,162,0.5)';
    c.font = '600 54px "Hanken Grotesk", sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('SetQ', W * 0.115, H * 0.5 + 3);
  });
  const glass = new THREE.MeshPhysicalMaterial({
    map: glassMap,
    metalness: 0,
    roughness: 0.035,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    ior: 1.52,
    reflectivity: 0.6,
    roughnessMap: lib.smudge([1, 1], 0.3, 0.25),
  });

  const parts = {};
  const R = 0.085;

  // Mount: a thin magnetic pad that grips the plate.
  parts.mount = new THREE.Group();
  const pad = new THREE.Mesh(slab(rr(B.L - 0.03, B.W - 0.03, R - 0.012), 0.012, 0.003, 20, 2), rubber);
  pad.castShadow = true;
  parts.mount.add(pad);

  // Base shell.
  parts.base = new THREE.Group();
  const baseShell = new THREE.Mesh(slab(rr(B.L, B.W, R), 0.046, 0.006, 24, 3), polymer);
  baseShell.castShadow = baseShell.receiveShadow = true;
  parts.base.add(baseShell);
  parts.base.position.y = 0.012;

  // Battery.
  parts.battery = new THREE.Group();
  const cellMap = canvasTexture(512, 320, (c, W, H) => {
    c.fillStyle = '#b5b8be';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#17181b';
    c.fillRect(26, 26, W - 52, H - 52);
    c.fillStyle = '#d7d9dd';
    c.font = '500 28px "Geist Mono", monospace';
    c.fillText('Li-ion polymer  3.8 V', 52, 92);
    c.font = '400 21px "Geist Mono", monospace';
    c.fillStyle = '#8f9299';
    c.fillText('SetQ Heron  /  cell 01  /  six weeks', 52, 140);
    c.fillStyle = '#ff3b2a';
    c.fillRect(52, H - 84, 60, 6);
  });
  const cell = new THREE.Mesh(
    planarUV(slab(rr(0.4, 0.26, 0.022), 0.04, 0.006, 12, 2), 0.4, 0.26),
    [new THREE.MeshPhysicalMaterial({ map: cellMap, metalness: 0.9, roughness: 0.36 }), new THREE.MeshPhysicalMaterial({ color: 0xb5b8be, metalness: 1, roughness: 0.3 })],
  );
  cell.castShadow = true;
  parts.battery.add(cell);
  parts.battery.position.set(-0.05, 0.024, 0);

  // Board.
  parts.pcb = new THREE.Group();
  const pcbMap = canvasTexture(1024, 600, (c, W, H) => {
    c.fillStyle = '#07100d';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(40,78,62,0.9)';
    c.lineWidth = 3;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) {
      let x = 60 + rnd() * (W - 120);
      let y = 50 + rnd() * (H - 100);
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        const d = 30 + rnd() * 120;
        if (k % 2) y += (rnd() > 0.5 ? 1 : -1) * d;
        else x += (rnd() > 0.5 ? 1 : -1) * d;
        c.lineTo(Math.max(30, Math.min(W - 30, x)), Math.max(30, Math.min(H - 30, y)));
      }
      c.stroke();
      c.fillStyle = '#c9a24a';
      c.beginPath();
      c.arc(x, y, 5, 0, 6.3);
      c.fill();
    }
    // Antenna keep-out with a meandered trace.
    c.fillStyle = '#0a1612';
    c.fillRect(W - 210, 40, 170, H - 80);
    c.strokeStyle = '#c9a24a';
    c.lineWidth = 7;
    c.beginPath();
    let ax = W - 190;
    c.moveTo(ax, H - 70);
    for (let i = 0; i < 6; i++) {
      c.lineTo(ax, 70 + (i % 2 ? H - 140 : 0));
      ax += 26;
      c.lineTo(ax, 70 + (i % 2 ? H - 140 : 0));
    }
    c.stroke();
    c.fillStyle = 'rgba(220,224,228,0.7)';
    c.font = '500 17px "Geist Mono", monospace';
    c.fillText('SETQ  /  HERON SENSOR BOARD  /  REV 05', 60, H - 30);
  });
  const board = new THREE.Mesh(
    planarUV(slab(rr(0.52, 0.3, 0.05), 0.012, 0.001, 16, 1), 0.52, 0.3),
    [new THREE.MeshPhysicalMaterial({ map: pcbMap, roughness: 0.42, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.3 }), new THREE.MeshStandardMaterial({ color: 0x0c1410, roughness: 0.6 })],
  );
  board.castShadow = board.receiveShadow = true;
  parts.pcb.add(board);
  const can = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd1, metalness: 1, roughness: 0.26, normalMap: lib.brushed([1, 1], 0.5), normalScale: new THREE.Vector2(0.2, 0.2) });
  const chip = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, metalness: 0, roughness: 0.4, clearcoat: 0.3 });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd4af5a, metalness: 1, roughness: 0.25 });
  const tan = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.5 });
  const top = 0.012;
  parts.pcb.add(box(0.13, 0.022, 0.105, can, 0.085, top, -0.03)); // radio module shield
  // Time-of-flight sensor: a tiny black module with two apertures, directly under the window.
  const tof = box(0.05, 0.012, 0.028, chip, -0.02, top, 0.04);
  parts.pcb.add(tof);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x1a0204, metalness: 0, roughness: 0.05, clearcoat: 1, emissive: 0xff2010, emissiveIntensity: 0.0 });
  const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.002, 20), lensMat);
  l1.position.set(-0.032, top + 0.013, 0.04);
  const l2 = l1.clone();
  l2.position.x = -0.008;
  parts.pcb.add(l1, l2);
  parts.pcb.add(box(0.024, 0.009, 0.024, chip, -0.13, top, 0.045)); // accelerometer
  parts.pcb.add(box(0.03, 0.01, 0.03, chip, -0.13, top, -0.05)); // power management
  parts.pcb.add(box(0.034, 0.008, 0.022, can, -0.06, top, -0.085)); // crystal
  for (let i = 0; i < 14; i++) {
    const a = Math.sin(i * 12.9898) * 43758.5453;
    const b = Math.sin(i * 78.233) * 12543.123;
    const px = -0.2 + (a - Math.floor(a)) * 0.24;
    const pz = -0.1 + (b - Math.floor(b)) * 0.2;
    if (Math.abs(px + 0.02) < 0.05 && Math.abs(pz - 0.04) < 0.03) continue;
    parts.pcb.add(box(0.012, 0.006, 0.006, i % 3 ? tan : chip, px, top, pz));
  }
  // USB-C receptacle at the short edge.
  const usb = new THREE.Mesh(slab(rr(0.075, 0.09, 0.012), 0.032, 0.003, 10, 2), can);
  usb.position.set(0.225, top, 0.09);
  usb.rotation.y = 0;
  parts.pcb.add(usb);
  for (let i = 0; i < 5; i++) parts.pcb.add(box(0.008, 0.002, 0.02, gold, -0.2 + i * 0.02, top, 0.12));
  parts.pcb.position.y = 0.062;

  // Upper shell: one piece of anodised aluminium with a window opening.
  parts.shell = new THREE.Group();
  const shellShape = rr(B.L, B.W, R);
  shellShape.holes.push(rrPath(0.43, 0.23, 0.115));
  const shell = new THREE.Mesh(slab(shellShape, 0.082, 0.015, 28, 5), alu);
  shell.castShadow = shell.receiveShadow = true;
  parts.shell.add(shell);
  // Charging port.
  const portRim = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 28), new THREE.MeshPhysicalMaterial({ color: 0x9a9da3, metalness: 1, roughness: 0.15 }));
  portRim.scale.set(1.6, 0.62, 1);
  portRim.rotation.y = Math.PI / 2;
  portRim.position.set(B.L / 2 + 0.0005, 0.036, 0.0);
  parts.shell.add(portRim);
  const portHole = new THREE.Mesh(new THREE.CircleGeometry(0.03, 28), new THREE.MeshBasicMaterial({ color: 0x010101 }));
  portHole.scale.set(1.6, 0.62, 1);
  portHole.rotation.y = Math.PI / 2;
  portHole.position.set(B.L / 2 + 0.0008, 0.036, 0.0);
  parts.shell.add(portHole);
  // Status light.
  const led = new THREE.Mesh(
    new THREE.CircleGeometry(0.0075, 20),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.5, 0.3), toneMapped: false }),
  );
  led.position.set(-B.L / 2 + 0.08, 0.036, B.W / 2 + 0.0006);
  parts.shell.add(led);
  parts.shell.position.y = 0.058;

  // Window.
  parts.glass = new THREE.Group();
  const paneGeo = planarUV(slab(rr(0.396, 0.196, 0.098), 0.012, 0.003, 28, 2), 0.396, 0.196);
  const pane = new THREE.Mesh(paneGeo, glass);
  pane.receiveShadow = true;
  parts.glass.add(pane);
  // A polished ring frames the window and travels with it.
  const bezelShape = rr(0.424, 0.224, 0.112);
  bezelShape.holes.push(rrPath(0.394, 0.194, 0.097));
  const bezel = new THREE.Mesh(slab(bezelShape, 0.016, 0.004, 32, 3), new THREE.MeshPhysicalMaterial({ color: 0xd9dce1, metalness: 1, roughness: 0.12 }));
  bezel.position.y = -0.002;
  bezel.castShadow = true;
  parts.glass.add(bezel);
  parts.glass.position.y = 0.058 + 0.082 - 0.011;

  group.add(parts.mount, parts.base, parts.battery, parts.pcb, parts.shell, parts.glass);
  const rest = {};
  for (const k in parts) rest[k] = parts[k].position.y;
  parts.battery.visible = false;
  parts.pcb.visible = false;

  // Where the light leaves the window.
  const emitter = new THREE.Object3D();
  emitter.position.set(0, 0.142, 0);
  group.add(emitter);

  const spread = { glass: 0.62, shell: 0.36, pcb: 0.12, battery: -0.1, base: -0.34, mount: -0.52 };
  return {
    group,
    parts,
    emitter,
    led,
    lensMat,
    materials: { alu, glass, polymer },
    // t = 0 assembled, 1 fully apart along the vertical line.
    setExplode(t) {
      const open = t > 0.002;
      parts.battery.visible = open;
      parts.pcb.visible = open;
      for (const k in parts) parts[k].position.y = rest[k] + spread[k] * t;
      lensMat.emissiveIntensity = t * 3;
    },
  };
}
