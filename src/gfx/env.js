import * as THREE from 'three';
import { canvasTexture } from './textures.js';

// A softbox: an emissive card whose light falls off toward its edges, as a real diffuser does.
function softbox(w, h, intensity, tint = [1, 1, 1], edge = 0.35) {
  const map = canvasTexture(256, 256, (c, W, H) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#000');
    g.addColorStop(edge, '#fff');
    g.addColorStop(1 - edge, '#fff');
    g.addColorStop(1, '#000');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const v = c.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, 'rgba(0,0,0,1)');
    v.addColorStop(edge * 0.6, 'rgba(0,0,0,0)');
    v.addColorStop(1 - edge * 0.6, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
  });
  const m = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false });
  m.color.setRGB(tint[0] * intensity, tint[1] * intensity, tint[2] * intensity);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

function place(mesh, pos, scene) {
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.lookAt(0, 0, 0);
  scene.add(mesh);
  return mesh;
}

// Night studio: a dark room with tall strip lights that draw long highlights down chrome and steel.
export function nightStudio(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.background = new THREE.Color(0.012, 0.012, 0.014);
  place(softbox(5.5, 16, 5.2, [0.93, 0.96, 1.0], 0.46), [-9, 1.5, 6.5], s); // key, camera left: a broad band down every rod
  place(softbox(3.2, 16, 1.7, [1.0, 0.97, 0.94], 0.46), [9, 2, 4.5], s); // fill, camera right
  place(softbox(14, 9, 0.9, [0.95, 0.97, 1.0], 0.42), [0, 10, 2.5], s); // overhead: soft sheen on top faces
  place(softbox(1.4, 14, 5.0, [1, 1, 1], 0.45), [-5.5, 2, -9], s); // rim, behind left
  place(softbox(1.4, 14, 3.6, [1, 1, 1], 0.45), [6.5, 2, -8.5], s); // rim, behind right
  place(softbox(18, 5, 0.35, [1, 1, 1], 0.3), [0, -8, 5], s); // faint floor bounce
  place(softbox(9, 9, 0.42, [0.96, 0.98, 1], 0.5), [7.5, -3.5, 9], s); // low front card: a slow gradient across the plate faces
  const tex = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  return tex;
}

// Day studio: a bright white sweep with a large overhead source, for the kit on a light surface.
export function dayStudio(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.background = new THREE.Color(0.55, 0.56, 0.58);
  place(softbox(16, 12, 5.5, [1, 0.99, 0.97], 0.3), [0, 11, 2], s);
  place(softbox(6, 14, 3.2, [0.96, 0.98, 1], 0.35), [-10, 3, 4], s);
  place(softbox(5, 14, 2.2, [1, 0.98, 0.95], 0.35), [10, 3, 2], s);
  place(softbox(20, 4, 1.0, [1, 1, 1], 0.2), [0, -9, 0], s);
  place(softbox(3, 10, 0.02, [1, 1, 1], 0.3), [3, 2, 10], s); // a dark card for contrast in reflections
  const tex = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return tex;
}
