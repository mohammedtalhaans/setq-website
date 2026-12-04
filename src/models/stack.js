import * as THREE from 'three';
import { surfaces, canvasTexture } from '../gfx/textures.js';

// One unit is 10 cm. A selectorised plate is about 300 x 105 x 25 mm.
export const S = {
  W: 3.0,
  D: 1.05,
  T: 0.25,
  GAP: 0.012,
  HEAD_T: 0.34,
  ROD_X: 1.1,
  ROD_R: 0.095,
  STEM_R: 0.12,
  PLATES: 15,
  TOP: 15.4, // underside of the tower cap, where the light lands
};
S.PITCH = S.T + S.GAP;

function roundedRect(w, d, r) {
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

function hole(shape, x, y, r) {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, Math.PI * 2, true);
  shape.holes.push(p);
}

// A slab extruded upward with a small machined bevel, so every edge catches a highlight.
export function slab(shape, height, bevel = 0.014, curve = 24, bevelSeg = 3) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0005, height - 2 * bevel),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: bevelSeg,
    curveSegments: curve,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return g;
}

function plateGeometry(T) {
  const s = roundedRect(S.W, S.D, 0.09);
  hole(s, -S.ROD_X, 0, S.ROD_R + 0.035);
  hole(s, S.ROD_X, 0, S.ROD_R + 0.035);
  hole(s, 0, 0, S.STEM_R + 0.03);
  return slab(s, T, 0.02, 28, 4);
}

function numberLabel(text) {
  return canvasTexture(256, 128, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(232,234,238,0.94)';
    c.font = '500 78px "Geist Mono", ui-monospace, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, W / 2, H / 2 + 6);
  });
}

