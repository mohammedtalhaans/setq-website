import * as THREE from 'three';

// Small deterministic generator so every load draws the same surfaces.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tileable value noise: a sum of smooth random grids.
export function heightField(n, layers, seed = 1) {
  const h = new Float32Array(n * n);
  const r = rng(seed);
  for (const { cells, amp, sx = 1, sy = 1 } of layers) {
    const cx = Math.max(1, Math.round(cells * sx));
    const cy = Math.max(1, Math.round(cells * sy));
    const g = new Float32Array(cx * cy);
    for (let i = 0; i < g.length; i++) g[i] = r() * 2 - 1;
    for (let y = 0; y < n; y++) {
      const fy = (y / n) * cy;
      const y0 = Math.floor(fy) % cy;
      const y1 = (y0 + 1) % cy;
      let ty = fy - Math.floor(fy);
      ty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * cx;
        const x0 = Math.floor(fx) % cx;
        const x1 = (x0 + 1) % cx;
        let tx = fx - Math.floor(fx);
        tx = tx * tx * (3 - 2 * tx);
        const a = g[y0 * cx + x0] * (1 - tx) + g[y0 * cx + x1] * tx;
        const b = g[y1 * cx + x0] * (1 - tx) + g[y1 * cx + x1] * tx;
        h[y * n + x] += (a * (1 - ty) + b * ty) * amp;
      }
    }
  }
  return h;
}

function finish(tex, repeat) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function normalFromHeight(h, n, strength = 1, repeat = [1, 1]) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const l = h[y * n + ((x - 1 + n) % n)];
      const r = h[y * n + ((x + 1) % n)];
      const u = h[((y - 1 + n) % n) * n + x];
      const b = h[((y + 1) % n) * n + x];
      let nx = (l - r) * strength;
      let ny = (u - b) * strength;
      const inv = 1 / Math.hypot(nx, ny, 1);
      nx *= inv;
      ny *= inv;
      const i = (y * n + x) * 4;
      d[i] = (nx * 0.5 + 0.5) * 255;
      d[i + 1] = (ny * 0.5 + 0.5) * 255;
      d[i + 2] = inv * 0.5 * 255 + 127.5;
      d[i + 3] = 255;
    }
  }
  return finish(new THREE.DataTexture(d, n, n, THREE.RGBAFormat), repeat);
}

// A grey map from a height field, for roughness variation.
export function greyFromHeight(h, n, base = 0.5, amount = 0.2, repeat = [1, 1]) {
  const d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const v = Math.max(0, Math.min(1, base + h[i] * amount)) * 255;
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
    d[i * 4 + 3] = 255;
  }
  return finish(new THREE.DataTexture(d, n, n, THREE.RGBAFormat), repeat);
}

export function canvasTexture(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// Shared surface library. Each height field is computed once, each map once per strength, and a
// request that differs only in its repeat gets a clone that shares the same pixels on the GPU.
let lib = null;
export function surfaces() {
  if (lib) return lib;
  const n = 256;
  const fields = {};
  const maps = {};
  const field = (name, layers, seed) => fields[name] ?? (fields[name] = heightField(n, layers, seed));
  const share = (key, make, rep) => {
    const base = maps[key] ?? (maps[key] = make());
    const t = base.clone();
    t.repeat.set(rep[0], rep[1]);
    return t;
  };
  const SATIN = [{ cells: 96, amp: 0.5 }, { cells: 40, amp: 0.35 }, { cells: 12, amp: 0.25 }];
  const BEAD = [{ cells: 128, amp: 0.6 }, { cells: 64, amp: 0.3 }];
  const BRUSHED = [{ cells: 128, amp: 0.55, sx: 1, sy: 0.03 }, { cells: 64, amp: 0.3, sx: 1, sy: 0.02 }];
  const SMUDGE = [{ cells: 5, amp: 0.6 }, { cells: 11, amp: 0.3 }, { cells: 40, amp: 0.12 }];
  lib = {
    // Fine orange-peel of a satin coating.
    satin: (rep = [6, 6], s = 1.6) => share(`satin:${s}`, () => normalFromHeight(field('satin', SATIN, 11), n, s), rep),
    // Bead-blasted anodised aluminium.
    bead: (rep = [4, 4], s = 1.1) => share(`bead:${s}`, () => normalFromHeight(field('bead', BEAD, 23), n, s), rep),
    // Long faint streaks of drawn or brushed steel.
    brushed: (rep = [1, 1], s = 1.0) => share(`brushed:${s}`, () => normalFromHeight(field('brushed', BRUSHED, 37), n, s), rep),
    // Slow variation in gloss, like handling marks.
    smudge: (rep = [1, 1], base = 0.5, amt = 0.25) => share(`smudge:${base}:${amt}`, () => greyFromHeight(field('smudge', SMUDGE, 53), n, base, amt), rep),
  };
  return lib;
}
