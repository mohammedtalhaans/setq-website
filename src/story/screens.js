import * as THREE from 'three';

export function loadTexture(url) {
  return new Promise((resolve) => {
    new THREE.TextureLoader().load(
      url,
      (t) => resolve(t),
      undefined,
      () => resolve(new THREE.Texture()),
    );
  });
}

const F = '"Hanken Grotesk", system-ui, sans-serif';
const FC = '"Geist Mono", ui-monospace, monospace';

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Hourly use across a full day on a floor that never closes: a morning peak and a larger evening one.
const HOURS = [7, 4, 3, 3, 6, 22, 48, 71, 64, 38, 27, 24, 33, 41, 30, 26, 34, 58, 86, 94, 77, 45, 21, 11];

// The Control screen on the desk display. It is drawn, not captured, so it stays sharp at any size
// and can move: `grow` raises the bars, `now` is the visitor's clock.
export function controlScreen() {
  const W = 2440;
  const H = 1408;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  let last = '';

  function draw(grow = 1, date = new Date()) {
    const hour = date.getHours() + date.getMinutes() / 60;
    const key = grow.toFixed(3) + '|' + Math.floor(hour * 12);
    if (key === last) return;
    last = key;
    c.fillStyle = '#f5f5f7';
    c.fillRect(0, 0, W, H);

    // Sidebar.
    c.fillStyle = '#ebebef';
    c.fillRect(0, 0, 420, H);
    c.fillStyle = '#111214';
    c.font = `600 46px ${F}`;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.strokeStyle = '#111214';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(84, 96, 19, 0, 6.3);
    c.stroke();
    c.beginPath();
    c.moveTo(98, 110);
    c.lineTo(112, 124);
    c.stroke();
    c.fillStyle = '#ff3b2a';
    c.beginPath();
    c.arc(84, 96, 6, 0, 6.3);
    c.fill();
    c.fillStyle = '#111214';
    c.fillText('SetQ', 126, 98);
    c.font = `500 19px ${FC}`;
    c.fillStyle = '#6b6d73';
    c.fillText('SITE', 60, 206);
    rrect(c, 52, 228, 316, 76, 16);
    c.fillStyle = '#fff';
    c.fill();
    c.fillStyle = '#111214';
    c.font = `500 30px ${F}`;
    c.fillText('Northside Strength', 76, 267);
    const nav = ['Today', 'Live floor', 'Utilisation', 'Health', 'Members', 'Control'];
    nav.forEach((n, i) => {
      const y = 372 + i * 84;
      if (i === 0) {
        rrect(c, 52, y - 36, 316, 72, 16);
        c.fillStyle = '#dcdce2';
        c.fill();
      }
      c.fillStyle = i === 0 ? '#111214' : '#55575d';
      c.font = `${i === 0 ? 600 : 400} 32px ${F}`;
      c.fillText(n, 82, y + 2);
    });

    // Header.
    const X = 492;
    c.fillStyle = '#111214';
    c.font = `300 84px ${F}`;
    c.fillText('Today', X, 112);
    c.font = `400 30px ${F}`;
    c.fillStyle = '#55575d';
    const day = date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
    const time = date.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
    c.fillText(`${day}   ${time}`, X + 4, 178);
    c.textAlign = 'right';
    c.fillStyle = '#1f9d55';
    c.beginPath();
    c.arc(W - 176, 110, 9, 0, 6.3);
    c.fill();
    c.fillStyle = '#111214';
    c.font = `500 30px ${F}`;
    c.fillText('Live', W - 76, 112);
    c.textAlign = 'left';

    // Tiles.
    const tiles = [
      ['Free now', '7', 'of 12 machines'],
      ['Sets today', Math.round(3586 * grow).toLocaleString('en-AU'), 'across the floor'],
      ['Reps today', Math.round(37555 * grow).toLocaleString('en-AU'), 'every one logged'],
      ['Needs attention', '2', 'before a member notices'],
    ];
    const tw = (W - X - 76 - 3 * 28) / 4;
    tiles.forEach((t, i) => {
      const x = X + i * (tw + 28);
      rrect(c, x, 236, tw, 236, 28);
      c.fillStyle = '#fff';
      c.fill();
      c.fillStyle = '#55575d';
      c.font = `500 20px ${FC}`;
      c.fillText(t[0].toUpperCase(), x + 36, 288);
      c.fillStyle = i === 3 ? '#ff3b2a' : '#111214';
      c.font = `300 96px ${F}`;
      c.fillText(t[1], x + 34, 372);
      c.fillStyle = '#6b6d73';
      c.font = `400 26px ${F}`;
      c.fillText(t[2], x + 36, 438);
    });

    // Utilisation chart.
    const cw = (W - X - 76) * 0.64;
    const cx = X;
    const cy = 504;
    const ch = H - cy - 64;
    rrect(c, cx, cy, cw, ch, 28);
    c.fillStyle = '#fff';
    c.fill();
    c.fillStyle = '#111214';
    c.font = `500 38px ${F}`;
    c.fillText('Utilisation by hour', cx + 40, cy + 66);
    c.fillStyle = '#6b6d73';
    c.font = `400 26px ${F}`;
    c.fillText('Share of machines in use. Today against a usual day.', cx + 40, cy + 112);
    const gx = cx + 64;
    const gy = cy + 168;
    const gw = cw - 128;
    const gh = ch - 168 - 96;
    c.strokeStyle = '#e6e6ea';
    c.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      const y = gy + gh - (gh * i) / 4;
      c.beginPath();
      c.moveTo(gx, y);
      c.lineTo(gx + gw, y);
      c.stroke();
    }
    const bw = gw / HOURS.length;
    HOURS.forEach((v, i) => {
      const h0 = i;
      const past = h0 + 1 <= hour;
      const part = h0 < hour && !past ? hour - h0 : past ? 1 : 0;
      const delay = i / HOURS.length;
      const g = Math.max(0, Math.min(1, (grow - delay * 0.6) / 0.4));
      const e = 1 - Math.pow(1 - g, 3);
      const hgt = (gh * v * e) / 100;
      // The usual day, pale.
      rrect(c, gx + i * bw + bw * 0.16, gy + gh - hgt, bw * 0.68, hgt, Math.min(10, hgt / 2));
      c.fillStyle = '#d5d6dc';
      c.fill();
      // Today, up to now.
      if (part > 0) {
        const today = hgt * (0.9 + 0.2 * Math.sin(i * 2.3)) * (past ? 1 : part);
        rrect(c, gx + i * bw + bw * 0.16, gy + gh - today, bw * 0.68, today, Math.min(10, today / 2));
        c.fillStyle = '#1b1c1f';
        c.fill();
      }
      if (i % 3 === 0) {
        c.fillStyle = '#6b6d73';
        c.font = `500 19px ${FC}`;
        c.textAlign = 'center';
        const lab = h0 === 0 ? '12 AM' : h0 === 12 ? '12 PM' : h0 < 12 ? `${h0} AM` : `${h0 - 12} PM`;
        c.fillText(lab, gx + i * bw + bw / 2, gy + gh + 40);
        c.textAlign = 'left';
      }
    });
    // Now.
    const hx = gx + (Math.min(23.98, hour) / HOURS.length) * gw;
    c.strokeStyle = '#ff3b2a';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(hx, gy - 26);
    c.lineTo(hx, gy + gh + 8);
    c.stroke();
    c.fillStyle = '#ff3b2a';
    c.font = `500 19px ${FC}`;
    c.textAlign = hx > gx + gw - 120 ? 'right' : 'left';
    c.fillText('NOW', hx + (hx > gx + gw - 120 ? -14 : 14), gy - 14);
    c.textAlign = 'left';

    // Right column.
    const rx = cx + cw + 28;
    const rw = W - 76 - rx;
    const rh = (ch - 28) / 2;
    rrect(c, rx, cy, rw, rh, 28);
    c.fillStyle = '#fff';
    c.fill();
    c.fillStyle = '#111214';
    c.font = `500 38px ${F}`;
    c.fillText('Earning their floor space', rx + 40, cy + 66);
    const rank = [['Lat pulldown 1', 92], ['Chest press 1', 84], ['Leg press 2', 77], ['Seated row 1', 58], ['Hip abductor 1', 14]];
    rank.forEach((r, i) => {
      const y = cy + 132 + i * ((rh - 160) / 4.4);
      c.fillStyle = '#3d3f43';
      c.font = `400 28px ${F}`;
      c.fillText(r[0], rx + 40, y);
      rrect(c, rx + 300, y - 9, rw - 420, 18, 9);
      c.fillStyle = '#eeeef1';
      c.fill();
      rrect(c, rx + 300, y - 9, Math.max(18, ((rw - 420) * r[1] * Math.min(1, grow * 1.2)) / 100), 18, 9);
      c.fillStyle = i === 4 ? '#ff3b2a' : '#1b1c1f';
      c.fill();
      c.fillStyle = '#55575d';
      c.textAlign = 'right';
      c.fillText(`${Math.round(r[1] * Math.min(1, grow * 1.2))}%`, rx + rw - 40, y);
      c.textAlign = 'left';
    });
    const sy = cy + rh + 28;
    rrect(c, rx, sy, rw, rh, 28);
    c.fillStyle = '#fff';
    c.fill();
    c.fillStyle = '#111214';
    c.font = `500 38px ${F}`;
    c.fillText('Service due', rx + 40, sy + 66);
    const svc = [['Cable crossover 1', 'Cable passed 40,000 lifts. Inspect this week.'], ['Leg press 2', 'Sensor at 6%. Charge tonight.'], ['Hip abductor 1', 'Not used in nine days. Worth its space?']];
    svc.forEach((r, i) => {
      const y = sy + 138 + i * ((rh - 150) / 3);
      c.fillStyle = i < 2 ? '#ff3b2a' : '#c9cace';
      c.beginPath();
      c.arc(rx + 52, y - 4, 9, 0, 6.3);
      c.fill();
      c.fillStyle = '#111214';
      c.font = `500 30px ${F}`;
      c.fillText(r[0], rx + 82, y - 4);
      c.fillStyle = '#55575d';
      c.font = `400 26px ${F}`;
      c.fillText(r[1], rx + 82, y + 36);
    });
    tex.needsUpdate = true;
  }
  draw(1);
  return { tex, draw };
}

