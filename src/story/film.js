import gsap from 'gsap';
import * as THREE from 'three';
import { TRAVEL, HEAD_REST, SENSOR_AT, STUDIO_Y, repCurve } from './world.js';
import { B } from '../models/sensor.js';

// The film is 14.4 screens of scroll. Times below are in screens.
export const T = 14.4;
export const SET_AT = [0, 2.75, 4.85, 7.36, 9.36, 11.25, 12.96]; // where each set has landed
const SET_EDGE = [1.62, 3.74, 6.3, 8.55, 10.4, 12.2]; // where one set hands to the next

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const $ = (s) => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pad2 = (n) => String(Math.max(0, Math.round(n))).padStart(2, '0');

// Three layouts: wide (desktop and tablets on their side), portrait (phones and tablets held
// upright, and narrow windows), and short (a phone on its side). Short uses the wide composition,
// with the subject beside the words, so it is not "portrait" even when the window is narrow.
// The same rules are written in main.css; keep the two in step.
export function isShort() {
  return window.innerHeight <= 540 && window.innerWidth / window.innerHeight > 1.25;
}
export function isPortrait() {
  return !isShort() && (window.innerWidth <= 820 || window.innerWidth / window.innerHeight < 0.8);
}

/* A keyframe track. Each key: [time, props, ease]. 'cut' jumps. */
function track(tl, st, keys) {
  const cur = { ...keys[0][1] };
  Object.assign(st, cur);
  let prevT = keys[0][0];
  for (let i = 1; i < keys.length; i++) {
    const [t, props, ease = 'power2.inOut'] = keys[i];
    if (ease === 'cut' || t - prevT < 1e-6) {
      tl.set(st, { ...props }, t);
    } else {
      const from = {};
      for (const k in props) from[k] = cur[k];
      tl.fromTo(st, from, { ...props, duration: t - prevT, ease, immediateRender: false }, prevT);
    }
    Object.assign(cur, props);
    prevT = t;
  }
}

export function buildState() {
  return { light: 0, beamGrow: 0, lift2: 0, time: 0, swayX: 0, swayY: 0, swayAmount: 1 };
}

