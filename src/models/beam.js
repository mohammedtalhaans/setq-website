import * as THREE from 'three';

// The line of infrared light: a hot core, a soft sheath, and dust that only shows where the light passes.
export function buildBeam() {
  const length = 1;
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0055, length, 10, 1, true).translate(0, 0.5, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 1.6, 0.9), toneMapped: false }),
  );
  group.add(core);

  const sheathMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(1.0, 0.1, 0.05) }, uPower: { value: 0.5 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uPower; varying vec3 vN; varying vec3 vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 3.0) * uPower; gl_FragColor = vec4(uColor * a, a); }`,
  });
  const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, length, 20, 1, true).translate(0, 0.5, 0), sheathMat);
  group.add(sheath);

  // Glow where the light leaves the window.
  const flareTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,220,200,1)');
    g.addColorStop(0.12, 'rgba(255,70,40,0.85)');
    g.addColorStop(0.4, 'rgba(255,30,10,0.18)');
    g.addColorStop(1, 'rgba(255,20,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  flare.material.color.setRGB(2, 2, 2);
  flare.scale.set(0.2, 0.2, 1);
  flare.position.y = 0.004;
  group.add(flare);

  // Dust motes, lit only near the line.
  const N = 420;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  let a = 1234567;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const rad = Math.pow(r(), 1.6) * 0.5;
    const th = r() * Math.PI * 2;
    pos[i * 3] = Math.cos(th) * rad;
    pos[i * 3 + 1] = r() * 14;
    pos[i * 3 + 2] = Math.sin(th) * rad;
    seed[i] = r();
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const dust = new THREE.Points(
    dg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uScale: { value: 900 }, uGain: { value: 1 } },
      vertexShader: `attribute float aSeed; uniform float uTime; uniform float uScale; varying float vA;
        void main(){ vec3 p = position; float t = uTime * (0.02 + aSeed * 0.04);
          p.y = mod(p.y + t, 14.0); p.x += sin(uTime * 0.21 + aSeed * 40.0) * 0.03; p.z += cos(uTime * 0.17 + aSeed * 31.0) * 0.03;
          float d = length(p.xz); vA = exp(-d * d * 90.0) * (0.35 + 0.65 * aSeed);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (0.006 + aSeed * 0.012) * uScale / -mv.z; }`,
      fragmentShader: `uniform float uGain; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float m = smoothstep(0.5, 0.0, length(c)); gl_FragColor = vec4(vec3(2.4, 0.35, 0.2) * m * vA * uGain, m * vA * uGain); }`,
    }),
  );
  dust.frustumCulled = false;
  group.add(dust);

  // The light it throws on nearby metal.
  const glow = new THREE.PointLight(0xff2a14, 1.8, 3.2, 2);
  glow.position.y = 0.5;
  group.add(glow);

  // The spot where the light lands.
  const spot = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  spot.material.color.setRGB(2.5, 2.5, 2.5);
  spot.scale.set(0.3, 0.3, 1);
  group.add(spot);

  let power = 1;
  return {
    group,
    spot,
    setLength(len) {
      core.scale.y = sheath.scale.y = Math.max(0.0001, len);
      spot.position.y = len - 0.01;
    },
    core,
    sheath,
    flare,
    dust,
    glow,
    setPower(p) {
      power = p;
      core.visible = sheath.visible = flare.visible = dust.visible = spot.visible = p > 0.001;
      spot.material.opacity = p;
      core.scale.x = core.scale.z = 0.2 + 0.8 * p;
      sheathMat.uniforms.uPower.value = 0.5 * p;
      flare.material.opacity = p;
      dust.material.uniforms.uGain.value = p;
      glow.intensity = 1.8 * p;
    },
    tick(t, pxScale) {
      dust.material.uniforms.uTime.value = t;
      dust.material.uniforms.uScale.value = pxScale;
    },
  };
}
