import * as THREE from 'three';
import { buildStack, S } from '../models/stack.js';
import { buildSensor } from '../models/sensor.js';
import { buildBeam } from '../models/beam.js';
import { buildStation, buildTower } from '../models/machine.js';
import { buildPhone, buildDisplay, buildBase } from '../models/devices.js';
import { canvasTexture, surfaces } from '../gfx/textures.js';
import { appScreen, controlScreen } from './screens.js';

export const FLOOR = -0.65;
export const STUDIO_Y = 1000;
export const TRAVEL = 4.12; // 412 mm of lift
export const HEAD_REST = S.PLATES * S.PITCH + S.HEAD_T;
export const SENSOR_AT = new THREE.Vector3(-0.56, HEAD_REST, 0.16);

// One controlled rep over x in [0, 1): a decisive lift, a short hold, a slow lower.
export function repCurve(x) {
  x = x - Math.floor(x);
  if (x < 0.3) return 1 - Math.pow(1 - x / 0.3, 3.2);
  if (x < 0.38) return 1;
  if (x < 0.92) {
    const k = (x - 0.38) / 0.54;
    return 1 - (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  }
  return 0;
}

const COLS = [-20, 0, 20, 40];
const ROWS = [-27, 0, 27];
export const MACHINES = [
  ['Lat pulldown 1', 'pull', 0, 0, 0],
  ['Seated row 1', 'pull', 1, 0, 1],
  ['Shoulder press 1', 'press', 2, 0, 0],
  ['Leg curl 1', 'leg', 3, 0, 0],
  ['Leg extension 1', 'leg', 0, 1, 1],
  ['Chest press 1', 'press', 1, 1, 1],
  ['Lat pulldown 2', 'pull', 2, 1, 0],
  ['Chest press 2', 'press', 3, 1, 1],
  ['Leg press 1', 'leg', 0, 2, 0],
  ['Pec deck 1', 'press', 1, 2, 0],
  ['Triceps press 1', 'pull', 2, 2, 1],
  ['Leg extension 2', 'leg', 3, 2, 0],
].map(([name, kind, c, r, use], i) => ({ name, kind, x: COLS[c], z: ROWS[r], row: r, col: c, use: !!use, hero: c === 1 && r === 1, i }));
export const GRID_CENTRE = new THREE.Vector3(10, 0, -6.5);

// Building everything in one go would freeze the page for a moment. A breath between the large
// parts keeps the loader moving and the page answering.
const breathe = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

export async function buildWorld(stage) {
  const { scene, camera } = stage;
  scene.add(camera);
  const lib = surfaces();

  /* ---------- the gym ---------- */
  const gym = new THREE.Group();
  scene.add(gym);

  const stack = buildStack({ lifted: 5 });
  gym.add(stack.group);
  await breathe();
  const sensor = buildSensor();
  sensor.group.position.copy(SENSOR_AT).setY(S.HEAD_T);
  stack.head.add(sensor.group);
  const beam = buildBeam();
  sensor.emitter.add(beam.group);

  const floorGroup = new THREE.Group();
  gym.add(floorGroup);
  const floorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e0f12,
    roughness: 0.62,
    metalness: 0,
    normalMap: lib.satin([750, 750], 1.2),
    normalScale: new THREE.Vector2(0.25, 0.25),
    map: canvasTexture(512, 512, (c, W, H) => {
      c.fillStyle = '#9a9a9a';
      c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(0,0,0,0.5)';
      c.lineWidth = 3;
      c.strokeRect(0, 0, W, H);
    }, { repeat: [500, 500] }),
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(10, FLOOR, -6);
  floor.receiveShadow = true;
  floorGroup.add(floor);

  // Pools of downlight, one over each machine.
  const AREA = 150;
  const poolTex = canvasTexture(1024, 1024, (c, W) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, W);
    for (const m of MACHINES) {
      const px = ((m.x - GRID_CENTRE.x) / AREA + 0.5) * W;
      const py = ((m.z - 6.5 - GRID_CENTRE.z) / AREA + 0.5) * W;
      const g = c.createRadialGradient(px, py, 0, px, py, 96);
      g.addColorStop(0, 'rgba(215,224,240,0.85)');
      g.addColorStop(0.4, 'rgba(150,165,190,0.3)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(px - 100, py - 100, 200, 200);
    }
  });
  const pools = new THREE.Mesh(
    new THREE.PlaneGeometry(AREA, AREA),
    new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }),
  );
  pools.rotation.x = -Math.PI / 2;
  pools.position.set(GRID_CENTRE.x, FLOOR + 0.06, GRID_CENTRE.z);
  floorGroup.add(pools);

  await breathe();
  const machines = [];
  const ringGeo = new THREE.RingGeometry(7.85, 8.2, 128);
  ringGeo.rotateX(-Math.PI / 2);
  for (const m of MACHINES) {
    const g = new THREE.Group();
    g.position.set(m.x, 0, m.z);
    let tower = null;
    if (!m.hero) {
      tower = buildTower(0, FLOOR);
      g.add(tower.group);
    }
    g.add(buildStation(m.kind, FLOOR));
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, fog: false }));
    ring.position.set(0, FLOOR + 0.12, -6.2);
    g.add(ring);
    floorGroup.add(g);
    if (m.i % 4 === 3) await breathe();
    machines.push({ ...m, group: g, tower, ring, phase: (m.i * 0.37) % 1, centre: new THREE.Vector3(m.x, 4, m.z - 5) });
  }
  // General light for the wide view; the studio environment does the rest.
  const wide = new THREE.DirectionalLight(0xdfe8ff, 0);
  wide.position.set(-30, 80, 40);
  scene.add(wide);

  await breathe();
  /* ---------- objects that travel with the camera: the phone and the desk ---------- */
  const rig = new THREE.Group();
  camera.add(rig);
  const appTex = appScreen();
  const phone = buildPhone(appTex);
  rig.add(phone.group);
  const control = controlScreen();
  const display = buildDisplay(control.tex);
  const desk = new THREE.Group();
  desk.add(display.group);
  const deskTop = new THREE.Mesh(
    new THREE.BoxGeometry(22, 0.18, 9),
    new THREE.MeshPhysicalMaterial({ color: 0x2b1e15, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4, normalMap: lib.brushed([3, 1], 0.8), normalScale: new THREE.Vector2(0.3, 0.3) }),
  );
  deskTop.position.set(0, -display.H / 2 - 0.99, 1.4);
  deskTop.receiveShadow = true;
  desk.add(deskTop);
  rig.add(desk);
  const dawnTex = canvasTexture(256, 256, (c, W) => {
    const g = c.createRadialGradient(W / 2, W * 0.62, 0, W / 2, W * 0.62, W / 2);
    g.addColorStop(0, 'rgba(255,196,128,1)');
    g.addColorStop(0.3, 'rgba(232,120,60,0.55)');
    g.addColorStop(0.65, 'rgba(120,60,60,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, W);
  });
  const dawn = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dawnTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false, fog: false }));
  dawn.renderOrder = -5;
  rig.add(dawn);

  await breathe();
  /* ---------- the studio ---------- */
  const studio = new THREE.Group();
  studio.position.y = STUDIO_Y;
  studio.visible = false;
  scene.add(studio);
  const studioFloor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0xd9d9d5, roughness: 0.95, metalness: 0 }));
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.receiveShadow = true;
  studio.add(studioFloor);
  const kit = {};
  kit.a = buildSensor();
  kit.a.group.position.set(-0.95, 0, 0.5);
  kit.a.group.rotation.y = 0.36;
  kit.b = buildSensor();
  kit.b.group.position.set(0.3, 0, 0.82);
  kit.b.group.rotation.y = -0.5;
  kit.c = buildSensor();
  kit.c.group.position.set(0.1, 0.275, -0.6);
  kit.c.group.rotation.set(0, 0.62, 0);
  kit.base = buildBase();
  kit.base.group.position.set(0.1, 0.02, -0.6);
  kit.phone = buildPhone(appTex);
  kit.phone.group.position.set(1.12, 0.752, -0.15);
  kit.phone.group.rotation.set(-0.16, -0.36, 0);
  kit.display = buildDisplay(control.tex);
  kit.display.group.position.set(2.6, display.H / 2 + 0.99, -6.8);
  kit.display.group.rotation.y = -0.3;
  kit.base.ring.material.color.setRGB(2.4, 0.3, 0.2);
  studio.add(kit.a.group, kit.b.group, kit.c.group, kit.base.group, kit.phone.group, kit.display.group);

  const night = new THREE.Color(0x030304);
  const dawnBg = new THREE.Color(0x0d0907);
  const dayBg = new THREE.Color(0xe7e7e3);
  const bg = new THREE.Color();
  const white = new THREE.Color(2.2, 2.2, 2.3);
  const red = new THREE.Color(9, 1.0, 0.55);
  const tmp = new THREE.Vector3();
  const focus = new THREE.Vector3();
  let studioOn = false;
  const rimPos = new THREE.Vector3();
  const rimTgt = new THREE.Vector3();
  const coolLamp = new THREE.Color(0xdfe8ff);
  const warmLamp = new THREE.Color(0xffc890);
  const sway = { x: 0, y: 0 };
  let lastNear = -1;
  scene.fog = new THREE.Fog(night, 460, 1500);

  function apply(st, t) {
    const W = stage.size.W;
    const H = stage.size.H;
    const inStudio = st.studio > 0.5;
    if (inStudio !== studioOn) {
      studioOn = inStudio;
      gym.visible = !inStudio;
      studio.visible = inStudio;
      scene.environment = inStudio ? stage.env.day : stage.env.night;
      scene.fog = inStudio ? new THREE.Fog(dayBg, 14, 60) : new THREE.Fog(night, 460, 1500);
    }

    /* camera */
    camera.position.set(st.cx, st.cy, st.cz);
    camera.lookAt(st.tx, st.ty, st.tz);
    // The camera is hand-held, barely: it breathes, and leans a little toward the pointer.
    const reach0 = Math.hypot(st.cx - st.tx, st.cy - st.ty, st.cz - st.tz);
    sway.x += (st.swayX - sway.x) * 0.06;
    sway.y += (st.swayY - sway.y) * 0.06;
    const k = reach0 * 0.014 * st.swayAmount;
    camera.translateX((sway.x + Math.sin(t * 0.31) * 0.12) * k);
    camera.translateY((-sway.y + Math.sin(t * 0.23 + 1.7) * 0.1) * k);
    camera.lookAt(st.tx, st.ty, st.tz);
    camera.fov = st.fov;
    // Depth precision follows the shot: millimetres for the sensor, metres for the floor.
    const reach = Math.hypot(st.cx - st.tx, st.cy - st.ty, st.cz - st.tz);
    camera.near = st.phone > 0.002 || st.desk > 0.002 ? 0.5 : THREE.MathUtils.clamp(reach * 0.06, 0.05, 30);
    camera.far = Math.max(400, reach * 6);
    if (camera.near !== lastNear) {
      lastNear = camera.near;
      camera.updateProjectionMatrix();
      stage.dof.mainCamera = camera;
    }
    camera.setViewOffset(W, H, -st.offX * W, st.offY * H, W, H); // positive offsets move the subject right and up

    /* the hero machine */
    const lift = st.lift + st.lift2 + st.live * repCurve(t / 5.2 + 0.2) * 3.2;
    stack.setLift(lift);
    sensor.group.position.y = S.HEAD_T + st.sensorUp;
    sensor.setExplode(st.explode);
    sensor.emitter.position.y = 0.142 - st.explode * 0.76;
    beam.glow.intensity *= 1 - 0.6 * st.explode;
    const emitterY = HEAD_REST + lift + st.sensorUp + sensor.emitter.position.y;
    beam.setLength(Math.max(0, S.TOP - emitterY) * st.beamGrow);
    beam.setPower(st.beam);
    beam.core.scale.x = beam.core.scale.z = (0.2 + 0.8 * st.beam) * (1 + st.floor * 4);
    beam.tick(t, H * stage.renderer.getPixelRatio());

    /* light */
    scene.environmentIntensity = st.envI * st.light;
    stage.key.intensity = st.keyI * st.light;
    stage.rim.intensity = st.rimI * st.light;
    if (inStudio) {
      stage.key.position.set(-6, STUDIO_Y + 11, 5);
      stage.key.target.position.set(0.2, STUDIO_Y, 0);
      stage.key.angle = 0.42;
      stage.key.shadow.radius = 9;
      bg.copy(dayBg);
    } else {
      const hy = HEAD_REST + lift;
      stage.key.position.set(-7, hy + 14, 10);
      stage.key.target.position.set(0, hy - 1, 0);
      stage.key.angle = 0.32;
      stage.key.shadow.radius = 5;
      // One spare lamp does three jobs so the light count never changes: a rim behind the stack,
      // a close lamp when the sensor is taken apart, and the warm desk light at dawn.
      const ex = st.explode;
      rimPos.set(7, hy + 6, -9).lerp(tmp.set(SENSOR_AT.x - 2.2, HEAD_REST + 3.4, SENSOR_AT.z + 3.0), ex);
      rimTgt.set(0, hy - 1, 0).lerp(tmp.set(SENSOR_AT.x, HEAD_REST + st.sensorUp, SENSOR_AT.z), ex);
      stage.rim.color.copy(coolLamp);
      stage.rim.intensity = (st.rimI * (1 - ex) + 70 * ex) * st.light;
      if (st.desk > 0.002) {
        desk.updateWorldMatrix(true, false);
        rimPos.set(-7, 3, 9).applyMatrix4(desk.matrixWorld);
        display.group.getWorldPosition(rimTgt);
        stage.rim.color.copy(warmLamp);
        stage.rim.intensity = 900 * st.dawn * st.desk;
      }
      stage.rim.position.copy(rimPos);
      stage.rim.target.position.copy(rimTgt);
      bg.copy(night).lerp(dawnBg, st.dawn);
    }
    scene.background = bg;
    wide.intensity = st.floor * 8 * st.floorGain;

    /* the floor */
    const fv = st.floor > 0.002;
    floorGroup.visible = fv || st.floorBase > 0.5;
    pools.material.opacity = st.floor * 0.9 * st.floorGain;
    for (const m of machines) {
      const delay = 0.08 + (2 - m.row) * 0.0 + m.row * 0.16 + m.col * 0.04;
      const a = THREE.MathUtils.clamp((st.floor - delay) / 0.3, 0, 1);
      let use = m.use ? 1 : 0;
      if (m.name === 'Lat pulldown 2') use = st.flipA;
      if (m.name === 'Seated row 1') use = 1 - st.flipB;
      m.useNow = use;
      m.ring.material.color.copy(white).lerp(red, use);
      m.ring.material.opacity = a * (0.55 + 0.45 * use) * (0.1 + 0.9 * st.floorGain);
      m.ring.scale.setScalar(0.92 + 0.08 * a);
      if (m.tower) {
        const l = use * repCurve(t / (4.4 + m.phase * 2) + m.phase) * 3.0 * a;
        m.tower.upper.position.y = m.tower.restH + m.tower.upH / 2 + l;
        const top = m.tower.restH + m.tower.upH + l + 0.14;
        m.tower.beam.scale.y = S.TOP - top;
        m.tower.beam.position.y = top + (S.TOP - top) / 2;
        m.tower.beam.visible = a > 0.02;
      }
    }

    /* phone and desk, in camera space */
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(st.fov) / 2); // view height per unit of distance
    const pv = st.phone > 0.002;
    phone.group.visible = pv;
    if (pv) {
      const d = 1.5 / st.phoneSize / vh;
      const vw = (vh * d * W) / H;
      phone.group.position.set((st.phoneX - st.offX) * vw, (st.phoneY + st.offY) * vh * d, -d);
      phone.group.rotation.set(st.phoneRX, st.phoneRY, st.phoneRZ);
      phone.screenMat.color.setScalar(0.2 + 0.68 * st.phone);
    }
    const dv = st.desk > 0.002;
    desk.visible = dv;
    dawn.visible = st.dawn > 0.002 && !inStudio;
    if (dv) {
      const d = 3.6 / st.deskSize / vh;
      const vw = (vh * d * W) / H;
      desk.position.set((st.deskX - st.offX) * vw, (st.deskY + st.offY) * vh * d, -d);
      desk.rotation.set(st.deskRX, st.deskRY, 0);
      display.screenMat.color.setScalar(0.12 + 0.72 * st.desk + st.flash * 4);
      control.draw(st.chart, new Date());
    }
    if (dawn.visible) {
      const d = 150;
      dawn.position.set((0.16 - st.offX) * vh * d * (W / H), (-0.2 + st.offY) * vh * d, -d);
      dawn.scale.setScalar(vh * d * 2.6);
      dawn.material.opacity = st.dawn * 0.9;
    }

    /* focus */
    stage.dofPass.enabled = st.dof > 0.01 && stage.dofAllowed;
    if (stage.dofPass.enabled) {
      focus.set(st.fx, st.fy, st.fz);
      if (st.focusPhone > 0 && pv) focus.lerp(phone.group.getWorldPosition(tmp), st.focusPhone);
      if (st.focusDesk > 0 && dv) focus.lerp(display.group.getWorldPosition(tmp), st.focusDesk);
      stage.dof.target = focus;
      stage.dof.cocMaterial.worldFocusRange = st.focusRange;
      stage.dof.bokehScale = st.bokeh * st.dof;
    }
    stage.bloom.intensity = st.bloom;
    stage.noise.blendMode.opacity.value = st.grain;
    stage.ao.configuration.aoRadius = st.aoR;
    stage.ao.configuration.distanceFalloff = st.aoR * 2;
  }

  // Screen position of a world point, in CSS pixels.
  const v = new THREE.Vector3();
  function project(p, out = {}) {
    v.copy(p).project(camera);
    out.x = (v.x * 0.5 + 0.5) * stage.size.W;
    out.y = (-v.y * 0.5 + 0.5) * stage.size.H;
    out.behind = v.z > 1;
    return out;
  }

  return { apply, project, stack, sensor, beam, machines, phone, display, desk, kit, studio, gym, control, appTex };
}