export function buildTimeline(st) {
  const P = isPortrait();
  const L = (d, p) => (P ? p : d);
  const hy = HEAD_REST;
  const sy = STUDIO_Y;
  // lazy: false, because the timeline is sought several times in one tick when poses are sampled.
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none', lazy: false } });
  const cam = (c, t, fov, offX, offY) => ({ cx: c[0], cy: c[1], cz: c[2], tx: t[0], ty: t[1], tz: t[2], fov, offX, offY });

  const hero0 = L(cam([-5.2, 5.67, 10.5], [0.2, 2.97, 0], 22, 0.1, 0), cam([-4.9, 6.6, 16.5], [0, 3.9, 0], 30, 0, 0.2));
  const hero1 = L(cam([-6.4, 8.3, 14.2], [0.3, 6.3, 0], 22, 0.1, 0), cam([-5.6, 9.0, 19.5], [0, 6.6, 0], 30, 0, 0.2));
  const front = L(cam([-1.8, 8.5, 56], [0, 8.5, 0], 12, -0.29, 0), cam([-1, 6.9, 62], [0, 6.9, 0], 17, -0.27, 0.12));
  const macro0 = L(cam([-2.66, hy + 2.75, 3.56], [-0.56, hy + 0.8, 0.16], 24, 0.21, 0.0), cam([-3.3, hy + 3.7, 6.3], [-0.56, hy + 0.8, 0.16], 30, -0.04, 0.25));
  const macro1 = L(cam([-2.15, hy + 2.6, 3.85], [-0.56, hy + 0.8, 0.16], 24, 0.21, 0.0), cam([-2.8, hy + 3.6, 6.6], [-0.56, hy + 0.8, 0.16], 30, -0.04, 0.25));
  const iso0 = L(cam([-127, 146, 169], [10, 2, -6.5], 17, 0.17, -0.03), cam([-207, 231, 271], [10, 2, -6.5], 27, 0, 0.26));
  const iso1 = L(cam([-101, 146, 186], [10, 2, -6.5], 17, 0.17, -0.03), cam([-166, 231, 298], [10, 2, -6.5], 27, 0, 0.26));
  const top0 = L(cam([-27, 400, 44], [-27, 0, -6.5], 15, 0, 0), cam([10, 520, 60], [10, 0, 14], 22, 0, 0));
  const top1 = L(cam([-27, 384, 54], [-27, 0, -6.5], 15, 0, 0), cam([10, 500, 70], [10, 0, 14], 22, 0, 0));
  const desk0 = cam([10, 170, 300], [10, 60, -6.5], L(15, 22), 0, 0);
  const desk1 = cam([10, 164, 308], [10, 62, -6.5], L(15, 22), 0, 0);
  const kit0 = L(cam([-2.2, sy + 1.9, 9.2], [0.1, sy + 0.5, 0], 20, 0.2, 0.0), cam([-2.0, sy + 3.2, 17.5], [0.15, sy + 0.5, 0], 27, 0, 0.27));
  const kit1 = L(cam([0.3, sy + 1.6, 9.0], [0.1, sy + 0.5, 0], 20, 0.2, 0.0), cam([0.6, sy + 2.9, 17.2], [0.15, sy + 0.5, 0], 27, 0, 0.27));
  const kit2 = L(cam([0.5, sy + 2.7, 8.4], [0.1, sy + 0.3, 0], 20, 0.2, 0.0), cam([0.7, sy + 3.8, 16.6], [0.15, sy + 0.4, 0], 27, 0, 0.27));

  track(tl, st, [
    [0, hero0], [0.15, hero0], [1.05, hero1, 'sine.inOut'], [1.3, hero1],
    [2.0, front], [3.6, front],
    [4.35, macro0], [5.9, macro1, 'none'],
    [6.9, iso0, 'power3.inOut'], [8.2, iso1, 'none'],
    [8.9, top0], [10.1, top1, 'none'],
    [10.75, desk0], [12.2, desk1, 'none'],
    [12.2, kit0, 'cut'], [13.8, kit1, 'none'], [T, kit2, 'power1.in'],
  ]);

  track(tl, st, [[0, { lift: 0 }], [0.15, { lift: 0 }], [1.05, { lift: TRAVEL }, 'sine.inOut'], [1.32, { lift: TRAVEL }], [1.95, { lift: 0 }]]);
  track(tl, st, [[0, { live: 0 }], [6.5, { live: 0 }], [7.0, { live: 1 }]]);
  track(tl, st, [[0, { u2: 0 }], [2.3, { u2: 0 }], [3.45, { u2: 1 }, 'none'], [3.62, { u2: 1 }], [3.63, { u2: 0 }, 'cut']]);
  track(tl, st, [[0, { lineOn: 0 }], [1.72, { lineOn: 0 }], [1.88, { lineOn: 1 }], [3.86, { lineOn: 1 }], [3.98, { lineOn: 0 }]]);
  track(tl, st, [[0, { beam: 1 }], [1.82, { beam: 1 }], [1.95, { beam: 0 }], [3.8, { beam: 0 }], [3.95, { beam: 1 }]]);
  track(tl, st, [[0, { lineRot: 0 }], [1.92, { lineRot: 0 }], [2.28, { lineRot: 1 }], [3.5, { lineRot: 1 }], [3.84, { lineRot: 0 }]]);
  track(tl, st, [[0, { graphOn: 0 }], [2.2, { graphOn: 0 }], [2.36, { graphOn: 1 }], [3.4, { graphOn: 1 }], [3.55, { graphOn: 0 }]]);
  track(tl, st, [[0, { sensorUp: 0 }], [3.95, { sensorUp: 0 }], [4.4, { sensorUp: 0.7 }], [5.75, { sensorUp: 0.7 }], [6.2, { sensorUp: 0 }]]);
  track(tl, st, [[0, { explode: 0 }], [4.45, { explode: 0 }], [5.15, { explode: 1 }], [5.55, { explode: 1 }], [6.0, { explode: 0 }]]);
  track(tl, st, [[0, { callouts: 0 }], [4.95, { callouts: 0 }], [5.22, { callouts: 1 }], [5.5, { callouts: 1 }], [5.62, { callouts: 0 }]]);
  track(tl, st, [[0, { floorBase: 0 }], [5.86, { floorBase: 1 }, 'cut']]);
  track(tl, st, [[0, { floor: 0 }], [6.25, { floor: 0 }], [7.05, { floor: 1 }, 'none']]);
  track(tl, st, [[0, { floorGain: 1 }], [8.3, { floorGain: 1 }], [8.9, { floorGain: 0.3 }], [10.1, { floorGain: 0.3 }], [10.8, { floorGain: 0.16 }]]);
  track(tl, st, [[0, { bloom: 1.15, grain: 0.14 }], [8.3, { bloom: 1.15, grain: 0.14 }], [8.9, { bloom: 0.9, grain: 0.07 }], [12.2, { bloom: 0.9, grain: 0.07 }], [12.2, { bloom: 0.18, grain: 0.045 }, 'cut']]);
  track(tl, st, [[0, { flipA: 0 }], [7.45, { flipA: 0 }], [7.6, { flipA: 1 }]]);
  track(tl, st, [[0, { flipB: 0 }], [7.85, { flipB: 0 }], [8.0, { flipB: 1 }]]);
  const ph0 = { phone: 0, phoneY: -1.25, phoneRY: -1.0, phoneRX: 0.5, phoneRZ: 0.1, phoneX: L(0.2, 0), phoneSize: L(0.76, 0.46) };
  track(tl, st, [
    [0, ph0], [8.4, ph0],
    [8.95, { phone: 1, phoneY: L(0.0, 0.19), phoneRY: -0.3, phoneRX: 0.04, phoneRZ: 0 }, 'power3.out'],
    [10.05, { phoneRY: -0.2 }, 'none'],
    [10.55, { phone: 0, phoneY: 1.35, phoneRY: 0.7, phoneRX: -0.3 }, 'power2.in'],
  ]);
  const dk0 = { desk: 0, deskY: -1.1, deskRY: -0.7, deskRX: 0.1, deskX: L(0.18, 0), deskSize: L(0.56, 0.27) };
  track(tl, st, [
    [0, dk0], [10.25, dk0],
    [10.85, { desk: 1, deskY: L(0.07, 0.22), deskRY: L(-0.24, -0.12), deskRX: 0 }, 'power3.out'],
    [11.9, { deskRY: -0.17 }, 'none'],
    [12.2, { deskSize: L(3.4, 2.6), deskRY: 0, deskX: 0, deskY: 0 }, 'power2.in'],
    [12.2, { desk: 0 }, 'cut'],
  ]);
  track(tl, st, [[0, { chart: 0 }], [10.7, { chart: 0 }], [11.5, { chart: 1 }, 'none']]);
  track(tl, st, [[0, { dawn: 0 }], [10.05, { dawn: 0 }], [10.95, { dawn: 1 }]]);
  track(tl, st, [[0, { flash: 0 }], [11.98, { flash: 0 }], [12.2, { flash: 1 }, 'power2.in'], [12.52, { flash: 0 }, 'power2.out']]);
  track(tl, st, [[0, { studio: 0 }], [12.2, { studio: 1 }, 'cut']]);
  track(tl, st, [[0, { envI: 1.9 }], [6.0, { envI: 1.9 }], [6.9, { envI: 1.5 }], [10.1, { envI: 1.5 }], [10.9, { envI: 1.0 }], [12.2, { envI: 1.0 }], [12.2, { envI: 0.4 }, 'cut']]);
  track(tl, st, [[0, { keyI: 380, rimI: 110 }], [6.0, { keyI: 380, rimI: 110 }], [6.9, { keyI: 700, rimI: 0 }], [12.2, { keyI: 700 }], [12.2, { keyI: 1300 }, 'cut']]);
  const sx = SENSOR_AT.x;
  track(tl, st, [
    [0, { dof: 1, fx: sx, fy: hy + 0.07, fz: 0.3, focusRange: 5, bokeh: 2.2, focusPhone: 0, focusDesk: 0, aoR: 0.5 }],
    [0.15, { fy: hy + 0.07 }], [1.05, { fy: hy + 0.07 + TRAVEL }, 'sine.inOut'], [1.3, { fy: hy + 0.07 + TRAVEL }],
    [2.0, { dof: 0, fy: 6.3 }], [3.6, { dof: 0 }],
    [4.35, { dof: 1, fx: sx, fy: hy + 0.8, fz: 0.16, focusRange: 1.1, bokeh: 3 }], [5.9, { dof: 1 }],
    [6.9, { fx: 10, fy: 2, fz: -6.5, focusRange: 60, bokeh: 2.4, aoR: 2.6 }], [8.2, { dof: 1 }],
    [8.65, { focusPhone: 1, focusRange: 2.2, bokeh: 9 }], [10.1, { dof: 1 }],
    [10.75, { focusPhone: 0, focusDesk: 1, focusRange: 7 }], [12.2, { dof: 1 }],
    [12.2, { focusDesk: 0, fx: -0.6, fy: sy + 0.1, fz: 0.4, focusRange: 3.6, bokeh: 2.6, aoR: 0.55 }, 'cut'],
  ]);
  track(tl, st, [[0, { dim: 0 }], [12.75, { dim: 0 }], [13.0, { dim: 1 }], [14.05, { dim: 1 }], [14.25, { dim: 0 }]]);

  /* copy */
  const shots = [
    ['.s1', null, 1.02, 1.27],
    ['.s2', 2.3, 3.42, 3.6],
    ['.s3', 4.4, 5.74, 5.94],
    ['.s4', 6.95, 8.14, 8.36],
    ['.s5', 8.98, 10.0, 10.2],
    ['.s6', 10.88, 11.74, 11.95],
    ['.s7', 12.56, null, null],
  ];
  for (const [sel, tin, tout, tend] of shots) {
    const shot = $(sel);
    const lines = shot.querySelectorAll('.ln > span');
    const items = shot.querySelectorAll('.rv');
    if (tin !== null) {
      gsap.set(shot, { visibility: 'hidden' });
      tl.set(shot, { visibility: 'visible' }, tin - 0.02);
      // 126%, not 100%: tight line heights let the tops of tall letters reach past their line,
      // and a smaller offset left slivers of them showing at the edge of the mask.
      tl.fromTo(lines, { yPercent: 126 }, { yPercent: 0, duration: 0.26, ease: 'power3.out', stagger: 0.035, immediateRender: true }, tin);
      tl.fromTo(items, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.22, ease: 'power2.out', stagger: 0.03, immediateRender: true }, tin + 0.04);
    } else {
      gsap.set(shot, { visibility: 'visible' });
    }
    if (tout !== null) {
      tl.fromTo(lines, { yPercent: 0 }, { yPercent: -126, duration: tend - tout, ease: 'power2.in', stagger: 0.012, immediateRender: false }, tout);
      tl.fromTo(items, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -14, duration: (tend - tout) * 0.8, ease: 'power2.in', immediateRender: false }, tout);
      tl.set(shot, { visibility: 'hidden' }, tend + 0.02);
    }
  }
  // Specs arrive once the sensor is apart.
  tl.fromTo('.s3 .specs li', { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.22, ease: 'power2.out', stagger: 0.04, immediateRender: true }, 5.12);

  tl.set({}, {}, T);
  return tl;
}