export function buildStack({ lifted = 5 } = {}) {
  const lib = surfaces();
  const group = new THREE.Group();
  const lift = new THREE.Group();
  group.add(lift);

  // Blackened steel: dark, satin, slightly metallic so it carries the studio lights.
  const plateMat = new THREE.MeshPhysicalMaterial({
    color: 0x17181b,
    metalness: 0.82,
    roughness: 0.44,
    normalMap: lib.satin([5, 2], 1.2),
    normalScale: new THREE.Vector2(0.05, 0.05),
    roughnessMap: lib.smudge([3, 2], 0.5, 0.06),
    clearcoat: 0.25,
    clearcoatRoughness: 0.5,
  });
  // Sides carry no grain: a clean bevel gives one unbroken highlight along every edge.
  const sideMat = plateMat.clone();
  sideMat.normalMap = null;
  sideMat.color.set(0x25272c);
  sideMat.metalness = 0.6;
  sideMat.roughness = 0.4;
  // Top faces are a coated, less mirror-like surface, so overhead light reads as a soft sheen.
  plateMat.metalness = 0.35;
  plateMat.roughness = 0.58;
  const headMat = plateMat.clone();
  headMat.color.set(0x16171a);
  const hardware = new THREE.MeshPhysicalMaterial({ color: 0x2c2e33, metalness: 1, roughness: 0.38 });

  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xeef0f3,
    metalness: 1,
    roughness: 0.07,
    roughnessMap: lib.smudge([1, 6], 0.55, 0.2),
  });
  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xb9bcc2,
    metalness: 1,
    roughness: 0.3,
    normalMap: lib.brushed([1, 4], 0.8),
    normalScale: new THREE.Vector2(0.25, 0.25),
  });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.85, metalness: 0 });
  const socket = new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 0.9, metalness: 0.2 });

  const geo = plateGeometry(S.T);
  const headGeo = plateGeometry(S.HEAD_T);
  const socketGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.02, 28);
  socketGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.TorusGeometry(0.062, 0.008, 10, 36);
  const labelGeo = new THREE.PlaneGeometry(0.42, 0.21);

  const jitter = (i) => {
    const a = Math.sin(i * 91.7) * 43758.5;
    return a - Math.floor(a) - 0.5;
  };

  const plates = [];
  for (let k = 0; k < S.PLATES; k++) {
    // k = 0 is the top weight plate.
    const p = new THREE.Group();
    const m = new THREE.Mesh(geo, [plateMat, sideMat]);
    m.castShadow = m.receiveShadow = true;
    p.add(m);
    const front = S.D / 2;
    const so = new THREE.Mesh(socketGeo, socket);
    so.position.set(0, S.T / 2, front - 0.008);
    p.add(so);
    const rim = new THREE.Mesh(rimGeo, steel);
    rim.position.set(0, S.T / 2, front + 0.001);
    p.add(rim);
    const lab = new THREE.Mesh(
      labelGeo,
      new THREE.MeshStandardMaterial({ map: numberLabel(String((k + 1) * 5)), transparent: true, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    lab.position.set(-S.W / 2 + 0.36, S.T / 2, front + 0.002);
    p.add(lab);
    p.position.y = (S.PLATES - 1 - k) * S.PITCH;
    p.position.x = jitter(k) * 0.006;
    p.position.z = jitter(k + 40) * 0.006;
    p.rotation.y = jitter(k + 80) * 0.004;
    (k < lifted ? lift : group).add(p);
    plates.push(p);
  }
  const topY = S.PLATES * S.PITCH; // underside of the head plate

  // Head plate with rod bushings and the cable termination.
  const head = new THREE.Group();
  const hm = new THREE.Mesh(headGeo, [headMat, sideMat]);
  hm.castShadow = hm.receiveShadow = true;
  head.add(hm);
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(S.ROD_R + 0.06, S.ROD_R + 0.07, 0.1, 40), rubber);
    b.position.set(sx * S.ROD_X, S.HEAD_T + 0.05, 0);
    b.castShadow = true;
    head.add(b);
    const c = new THREE.Mesh(new THREE.TorusGeometry(S.ROD_R + 0.045, 0.012, 10, 40), steel);
    c.rotation.x = Math.PI / 2;
    c.position.set(sx * S.ROD_X, S.HEAD_T + 0.1, 0);
    head.add(c);
  }
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 6), hardware);
  nut.position.set(0, S.HEAD_T + 0.05, 0);
  nut.castShadow = true;
  head.add(nut);
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.016, 40), hardware);
  washer.position.set(0, S.HEAD_T + 0.008, 0);
  head.add(washer);
  const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 28), chrome);
  stud.position.set(0, S.HEAD_T + 0.22, 0);
  stud.castShadow = true;
  head.add(stud);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.07, 0.3, 28), steel);
  ferrule.position.set(0, S.HEAD_T + 0.52, 0);
  ferrule.castShadow = true;
  head.add(ferrule);
  const cableGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 16);
  cableGeo.translate(0, 0.5, 0);
  const cable = new THREE.Mesh(
    cableGeo,
    new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: 0.32, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
  );
  cable.position.set(0, S.HEAD_T + 0.6, 0);
  head.add(cable);
  head.position.y = topY;
  lift.add(head);

  // Selector stem: hangs from the head plate through every plate, seen only when the stack is raised.
  const stemTex = canvasTexture(64, 512, (c, W, H) => {
    c.fillStyle = '#9a9da3';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) {
      const y = (i + 0.5) * (H / 16);
      c.fillStyle = '#050506';
      c.beginPath();
      c.ellipse(W / 2, y, 9, 9, 0, 0, Math.PI * 2);
      c.fill();
    }
  });
  stemTex.wrapS = THREE.RepeatWrapping;
  stemTex.repeat.set(2, 1);
  const stemLen = S.PLATES * S.PITCH + 0.2;
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(S.STEM_R, S.STEM_R, stemLen, 32),
    new THREE.MeshPhysicalMaterial({ map: stemTex, metalness: 1, roughness: 0.28 }),
  );
  stem.position.y = topY - stemLen / 2;
  stem.castShadow = true;
  lift.add(stem);

  // Selector pin, with the red ring that is also the SetQ mark.
  const pin = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.5, 24), chrome);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.1;
  pin.add(shaft);
  const knurl = canvasTexture(64, 64, (c, W, H) => {
    c.fillStyle = '#808080';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? '#5a5a5a' : '#a8a8a8';
      c.fillRect(i * 4, 0, 4, H);
    }
  }, { srgb: false, repeat: [6, 1] });
  const knob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.26, 48),
    new THREE.MeshPhysicalMaterial({ color: 0x101113, metalness: 0.9, roughness: 0.42, bumpMap: knurl, bumpScale: 1.6 }),
  );
  knob.rotation.x = Math.PI / 2;
  knob.position.z = 0.29;
  knob.castShadow = true;
  pin.add(knob);
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.119, 0.119, 0.034, 48),
    new THREE.MeshStandardMaterial({ color: 0xff2a18, emissive: 0xff2a18, emissiveIntensity: 1.5, roughness: 0.35, metalness: 0.2 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.z = 0.2;
  pin.add(ring);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.03, 48), chrome);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.435;
  pin.add(cap);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.1, 48), chrome);
  face.position.z = 0.4505;
  pin.add(face);
  const pinPlate = plates[lifted - 1];
  pin.position.set(pinPlate.position.x, pinPlate.position.y + S.T / 2, S.D / 2 + 0.02);
  lift.add(pin);

  // Guide rods run the full height of the machine.
  for (const sx of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(S.ROD_R, S.ROD_R, S.TOP + 0.6, 48, 1), chrome);
    rod.position.set(sx * S.ROD_X, (S.TOP + 0.6) / 2 - 0.3, 0);
    rod.castShadow = true;
    rod.receiveShadow = true;
    group.add(rod);
  }

  // The machine around it: uprights and a perforated shroud, kept dark so the stack carries the frame.
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c0d0f,
    metalness: 0.6,
    roughness: 0.5,
    normalMap: lib.satin([4, 14], 1.2),
    normalScale: new THREE.Vector2(0.2, 0.2),
  });
  const perf = canvasTexture(128, 128, (c, W, H) => {
    c.fillStyle = '#17181b';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#000';
    for (const [x, y] of [[32, 32], [96, 96]]) {
      c.beginPath();
      c.arc(x, y, 17, 0, Math.PI * 2);
      c.fill();
    }
    for (const [x, y] of [[96, 32], [32, 96]]) {
      c.beginPath();
      c.arc(x, y, 17, 0, Math.PI * 2);
      c.fill();
    }
  }, { repeat: [16, 58] });
  const shroud = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, S.TOP + 1),
    new THREE.MeshPhysicalMaterial({ map: perf, metalness: 0.7, roughness: 0.46, color: 0x8a8d93 }),
  );
  shroud.position.set(0, (S.TOP + 1) / 2 - 0.6, -1.05);
  shroud.receiveShadow = true;
  group.add(shroud);
  for (const sx of [-1, 1]) {
    const up = new THREE.Mesh(new THREE.BoxGeometry(0.5, S.TOP + 1, 0.9), frameMat);
    up.position.set(sx * 2.45, (S.TOP + 1) / 2 - 0.6, -0.62);
    up.receiveShadow = true;
    group.add(up);
  }
  // Seat for the resting stack.
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.5, 1.9), frameMat);
  base.position.set(0, -0.4, -0.3);
  base.receiveShadow = true;
  group.add(base);
  for (const sx of [-1, 1]) {
    const bump = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.15, 32), rubber);
    bump.position.set(sx * 0.7, -0.075, 0);
    group.add(bump);
  }

  // Tower cap: houses the pulley and gives the light a surface to land on.
  const capBox = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.3, 2.0), frameMat);
  capBox.position.set(0, S.TOP + 0.65, -0.3);
  capBox.castShadow = true;
  group.add(capBox);
  const back = new THREE.Mesh(new THREE.BoxGeometry(5.4, S.TOP + 1, 0.12), frameMat);
  back.position.set(0, (S.TOP + 1) / 2 - 0.6, -1.14);
  group.add(back);

  const restY = topY + S.HEAD_T + 0.6;
  cable.scale.y = S.TOP - restY;

  return {
    group,
    lift,
    head,
    plates,
    pin,
    headTop: topY + S.HEAD_T,
    liftedTravel: lifted,
    materials: { plateMat, headMat, chrome, steel, frameMat },
    setLift(y) {
      lift.position.y = y;
      cable.scale.y = Math.max(0.05, S.TOP - restY - y);
    },
  };
}