const FB = '"Barlow Condensed", "Arial Narrow", sans-serif';
const FS = '"Space Mono", ui-monospace, monospace';

// The member app Home, in the app's own print identity: paper, ink, mint and coral.
// Drawn so the floor it shows is the floor in the film: twelve machines, seven free.
export function appScreen() {
  const W = 1170;
  const H = 2532;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const paint = () => {
  const INK = '#15130f';
  const PAPER = '#f3ecdc';
  const MINT = '#c7e6c3';
  const CORAL = '#ef6a4c';
  c.fillStyle = PAPER;
  c.fillRect(0, 0, W, H);
  c.textBaseline = 'alphabetic';

  // Status bar.
  c.fillStyle = INK;
  c.font = `600 50px ${F}`;
  c.fillText(new Date().toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: false }), 96, 122);
  for (let i = 0; i < 4; i++) c.fillRect(858 + i * 17, 118 - i * 8 - 12, 11, 12 + i * 8);
  rrect(c, 962, 84, 78, 38, 11);
  c.lineWidth = 4;
  c.strokeStyle = INK;
  c.stroke();
  rrect(c, 968, 90, 54, 26, 6);
  c.fill();
  c.fillRect(1044, 96, 6, 14);

  // Masthead.
  c.lineWidth = 7;
  c.beginPath();
  c.arc(92, 268, 25, 0, 6.3);
  c.stroke();
  c.beginPath();
  c.moveTo(111, 287);
  c.lineTo(130, 306);
  c.stroke();
  c.fillStyle = '#ff3b2a';
  c.beginPath();
  c.arc(92, 268, 8, 0, 6.3);
  c.fill();
  c.fillStyle = INK;
  c.font = `700 60px ${F}`;
  c.fillText('SetQ', 146, 290);
  c.font = `400 34px ${FS}`;
  c.textAlign = 'right';
  c.fillText(new Date().toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase().replace(',', ''), W - 60, 286);
  c.textAlign = 'left';
  c.fillRect(60, 340, W - 120, 6);

  c.font = `italic 900 236px ${FB}`;
  c.fillText('THE FLOOR', 54, 566);

  // Floor card.
  rrect(c, 60, 640, W - 120, 1010, 20);
  c.fillStyle = MINT;
  c.fill();
  c.lineWidth = 6;
  c.stroke();
  c.fillStyle = INK;
  c.font = `700 32px ${FS}`;
  c.fillText('NORTHSIDE STRENGTH', 104, 724);
  c.textAlign = 'right';
  c.fillText('LIVE', W - 104, 724);
  c.fillStyle = '#ff3b2a';
  c.beginPath();
  c.arc(W - 212, 713, 11, 0, 6.3);
  c.fill();
  c.textAlign = 'left';
  c.fillStyle = INK;
  c.fillRect(60, 762, W - 120, 5);

  c.font = `italic 900 420px ${FB}`;
  c.fillText('7', 96, 1138);
  c.font = `600 56px ${F}`;
  c.fillText('confirmed free', 104, 1236);
  c.font = `400 32px ${FS}`;
  c.fillText('12 TRACKED', 104, 1294);

  // The floor in miniature: four by three, seen from the corner.
  const cx = 742;
  const cy = 880;
  const dx = 66;
  const dy = 34;
  const use = [0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0];
  const P2 = (i, j) => [cx + (i - j) * dx, cy + (i + j) * dy];
  c.lineWidth = 5;
  c.lineJoin = 'round';
  const a0 = P2(-0.6, -0.6);
  const a1 = P2(3.6, -0.6);
  const a2 = P2(3.6, 2.6);
  const a3 = P2(-0.6, 2.6);
  c.beginPath();
  c.moveTo(...a0);
  c.lineTo(...a1);
  c.lineTo(...a2);
  c.lineTo(...a3);
  c.closePath();
  c.fillStyle = PAPER;
  c.fill();
  c.stroke();
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 4; i++) {
      const [x, y] = P2(i, j);
      const hgt = 58;
      const w = 0.3;
      const t0 = P2(i - w, j - w);
      const t1 = P2(i + w, j - w);
      const t2 = P2(i + w, j + w);
      const t3 = P2(i - w, j + w);
      c.fillStyle = INK;
      c.beginPath();
      c.moveTo(t3[0], t3[1]);
      c.lineTo(t2[0], t2[1]);
      c.lineTo(t1[0], t1[1]);
      c.lineTo(t1[0], t1[1] - hgt);
      c.lineTo(t0[0], t0[1] - hgt);
      c.lineTo(t3[0], t3[1] - hgt);
      c.closePath();
      c.fill();
      c.fillStyle = use[j * 4 + i] ? CORAL : PAPER;
      c.beginPath();
      c.moveTo(t0[0], t0[1] - hgt);
      c.lineTo(t1[0], t1[1] - hgt);
      c.lineTo(t2[0], t2[1] - hgt);
      c.lineTo(t3[0], t3[1] - hgt);
      c.closePath();
      c.fill();
      c.stroke();
      void x;
      void y;
    }
  }

  c.setLineDash([14, 12]);
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(60, 1346);
  c.lineTo(W - 60, 1346);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = INK;
  c.font = `600 44px ${F}`;
  c.fillText('Ground floor', 104, 1424);
  c.font = `400 32px ${FS}`;
  c.textAlign = 'right';
  c.fillText('MODEL', W - 150, 1420);
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(W - 132, 1424);
  c.lineTo(W - 102, 1394);
  c.moveTo(W - 126, 1394);
  c.lineTo(W - 102, 1394);
  c.lineTo(W - 102, 1418);
  c.stroke();
  c.textAlign = 'left';
  rrect(c, 104, 1472, W - 208, 132, 16);
  c.fillStyle = INK;
  c.fill();
  c.fillStyle = PAPER;
  c.font = `600 50px ${F}`;
  c.fillText('Find a free machine', 150, 1556);
  c.strokeStyle = PAPER;
  c.beginPath();
  c.moveTo(W - 216, 1538);
  c.lineTo(W - 152, 1538);
  c.moveTo(W - 176, 1514);
  c.lineTo(W - 152, 1538);
  c.lineTo(W - 176, 1562);
  c.stroke();
  c.strokeStyle = INK;

  // On now.
  c.fillStyle = INK;
  c.fillRect(60, 1716, W - 120, 6);
  c.font = `italic 900 118px ${FB}`;
  c.fillText('On now', 56, 1858);
  const rows = [['Chest press 1', 'IN USE', CORAL], ['Lat pulldown 2', 'FREE', MINT], ['Leg press 1', 'FREE', MINT]];
  rows.forEach(([name, state, col], i) => {
    const y = 1960 + i * 122;
    c.fillStyle = INK;
    c.font = `600 48px ${F}`;
    c.fillText(name, 64, y);
    c.font = `700 30px ${FS}`;
    const tw = c.measureText(state).width + 44;
    rrect(c, W - 64 - tw, y - 46, tw, 62, 12);
    c.fillStyle = col;
    c.fill();
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = INK;
    c.fillText(state, W - 64 - tw + 22, y - 3);
    c.fillRect(64, y + 38, W - 128, 2);
  });

  // Tabs.
  rrect(c, 96, 2318, W - 192, 150, 28);
  c.fillStyle = INK;
  c.fill();
  rrect(c, 112, 2334, 228, 118, 18);
  c.fillStyle = MINT;
  c.fill();
  ['Home', 'Workout', 'Nutrition', 'Profile'].forEach((t, i) => {
    const x = 226 + i * 240;
    c.fillStyle = i === 0 ? INK : PAPER;
    c.font = `600 32px ${F}`;
    c.textAlign = 'center';
    c.fillText(t, x, 2430);
    c.beginPath();
    if (i === 0) {
      c.moveTo(x - 24, 2388);
      c.lineTo(x, 2362);
      c.lineTo(x + 24, 2388);
      c.lineTo(x + 24, 2394);
      c.lineTo(x - 24, 2394);
      c.closePath();
      c.fill();
    } else {
      c.arc(x, 2376, 17, 0, 6.3);
      c.lineWidth = 5;
      c.strokeStyle = PAPER;
      c.stroke();
      c.strokeStyle = INK;
    }
  });
  c.textAlign = 'left';
  };
  paint();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // The condensed and mono faces are not needed for the first frame, so they load after it.
  // Until they arrive the screen is drawn with fallbacks; this draws it again with the real ones.
  tex.userData.repaint = () => {
    paint();
    tex.needsUpdate = true;
  };
  return tex;
}