/* ------------------------------------------------------------------ */

export function createUI(world, st) {
  const ov = $('#ov');
  const P = () => isPortrait();

  /* the line */
  const gLine = el('g', {}, ov);
  const lGlow = el('line', { stroke: '#ff3b2a', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.22 }, gLine);
  const lCore = el('line', { stroke: '#ff5a48', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, gLine);

  /* the trace */
  const gGraph = el('g', {}, ov);
  const ticks = el('path', { stroke: '#f4f4f2', 'stroke-width': 1, opacity: 0.4, fill: 'none' }, gGraph);
  const link = el('line', { stroke: '#f4f4f2', 'stroke-width': 1, 'stroke-dasharray': '2 5', opacity: 0.5 }, gGraph);
  const trace = el('path', { stroke: '#f4f4f2', 'stroke-width': 1.8, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gGraph);
  const head = el('circle', { r: 4.5, fill: '#ff3b2a' }, gGraph);
  const headRing = el('circle', { r: 10, fill: 'none', stroke: '#ff3b2a', 'stroke-width': 1, opacity: 0.6 }, gGraph);
  const rom = el('path', { stroke: '#f4f4f2', 'stroke-width': 1, fill: 'none', opacity: 0.7 }, gGraph);
  const romT = el('text', { fill: '#f4f4f2', 'font-size': 12, 'text-anchor': 'end' }, gGraph);
  const romT2 = el('text', { fill: '#9a9ea5', 'font-size': 10.5, 'text-anchor': 'end' }, gGraph);
  const repT = [0, 1, 2].map(() => el('text', { fill: '#9a9ea5', 'font-size': 10.5, 'text-anchor': 'middle' }, gGraph));
  const nowT = el('text', { fill: '#f4f4f2', 'font-size': 12 }, gGraph);

  /* callouts */
  const gCall = el('g', {}, ov);
  const CALL = [
    ['glass', 'Infrared window', 0.22],
    ['shell', 'Aluminium body', 0.3],
    ['pcb', 'Sensing and radio', 0.27],
    ['battery', 'Six-week cell', 0.2],
    ['base', 'Magnetic mount', 0.3],
  ].map(([part, text, dx]) => ({
    part,
    dx,
    line: el('line', { stroke: '#f4f4f2', 'stroke-width': 1, opacity: 0.55 }, gCall),
    dot: el('circle', { r: 2.6, fill: '#ff3b2a' }, gCall),
    label: Object.assign(el('text', { fill: '#f4f4f2', 'font-size': 12 }, gCall), { textContent: text }),
  }));

  /* dimension */
  const gDim = el('g', {}, ov);
  const dimL = el('path', { stroke: '#ff3b2a', 'stroke-width': 1.4, fill: 'none' }, gDim);
  const dimT = el('text', { fill: '#111214', 'font-size': 12.5, 'text-anchor': 'middle' }, gDim);
  dimT.textContent = '58 mm';

  const readout = $('.readout');
  const roH = $('#roH');
  const roV = $('#roV');
  const roR = $('#roR');
  const freeN = $('#freeN');
  const tip = $('#tip');
  const flash = $('#flash');
  const navLinks = [...document.querySelectorAll('.stacknav a')];
  const pin = $('.stacknav .pin');
  const company = $('#set-08');
  const gymS = $('#founding-gyms');
  const liveTrace = $('#liveTrace');
  const liveCursor = $('#liveCursor');
  const liveRep = $('#liveRep');
  const sessionLabel = $('#sessionLabel');
  const traceCv = $('#trace');
  const traceCx = traceCv.getContext('2d');
  const road = $('#road ol');
  const roadItems = [...document.querySelectorAll('#road li')];

  const a = {};
  const b = {};
  const p3 = new THREE.Vector3();
  const pointer = { x: -1, y: -1, on: false };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  st.swayAmount = reduceMotion ? 0 : 1;
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.on = true;
    if (e.pointerType === 'mouse') {
      st.swayX = e.clientX / window.innerWidth - 0.5;
      st.swayY = e.clientY / window.innerHeight - 0.5;
    }
  });
  window.addEventListener('pointerleave', () => (pointer.on = false));

  /* session: the visit, logged like a workout */
  const session = { reps: 0, dist: 0, tut: 0, peak: 0, moving: false, still: 0, lastY: window.scrollY, hist: new Array(46).fill(0), acc: 0, maxSet: 1, t0: performance.now() };
  let lastLift = 0;
  let vel = 0;
  let activeSet = -1;
  // Spec numerals settle digit by digit, the way a reading does.
  const specEls = [...document.querySelectorAll('.s3 .specs b')].map((b) => ({ node: b.firstChild, value: parseInt(b.firstChild.textContent, 10) }));
  let specsShown = false;
  function settle(show) {
    if (show === specsShown) return;
    specsShown = show;
    if (!show || reduceMotion) return;
    specEls.forEach((s, i) => {
      const o = { v: 0 };
      gsap.to(o, { v: 1, duration: 0.9, delay: i * 0.08, ease: 'power3.out', onUpdate: () => (s.node.textContent = String(Math.round(s.value * o.v))), onComplete: () => (s.node.textContent = String(s.value)) });
    });
  }

  let toneAcc = 0;
  function update(dt, t, page = null, stageVisible = true) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const portrait = P();
    const time = st.time;
    const paperTop = page ? 1e6 : company.getBoundingClientRect().top;
    const covered = page ? !stageVisible : paperTop <= 0;
    if (page) {
      // Header colour follows whatever is under it.
      if (++toneAcc % 5 === 0) {
        let tone = 'stage';
        for (const e of document.elementsFromPoint(W * 0.5, 44)) {
          const sec = e.closest && e.closest('.sheet, .slab, .foot, .stage');
          if (sec) {
            tone = sec.classList.contains('sheet') ? 'paper' : sec.classList.contains('stage') ? (st.studio > 0.5 ? 'light' : 'stage') : 'coal';
            break;
          }
        }
        document.body.classList.toggle('ink', tone === 'paper' || tone === 'light');
        document.body.classList.toggle('onpaper', tone === 'paper');
        document.body.classList.toggle('oncoal', tone === 'coal');
      }
      flash.style.opacity = 0;
      document.body.classList.remove('floor');
      tip.style.opacity = 0;
      drawOverlays(dt, t, W, H, portrait, time, covered, true);
      updatePaper(H);
      return;
    }
    document.body.classList.remove('oncoal');

    /* scroll session */
    const y = window.scrollY;
    const dy = y - session.lastY;
    session.lastY = y;
    const jump = Math.abs(dy) > window.innerHeight * 1.5; // a link, not a hand
    const speed = jump ? 0 : Math.abs(dy) / Math.max(dt, 0.001); // px per second
    if (!jump) session.dist += Math.abs(dy);
    if (speed > 60) {
      if (!session.moving) session.moving = true;
      session.still = 0;
      session.tut += dt;
      session.peak = Math.max(session.peak, Math.min(speed, 12000));
    } else if (session.moving) {
      session.still += dt;
      if (session.still > 0.22) {
        session.moving = false;
        session.reps++;
      }
    }
    session.acc += dt;
    if (session.acc > 0.05) {
      session.acc = 0;
      session.hist.push(Math.min(1, speed / 3200) * Math.sign(dy || 1));
      session.hist.shift();
      traceCx.clearRect(0, 0, 184, 44);
      traceCx.beginPath();
      session.hist.forEach((v, i) => {
        const px = (i / (session.hist.length - 1)) * 184;
        const py = 22 - v * 18;
        if (i) traceCx.lineTo(px, py);
        else traceCx.moveTo(px, py);
      });
      traceCx.strokeStyle = getComputedStyle(traceCv).color || '#fff';
      traceCx.lineWidth = 2;
      traceCx.stroke();
      sessionLabel.textContent = `Session / rep ${pad2(session.reps)}`;
    }

    /* which set */
    let set = 0;
    for (let i = 0; i < SET_EDGE.length; i++) if (time >= SET_EDGE[i]) set = i + 1;
    if (paperTop < H * 0.5) set = 7;
    if (gymS.getBoundingClientRect().top < H * 0.5) set = 8;
    if (set !== activeSet) {
      activeSet = set;
      session.maxSet = Math.max(session.maxSet, set + 1);
      navLinks.forEach((l, i) => l.classList.toggle('on', i === set));
      const r = navLinks[set].offsetTop;
      pin.style.transform = `translateY(${r}px)`;
      document.title = ['SetQ. Every rep, seen.', 'SetQ. Meridian.', 'SetQ. Heron.', 'SetQ. The floor.', 'SetQ. The member.', 'SetQ. The desk.', 'SetQ. The kit.', 'SetQ. The company.', 'SetQ. Your gym.'][set];
    }
    document.body.classList.toggle('ink', st.studio > 0.5 || paperTop < 60);
    document.body.classList.toggle('onpaper', paperTop < 60);
    flash.style.opacity = covered ? 0 : st.flash;

    if (covered) {
      gLine.style.opacity = gGraph.style.opacity = gCall.style.opacity = gDim.style.opacity = 0;
      updatePaper(H);
      return;
    }
    drawOverlays(dt, t, W, H, portrait, time, covered, false);
  }

  // Writing the same text again makes the browser lay it out again; only write when it changes.
  const say = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  // Label widths are measured once and again when the fonts arrive, since the fallback is wider.
  let fontsIn = 0;
  document.fonts?.ready.then(() => (fontsIn = 1));
  function drawOverlays(dt, t, W, H, portrait, time, covered, page) {
    if (covered) {
      gLine.style.opacity = gGraph.style.opacity = gCall.style.opacity = gDim.style.opacity = 0;
      return;
    }
    /* Set 01 readout rides with the plate */
    const lift = st.lift + st.lift2;
    if (!page && time < 1.4 && !portrait) {
      p3.set(1.9, HEAD_REST + lift - 0.55, 0.52);
      world.project(p3, a);
      // The readout rides beside the plate, but never under the stack navigation at the window's edge.
      readout.style.transform = `translate(${Math.min(a.x, W - 196 - 84).toFixed(1)}px, ${(a.y - 60).toFixed(1)}px)`;
      const v = Math.abs(lift - lastLift) / Math.max(dt, 0.001) / 10; // units are 10 cm
      vel += (v - vel) * Math.min(1, dt * 8);
      roH.textContent = String(Math.round(lift * 100)).padStart(3, '0');
      roV.textContent = `${Math.min(9.99, Math.max(0, vel)).toFixed(2)} m/s`;
      roR.textContent = lift > TRAVEL * 0.98 ? '01' : '00';
    }
    lastLift = lift;

    /* Set 02: the line turns into the time axis */
    const lo = st.lineOn;
    gLine.style.opacity = lo;
    gGraph.style.opacity = st.graphOn * lo;
    if (lo > 0.001) {
      const ex = SENSOR_AT.x;
      const ez = SENSOR_AT.z;
      p3.set(ex, HEAD_REST + 0.142, ez);
      world.project(p3, a); // rest position
      p3.y += 1;
      world.project(p3, b);
      const ppu = Math.abs(a.y - b.y);
      const yNow = a.y - ppu * lift;
      const ay = lerp(yNow, a.y, st.lineRot);
      const up = ay + 30;
      const right = Math.min(W - (portrait ? 50 : 110), W * 0.95) - a.x;
      const len = lerp(up, right, st.lineRot);
      const th = (-90 + 90 * st.lineRot) * (Math.PI / 180);
      const bx = a.x + Math.cos(th) * len;
      const by = ay + Math.sin(th) * len;
      for (const l of [lGlow, lCore]) {
        l.setAttribute('x1', a.x);
        l.setAttribute('y1', ay);
        l.setAttribute('x2', bx);
        l.setAttribute('y2', by);
      }
      if (st.graphOn > 0.001) {
        p3.set(2.5, HEAD_REST, 0.5);
        world.project(p3, b);
        const m0 = Math.max(right * 0.05, b.x - a.x);
        const span = right * 0.9 - m0;
        const X = (u) => a.x + m0 + u * span;
        const Y = (u) => a.y - ppu * TRAVEL * repCurve(u * 3 * 0.9999);
        let d = '';
        const n = Math.max(2, Math.ceil(st.u2 * 220));
        for (let i = 0; i <= n; i++) {
          const u = (i / n) * st.u2;
          d += `${i ? 'L' : 'M'}${X(u).toFixed(1)} ${Y(u).toFixed(1)}`;
        }
        trace.setAttribute('d', d);
        const hx = X(st.u2);
        const hyy = Y(st.u2);
        head.setAttribute('cx', hx);
        head.setAttribute('cy', hyy);
        headRing.setAttribute('cx', hx);
        headRing.setAttribute('cy', hyy);
        link.setAttribute('x1', a.x + 14);
        link.setAttribute('y1', hyy);
        link.setAttribute('x2', hx - 12);
        link.setAttribute('y2', hyy);
        let tk = '';
        for (let i = 0; i <= 30; i++) {
          const x = X(i / 30);
          tk += `M${x.toFixed(1)} ${a.y} v${i % 5 ? 5 : 10}`;
        }
        ticks.setAttribute('d', tk);
        // On a narrow graph the three labels would run into each other, so they shorten to numbers.
        const tight = span / 3 < 80;
        repT.forEach((tEl, i) => {
          tEl.setAttribute('x', X((i + 0.3) / 3));
          tEl.setAttribute('y', a.y + 32);
          say(tEl, tight ? pad2(i + 1) : `Rep ${pad2(i + 1)}`);
          tEl.setAttribute('opacity', st.u2 * 3 > i + 0.05 ? 1 : 0.25);
        });
        const rx = X(1) + right * 0.075;
        const top = a.y - ppu * TRAVEL;
        rom.setAttribute('d', `M${rx - 6} ${a.y}h12M${rx - 6} ${top}h12M${rx} ${a.y}V${top}`);
        romT.setAttribute('x', rx - 14);
        romT.setAttribute('y', (a.y + top) / 2 - 2);
        say(romT, '412 mm');
        romT2.setAttribute('x', rx - 14);
        romT2.setAttribute('y', (a.y + top) / 2 + 15);
        say(romT2, 'Range');
        // The live reading follows the point. Near the right edge it moves to the point's left,
        // so it never lands on the range label.
        const flip = hx + 92 > rx - 76;
        nowT.setAttribute('text-anchor', flip ? 'end' : 'start');
        nowT.setAttribute('x', flip ? hx - 16 : hx + 16);
        nowT.setAttribute('y', hyy - 12);
        say(nowT, `${Math.round(TRAVEL * 100 * repCurve(st.u2 * 3 * 0.9999))} mm`);
        nowT.setAttribute('opacity', st.u2 > 0.01 && st.u2 < 0.995 ? 1 : 0);
      }
    }

    if (!page) settle(time > 5.16 && time < 5.9);
    if (!page) document.body.classList.toggle('floor', time > 7.0 && time < 8.3);

    /* Set 03 callouts */
    gCall.style.opacity = st.callouts;
    if (st.callouts > 0.001) {
      CALL.forEach((c, i) => {
        world.sensor.parts[c.part].getWorldPosition(p3);
        p3.x += c.dx + 0.02;
        p3.y += c.part === 'base' ? 0.02 : c.part === 'shell' ? 0.04 : 0.008;
        world.project(p3, a);
        const k = clamp(st.callouts * 1.6 - i * 0.12);
        // A label must end inside the window and clear of the stack navigation. On a narrow screen
        // its leader shortens to make room, and if that is not enough the lettering shrinks a little.
        const size = portrait ? 10 : 12;
        if (c.wFor !== `${size}:${fontsIn}`) {
          c.wFor = `${size}:${fontsIn}`;
          c.label.setAttribute('font-size', size);
          c.w = c.label.getComputedTextLength();
        }
        const edge = W - (page ? 8 : 46);
        const fit = clamp((edge - a.x - 18) / c.w, 0.72, 1);
        c.label.setAttribute('font-size', (size * fit).toFixed(2));
        const lx = Math.max(a.x + 8, Math.min(a.x + (portrait ? 26 : 70) * k, edge - c.w * fit - 10));
        c.dot.setAttribute('cx', a.x);
        c.dot.setAttribute('cy', a.y);
        c.line.setAttribute('x1', a.x);
        c.line.setAttribute('y1', a.y);
        c.line.setAttribute('x2', lx);
        c.line.setAttribute('y2', a.y);
        c.label.setAttribute('x', lx + 10);
        c.label.setAttribute('y', a.y + 4);
        c.label.setAttribute('opacity', k);
      });
    }

    /* Set 04: the count and the tooltip */
    if (!page && time > 6.6 && time < 8.6) {
      freeN.textContent = String(7 - Math.round(st.flipA) + Math.round(st.flipB));
      let best = null;
      let bd = 80;
      if (pointer.on && time > 7.0 && time < 8.3) {
        for (const m of world.machines) {
          world.project(m.centre, a);
          const d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (d < bd) {
            bd = d;
            best = m;
            b.x = a.x;
            b.y = a.y;
          }
        }
      }
      if (best) {
        tip.innerHTML = `<b>${best.name}</b><span class="${best.useNow > 0.5 ? 'use' : ''}">${best.useNow > 0.5 ? 'In use' : 'Free now'}</span>`;
        tip.style.left = `${b.x}px`;
        tip.style.top = `${b.y - 46}px`;
        tip.style.opacity = 1;
      } else tip.style.opacity = 0;
    } else if (!page) tip.style.opacity = 0;

    /* Set 05: the live card */
    if (!page && time > 8.8 && time < 10.3) {
      // The right edge is now; the trace scrolls left as the member lifts.
      let d = '';
      for (let i = 0; i <= 80; i++) {
        const x = i / 80;
        const ph = t / 3.4 - (1 - x) * 2.4 + 100;
        d += `${i ? 'L' : 'M'}${(x * 240).toFixed(1)} ${(62 - repCurve(ph) * 52).toFixed(1)}`;
      }
      liveTrace.setAttribute('d', d);
      liveCursor.setAttribute('x1', 239);
      liveCursor.setAttribute('x2', 239);
      liveRep.textContent = pad2(6 + (Math.floor(t / 3.4) % 6));
    }

    /* Set 07: the dimension line */
    gDim.style.opacity = st.dim;
    if (st.dim > 0.001) {
      const g = world.kit.a.group;
      p3.set(-B.L / 2, 0.2, B.W / 2 + 0.03).applyMatrix4(g.matrixWorld);
      world.project(p3, a);
      p3.set(B.L / 2, 0.2, B.W / 2 + 0.03).applyMatrix4(g.matrixWorld);
      world.project(p3, b);
      const k = st.dim;
      const mx = lerp(a.x, b.x, 0.5);
      const my = lerp(a.y, b.y, 0.5);
      const x1 = lerp(mx, a.x, k);
      const y1 = lerp(my, a.y, k) - 26;
      const x2 = lerp(mx, b.x, k);
      const y2 = lerp(my, b.y, k) - 26;
      dimL.setAttribute('d', `M${x1} ${y1}L${x2} ${y2}M${x1} ${y1 - 6}v26M${x2} ${y2 - 6}v26`);
      dimT.setAttribute('x', mx);
      dimT.setAttribute('y', my - 38);
    }
  }

  /* paper sections */
  const rEls = { date: $('#rDate'), time: $('#rTime'), sets: $('#rSets'), reps: $('#rReps'), dist: $('#rDist'), tut: $('#rTut'), peak: $('#rPeak'), org: $('#rOrg'), trace: $('#rTrace path') };
  const plates = [...document.querySelectorAll('#plates li')];
  let paperAcc = 0;
  function updatePaper(H) {
    if (++paperAcc % 6) return;
    if (!road.offsetParent) return updateReceipt();
    const rr = road.getBoundingClientRect();
    const k = clamp((H * 0.82 - rr.top) / (H * 0.5));
    road.style.setProperty('--road', k.toFixed(3));
    roadItems.forEach((li, i) => li.classList.toggle('lit', k > i / 4 + 0.02 && i < 3));
    updateReceipt();
  }
  function updateReceipt() {
    if (!rEls.date.offsetParent) return;
    const now = new Date();
    rEls.date.textContent = now.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    rEls.time.textContent = now.toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });
    const sets = Math.min(9, session.maxSet);
    rEls.sets.textContent = `${sets} / 9`;
    rEls.reps.textContent = String(session.reps);
    rEls.dist.textContent = `${((session.dist / 96) * 0.0254).toFixed(1)} m`;
    rEls.tut.textContent = `${pad2(Math.floor(session.tut / 60))}:${pad2(Math.floor(session.tut % 60))}`;
    rEls.peak.textContent = `${((session.peak / 96) * 0.0254).toFixed(1)} m/s`;
    let d = '';
    const n = Math.max(3, Math.min(14, session.reps));
    for (let i = 0; i <= 150; i++) {
      const x = i / 150;
      d += `${i ? 'L' : 'M'}${(x * 300).toFixed(1)} ${(50 - repCurve(x * n * 0.999) * (30 + 14 * Math.sin(Math.floor(x * n) * 2.1))).toFixed(1)}`;
    }
    rEls.trace.setAttribute('d', d);
  }
  // The plates open one at a time as they pass the middle of the screen, unless the visitor is choosing.
  let hovering = false;
  $('#plates').addEventListener('pointerenter', () => {
    hovering = true;
    plates.forEach((p) => p.classList.remove('on'));
  });
  $('#plates').addEventListener('pointerleave', () => (hovering = false));
  window.addEventListener('scroll', () => {
    if (hovering) return;
    const H = window.innerHeight;
    let best = -1;
    let bd = 1e9;
    plates.forEach((p, i) => {
      const r = p.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - H * 0.52);
      if (d < bd && r.top < H && r.bottom > 0) {
        bd = d;
        best = i;
      }
    });
    plates.forEach((p, i) => p.classList.toggle('on', i === best));
  }, { passive: true });

  /* paper sections reveal as they arrive */
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.08 },
  );
  document.querySelectorAll('[data-rv], #receipt, #plates, .view:not(#view-home) .sheet .grid > *, .view:not(#view-home) .slab .grid > *').forEach((n) => io.observe(n));

  /* the forms */
  const form = $('#apply');
  const note = $('#formNote');
  const org = $('#org');
  const ok = (f) => f.name.value.trim() && f.org.value.trim() && /^\S+@\S+\.\S+$/.test(f.email.value);
  org.addEventListener('input', () => (rEls.org.textContent = org.value || '\u00a0'));
  function setRole(role) {
    form.role.value = role;
    $('#orgLabel').textContent = role === 'investor' ? 'Firm' : role === 'join' ? 'What you build' : 'Gym';
    $('#machinesField').style.display = role === 'gym' ? '' : 'none';
    form.querySelector('button span').textContent = role === 'investor' ? 'Request the investor brief' : role === 'join' ? 'Send' : 'Apply for a founding place';
  }
  form.addEventListener('change', () => setRole(form.role.value));
  // There is no server behind the forms. They prepare an email in the visitor's own mail app and
  // say so, rather than claim something was received.
  const MAIL = 'founder@setq.com.au';
  const compose = (subject, lines) => {
    window.location.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.filter((l) => l !== null).join('\n'))}`;
  };
  const SENT = `Your email app has opened with the message. Press send to finish. No email app? Write to ${MAIL}.`;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!ok(form)) {
      note.className = 'note';
      note.textContent = 'Add your name, the second field and an email address.';
      return;
    }
    const role = form.role.value;
    const who = form.name.value.trim();
    const what = form.org.value.trim();
    compose(role === 'investor' ? `Investor brief request: ${what}` : role === 'join' ? `Joining SetQ: ${who}` : `Founding gym application: ${what}`, [
      `Name: ${who}`,
      `${$('#orgLabel').textContent}: ${what}`,
      `Email: ${form.email.value.trim()}`,
      role === 'gym' ? `Pin-loaded machines: ${form.machines.value}` : null,
      '',
      role === 'gym' ? 'We would like to be considered for a founding place.' : role === 'investor' ? 'Please send the investor brief.' : 'I would like to talk about joining.',
    ]);
    note.className = 'note ok';
    note.textContent = SENT;
    $('#receipt').classList.add('stamped');
  });
  const brief = $('#briefForm');
  brief.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = brief.querySelector('.note');
    if (!ok(brief)) {
      n.className = 'note';
      n.textContent = 'Add your name, your firm and an email address.';
      return;
    }
    compose(`Investor brief request: ${brief.org.value.trim()}`, [`Name: ${brief.name.value.trim()}`, `Firm: ${brief.org.value.trim()}`, `Email: ${brief.email.value.trim()}`, '', 'Please send the investor brief.']);
    n.className = 'note ok';
    n.textContent = SENT;
  });

  return { update, session, setRole };
}
