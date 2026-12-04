import * as THREE from 'three';
import { surfaces, canvasTexture } from '../gfx/textures.js';
import { slab } from './stack.js';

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

// A flat rounded panel standing upright, facing +z. Used for glass and screens.
function panel(w, h, r, mat, seg = 24) {
  const g = new THREE.ShapeGeometry(rr(w, h, r), seg);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  return new THREE.Mesh(g, mat);
}

// Phone: 72 x 150 x 8 mm. Stands upright, screen toward +z.
export function buildPhone(screenTexture) {
  const lib = surfaces();
  const g = new THREE.Group();
  const W = 0.72;
  const H = 1.5;
  const T = 0.08;
  const band = new THREE.MeshPhysicalMaterial({ color: 0x8d8f94, metalness: 1, roughness: 0.3, normalMap: lib.brushed([1, 6], 0.6), normalScale: new THREE.Vector2(0.18, 0.18) });
  const body = new THREE.Mesh(slab(rr(W, H, 0.115), T, 0.012, 32, 4), band);
  body.rotation.x = Math.PI / 2;
  body.position.z = -T / 2;
  body.castShadow = true;
  g.add(body);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x020203, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03 });
  const front = panel(W - 0.022, H - 0.022, 0.105, black);
  front.position.z = T / 2 + 0.0006;
  g.add(front);
  const backGlass = panel(W - 0.022, H - 0.022, 0.105, new THREE.MeshPhysicalMaterial({ color: 0x1d1e21, metalness: 0.2, roughness: 0.42 }));
  backGlass.rotation.y = Math.PI;
  backGlass.position.z = -T / 2 - 0.0006;
  g.add(backGlass);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  screenTexture.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false });
  screenMat.color.setRGB(0.88, 0.88, 0.88);
  const screen = panel(W - 0.058, H - 0.058, 0.09, screenMat, 28);
  screen.position.z = T / 2 + 0.0012;
  g.add(screen);
  // Reflection layer over the lit screen.
  const gloss = panel(W - 0.022, H - 0.022, 0.105, new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.02 }));
  gloss.position.z = T / 2 + 0.0018;
  g.add(gloss);
  const island = panel(0.2, 0.058, 0.029, new THREE.MeshBasicMaterial({ color: 0x000000 }));
  island.position.set(0, H / 2 - 0.085, T / 2 + 0.0024);
  g.add(island);
  for (const [y, len] of [[0.3, 0.2], [0.02, 0.12]]) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.012, len, 0.03), band);
    btn.position.set(W / 2 + 0.004, y, 0);
    g.add(btn);
  }
  return { group: g, screen, screenMat };
}

// Desk display: a 27 inch panel on a single foot.
export function buildDisplay(screenTexture) {
  const lib = surfaces();
  const g = new THREE.Group();
  const W = 6.1;
  const H = 3.6;
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xbfc2c8, metalness: 1, roughness: 0.32, normalMap: lib.bead([12, 8], 0.8), normalScale: new THREE.Vector2(0.12, 0.12) });
  const body = new THREE.Mesh(slab(rr(W, H, 0.12), 0.16, 0.015, 20, 3), alu);
  body.rotation.x = Math.PI / 2;
  body.position.z = -0.08;
  body.castShadow = true;
  g.add(body);
  const bezel = panel(W - 0.03, H - 0.03, 0.105, new THREE.MeshPhysicalMaterial({ color: 0x020203, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03 }));
  bezel.position.z = 0.0808;
  g.add(bezel);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  screenTexture.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false });
  const screen = panel(W - 0.26, H - 0.26, 0.03, screenMat, 8);
  screen.position.z = 0.0816;
  g.add(screen);
  const neck = new THREE.Mesh(slab(rr(1.5, 0.12, 0.05), 2.2, 0.01, 8, 2), alu);
  neck.position.set(0, -H / 2 - 0.9, -0.2);
  neck.castShadow = true;
  g.add(neck);
  const foot = new THREE.Mesh(slab(rr(2.0, 1.6, 0.12), 0.07, 0.012, 16, 3), alu);
  foot.position.set(0, -H / 2 - 0.9, 0.1);
  foot.castShadow = foot.receiveShadow = true;
  g.add(foot);
  return { group: g, screen, screenMat, W, H };
}

// Base: the gateway. A low aluminium puck with a ring of light, the pin's red ring again.
export function buildBase() {
  const lib = surfaces();
  const g = new THREE.Group();
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x8b8e95, metalness: 1, roughness: 0.36, normalMap: lib.bead([12, 12], 1.0), normalScale: new THREE.Vector2(0.16, 0.16) });
  const body = new THREE.Mesh(slab(rr(1.1, 1.1, 0.3), 0.26, 0.045, 36, 6), alu);
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const glassMap = canvasTexture(512, 512, (c, W, H) => {
    c.fillStyle = '#030304';
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(150,154,162,0.5)';
    c.font = '600 40px "Hanken Grotesk", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('SetQ', W / 2, H / 2 + 2);
  });
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 0.012, 64),
    [new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 0.04, clearcoat: 1 }), new THREE.MeshPhysicalMaterial({ map: glassMap, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }), new THREE.MeshPhysicalMaterial({ color: 0x030304 })],
  );
  top.position.y = 0.26;
  g.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.008, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 0.8, 0.5), toneMapped: false }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.263;
  g.add(ring);
  const foot = new THREE.Mesh(slab(rr(1.02, 1.02, 0.27), 0.02, 0.004, 24, 2), new THREE.MeshStandardMaterial({ color: 0x070708, roughness: 0.9 }));
  foot.position.y = -0.018;
  g.add(foot);
  return { group: g, ring };
}
