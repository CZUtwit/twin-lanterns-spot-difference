// scenes.js — six hand-drawn festival scenes. Each scene paints itself twice:
// variant 0 is the original, variant 1 is the twin with its differences applied.
// Every difference is declared once in `diffs` (centre + radius for clicks)
// and painted by the scene's own draw function, so what you see is what you hunt.

export const PANEL_W = 560;
let animNow = 0;
export function setAnimTime(now) { animNow = now; }
export const PANEL_H = 420;

// Deterministic little RNG so both panels share identical stars and snow.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function sky(g, stops) {
  const grad = g.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  g.fillStyle = grad;
  g.fillRect(0, 0, PANEL_W, PANEL_H);
}

function stars(g, seed, count, maxY, alpha = 0.9) {
  const rnd = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * PANEL_W, y = rnd() * maxY, r = 0.7 + rnd() * 1.5;
    g.globalAlpha = alpha * (0.35 + rnd() * 0.65);
    g.fillStyle = '#fff6dd';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

function moon(g, x, y, r, crescent) {
  g.save();
  g.shadowColor = 'rgba(255,236,180,.85)'; g.shadowBlur = 26;
  g.fillStyle = '#ffedb8';
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.restore();
  if (crescent) {
    g.fillStyle = 'rgba(43,32,86,1)';
    g.beginPath(); g.arc(x + r * 0.55, y - r * 0.28, r * 0.86, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = 'rgba(214,178,106,.55)';
    for (const [dx, dy, dr] of [[-0.3, 0.1, 0.16], [0.25, -0.3, 0.12], [0.1, 0.38, 0.1]]) {
      g.beginPath(); g.arc(x + dx * r, y + dy * r, dr * r, 0, Math.PI * 2); g.fill();
    }
  }
}

function hill(g, baseY, amp, color, seed) {
  const rnd = seeded(seed);
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, PANEL_H);
  for (let x = 0; x <= PANEL_W; x += 40) {
    g.lineTo(x, baseY - Math.sin(x * 0.011 + seed) * amp - rnd() * amp * 0.5);
  }
  g.lineTo(PANEL_W, PANEL_H); g.closePath(); g.fill();
}

function lantern(g, x, y, r, body, glow = true) {
  if (glow) {
    const halo = g.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
    const flicker = 0.42 + Math.sin(animNow / 340 + x * 0.7 + y) * 0.1;
    halo.addColorStop(0, `rgba(255,190,90,${flicker})`);
    halo.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = halo;
    g.beginPath(); g.arc(x, y, r * 2.6, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = body;
  g.beginPath(); g.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(90,40,10,.45)'; g.lineWidth = 1.4;
  for (const k of [-0.45, 0, 0.45]) {
    g.beginPath(); g.ellipse(x, y, Math.abs(r * 0.82 * (1 - Math.abs(k))) + 1, r, 0, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = '#7a4a1f';
  g.fillRect(x - r * 0.34, y - r - 4, r * 0.68, 5);
  g.fillRect(x - r * 0.34, y + r - 1, r * 0.68, 5);
  g.strokeStyle = '#d9a441'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x, y + r + 4); g.lineTo(x, y + r + 13); g.stroke();
}

function lanternString(g, x1, y1, x2, y2, sag, count, colors, r = 13, skip = -1) {
  g.strokeStyle = 'rgba(20,14,40,.8)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x1, y1);
  g.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2); g.stroke();
  for (let i = 0; i < count; i++) {
    if (i === skip) continue;
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag * 2) + t * t * y2;
    g.strokeStyle = 'rgba(20,14,40,.8)';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 8); g.stroke();
    lantern(g, x, y + 8 + r, r, colors[i % colors.length]);
  }
}

function house(g, x, y, w, h, wall, roof, litWindows, seed) {
  g.fillStyle = wall; g.fillRect(x, y, w, h);
  g.fillStyle = roof;
  g.beginPath();
  g.moveTo(x - 8, y + 2); g.lineTo(x + w / 2, y - h * 0.42); g.lineTo(x + w + 8, y + 2);
  g.closePath(); g.fill();
  const rnd = seeded(seed);
  const cols = Math.max(2, Math.floor(w / 26)), rows = Math.max(1, Math.floor(h / 34));
  for (let rI = 0; rI < rows; rI++) for (let cI = 0; cI < cols; cI++) {
    const wx = x + 10 + cI * ((w - 20) / Math.max(1, cols - 1 || 1)) - 6;
    const wy = y + 14 + rI * 32;
    const lit = litWindows.includes(rI * cols + cI) || rnd() > 0.72;
    g.fillStyle = lit ? '#ffd166' : '#2b2450';
    g.fillRect(wx, wy, 13, 17);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(wx, wy, 13, 17);
  }
}

function pine(g, x, y, s, color = '#173d33', snow = false) {
  g.fillStyle = '#4a3220'; g.fillRect(x - 3 * s, y - 16 * s, 6 * s, 16 * s);
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s, top = y - (30 + i * 22) * s;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - w / 2, top + 26 * s); g.lineTo(x, top); g.lineTo(x + w / 2, top + 26 * s);
    g.closePath(); g.fill();
    if (snow) {
      g.fillStyle = 'rgba(240,248,255,.9)';
      g.beginPath();
      g.moveTo(x - w * 0.22, top + 12 * s); g.lineTo(x, top); g.lineTo(x + w * 0.22, top + 12 * s);
      g.closePath(); g.fill();
    }
  }
}

function person(g, x, y, s, coat, hat = null) {
  g.fillStyle = coat;
  g.beginPath(); g.ellipse(x, y - 16 * s, 9 * s, 17 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2c79b';
  g.beginPath(); g.arc(x, y - 38 * s, 7.5 * s, 0, Math.PI * 2); g.fill();
  if (hat) {
    g.fillStyle = hat;
    g.beginPath(); g.ellipse(x, y - 43 * s, 12 * s, 4 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(x - 7 * s, y - 52 * s, 14 * s, 9 * s);
  }
}

function cat(g, x, y, s, color = '#191233') {
  g.fillStyle = color;
  g.beginPath(); g.ellipse(x, y, 13 * s, 8 * s, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(x + 12 * s, y - 6 * s, 6.5 * s, 0, Math.PI * 2); g.fill();
  for (const d of [-4, 3]) {
    g.beginPath();
    g.moveTo(x + (12 + d) * s, y - 11 * s);
    g.lineTo(x + (14 + d) * s, y - 18 * s);
    g.lineTo(x + (17 + d) * s, y - 10 * s);
    g.closePath(); g.fill();
  }
  g.strokeStyle = color; g.lineWidth = 3.4 * s; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 12 * s, y - 2 * s);
  g.quadraticCurveTo(x - 22 * s, y - 12 * s, x - 17 * s, y - 20 * s); g.stroke();
}

/* ================= Scene 1 — Lantern Market ================= */
const market = {
  id: 'market', name: 'Lantern Market', sub: 'Opening night of the festival', time: 150,
  diffs: [
    { x: 472, y: 60, r: 34, label: 'the moon changed its face' },
    { x: 148, y: 128, r: 34, label: 'the big lantern turned teal' },
    { x: 517, y: 105, r: 28, label: 'a lantern went missing from the string' },
    { x: 496, y: 186, r: 30, label: 'the roof cat wandered off' },
    { x: 92, y: 292, r: 36, label: 'the stall awning changed colour' },
    { x: 262, y: 268, r: 30, label: 'the shop sign swapped its emblem' },
    { x: 408, y: 352, r: 32, label: 'someone lost their umbrella' },
  ],
  draw(g, alt) {
    sky(g, [[0, '#241a52'], [0.45, '#5b2a63'], [0.75, '#b34a5e'], [1, '#e8835a']]);
    stars(g, 11, 70, 150);
    moon(g, 472, 60, 30, alt);
    hill(g, 238, 26, '#3a2560', 5);
    // rooftops
    house(g, 18, 196, 108, 96, '#4b3068', '#2c1c4e', [0, 3], 21);
    house(g, 300, 210, 118, 88, '#553672', '#331f58', [1, 4], 22);
    house(g, 448, 222, 96, 78, '#4b3068', '#2c1c4e', [2], 23);
    if (!alt) cat(g, 496, 188, 1.05);
    // lantern strings
    lanternString(g, -10, 66, 300, 96, 26, 7, ['#ff6b4a', '#ffb340', '#ff8fab', '#2ec4b6']);
    lanternString(g, 250, 84, 570, 60, 30, 7, ['#ffb340', '#ff6b4a', '#ffd166', '#ff8fab'], 13, alt ? 5 : -1);
    lanternString(g, 60, 168, 500, 150, 22, 8, ['#ffd166', '#ff8fab', '#ffb340', '#ff6b4a'], 11);
    // hero lantern
    g.strokeStyle = 'rgba(20,14,40,.85)'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(148, 52); g.lineTo(148, 96); g.stroke();
    lantern(g, 148, 128, 30, alt ? '#2ec4b6' : '#ff5a3c');
    // street
    g.fillStyle = '#2e1d4e'; g.fillRect(0, 330, PANEL_W, 90);
    g.fillStyle = 'rgba(255,190,110,.16)';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(40 + i * 62, 382, 26, 7, 0, 0, Math.PI * 2); g.fill(); }
    // stalls
    const stall = (x, awningA, awningB) => {
      g.fillStyle = '#5a3a22'; g.fillRect(x, 300, 118, 52);
      g.fillStyle = '#7a4f2a'; g.fillRect(x + 6, 316, 106, 8);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? awningA : awningB;
        g.beginPath();
        g.moveTo(x - 6 + i * 21, 300); g.lineTo(x + 4 + i * 21, 272);
        g.lineTo(x + 25 + i * 21, 272); g.lineTo(x + 15 + i * 21, 300);
        g.closePath(); g.fill();
      }
      const goods = ['#ffb340', '#ff6b4a', '#2ec4b6', '#ffd166', '#ff8fab'];
      for (let i = 0; i < 5; i++) {
        g.fillStyle = goods[i];
        g.beginPath(); g.arc(x + 18 + i * 21, 310, 8, 0, Math.PI * 2); g.fill();
      }
    };
    stall(34, alt ? '#2ec4b6' : '#ff6b4a', '#fff1d6');
    stall(408, '#7c5cd6', '#fff1d6');
    // sign board with emblem
    g.fillStyle = '#3a2560'; g.fillRect(232, 238, 60, 62);
    g.strokeStyle = '#ffb340'; g.lineWidth = 3; g.strokeRect(232, 238, 60, 62);
    g.fillStyle = '#ffd166';
    if (alt) {
      g.beginPath(); g.arc(262, 268, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a2560';
      g.beginPath(); g.arc(270, 262, 12.5, 0, Math.PI * 2); g.fill();
    } else {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 8 : 18;
        const px = 262 + Math.cos(a) * r, py = 268 + Math.sin(a) * r;
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath(); g.fill();
    }
    // crowd
    person(g, 196, 392, 1.15, '#2ec4b6', '#ffd166');
    person(g, 238, 398, 1.0, '#ff8fab');
    person(g, 322, 394, 1.2, '#7c5cd6', '#ff6b4a');
    person(g, 366, 400, 0.95, '#ffd166');
    person(g, 408, 396, 1.1, '#ff6b4a');
    if (!alt) {
      g.fillStyle = '#2ec4b6';
      g.beginPath(); g.arc(408, 352, 34, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2;
      for (const dx of [-20, 0, 20]) {
        g.beginPath(); g.moveTo(408, 318); g.lineTo(408 + dx, 352); g.stroke();
      }
      g.strokeStyle = '#5a3a22'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(408, 318); g.lineTo(408, 386); g.stroke();
    }
    person(g, 492, 394, 1.05, '#4a7dd6', '#fff1d6');
  },
};

/* ================= Scene 2 — Harbor at Dusk ================= */
const harbor = {
  id: 'harbor', name: 'Harbor at Dusk', sub: 'The fishing fleet comes home', time: 165,
  diffs: [
    { x: 118, y: 96, r: 30, label: 'the lighthouse beam went dark' },
    { x: 300, y: 232, r: 36, label: 'the big sail lost its stripe' },
    { x: 452, y: 120, r: 30, label: 'two gulls flew away' },
    { x: 196, y: 300, r: 30, label: 'the little boat changed its flag' },
    { x: 495, y: 341, r: 32, label: 'a crate vanished from the dock' },
    { x: 84, y: 352, r: 30, label: 'the anchor sign turned into a wheel' },
    { x: 372, y: 84, r: 30, label: 'the sun sank a little lower' },
    { x: 262, y: 368, r: 30, label: 'a buoy bobbed away' },
  ],
  draw(g, alt) {
    sky(g, [[0, '#2b2a63'], [0.5, '#8a4a72'], [0.78, '#e0705a'], [1, '#f4a259']]);
    stars(g, 31, 46, 110, 0.7);
    // sun
    const sunY = alt ? 100 : 84;
    const glow = g.createRadialGradient(372, sunY, 8, 372, sunY, 92);
    glow.addColorStop(0, 'rgba(255,190,110,.75)'); glow.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(372, sunY, 92, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(372, sunY, 34, 0, Math.PI * 2); g.fill();
    // headland + lighthouse
    g.fillStyle = '#33255c';
    g.beginPath(); g.moveTo(0, 420); g.lineTo(0, 250); g.quadraticCurveTo(90, 205, 168, 258);
    g.lineTo(196, 420); g.closePath(); g.fill();
    g.fillStyle = '#f4ead8';
    g.beginPath(); g.moveTo(102, 232); g.lineTo(108, 130); g.lineTo(130, 130); g.lineTo(136, 232);
    g.closePath(); g.fill();
    g.fillStyle = '#d64541';
    g.beginPath(); g.moveTo(105, 196); g.lineTo(133, 196); g.lineTo(131.5, 168); g.lineTo(106.5, 168);
    g.closePath(); g.fill();
    g.fillStyle = '#2b2450'; g.fillRect(104, 112, 30, 20);
    g.fillStyle = alt ? '#57489b' : '#ffe9a8'; g.fillRect(110, 116, 18, 13);
    g.fillStyle = '#d64541';
    g.beginPath(); g.moveTo(100, 112); g.lineTo(119, 94); g.lineTo(138, 112); g.closePath(); g.fill();
    if (!alt) {
      const beam = g.createLinearGradient(128, 122, 330, 90);
      beam.addColorStop(0, 'rgba(255,233,168,.5)'); beam.addColorStop(1, 'rgba(255,233,168,0)');
      g.fillStyle = beam;
      g.beginPath(); g.moveTo(128, 114); g.lineTo(336, 66); g.lineTo(336, 128); g.lineTo(128, 130);
      g.closePath(); g.fill();
    }
    // sea
    const sea = g.createLinearGradient(0, 258, 0, 420);
    sea.addColorStop(0, '#7a4a72'); sea.addColorStop(0.35, '#3d3a7d'); sea.addColorStop(1, '#232058');
    g.fillStyle = sea; g.fillRect(0, 258, PANEL_W, 162);
    const rnd = seeded(77);
    g.strokeStyle = 'rgba(255,205,150,.5)'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (let i = 0; i < 42; i++) {
      const x = 190 + rnd() * 360, y = 268 + rnd() * 140, w = 12 + rnd() * 30;
      g.globalAlpha = 0.25 + rnd() * 0.55;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
    }
    g.globalAlpha = 1;
    // sun path on water
    g.fillStyle = 'rgba(255,190,110,.35)';
    for (let i = 0; i < 7; i++) {
      const w = 26 + i * 9;
      g.beginPath(); g.ellipse(372 + (i % 2 ? 6 : -6), 272 + i * 19, w, 4.5, 0, 0, Math.PI * 2); g.fill();
    }
    // big boat
    const boat = (x, y, s, sail, stripe, flag) => {
      g.strokeStyle = '#3a2a1c'; g.lineWidth = 4 * s;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 108 * s); g.stroke();
      g.fillStyle = sail;
      g.beginPath(); g.moveTo(x + 4 * s, y - 104 * s); g.lineTo(x + 4 * s, y - 14 * s);
      g.lineTo(x + 58 * s, y - 14 * s); g.closePath(); g.fill();
      if (stripe) {
        g.fillStyle = stripe;
        g.beginPath(); g.moveTo(x + 4 * s, y - 58 * s); g.lineTo(x + 33 * s, y - 58 * s);
        g.lineTo(x + 44 * s, y - 38 * s); g.lineTo(x + 4 * s, y - 38 * s); g.closePath(); g.fill();
      }
      g.fillStyle = '#e8dcc4';
      g.beginPath(); g.moveTo(x - 4 * s, y - 96 * s); g.lineTo(x - 4 * s, y - 14 * s);
      g.lineTo(x - 40 * s, y - 14 * s); g.closePath(); g.fill();
      g.fillStyle = flag;
      g.beginPath(); g.moveTo(x, y - 108 * s); g.lineTo(x + 22 * s, y - 101 * s);
      g.lineTo(x, y - 94 * s); g.closePath(); g.fill();
      g.fillStyle = '#6b4226';
      g.beginPath(); g.moveTo(x - 52 * s, y); g.lineTo(x + 66 * s, y);
      g.lineTo(x + 48 * s, y + 24 * s); g.lineTo(x - 34 * s, y + 24 * s); g.closePath(); g.fill();
      g.fillStyle = '#8a5a33'; g.fillRect(x - 52 * s, y - 5 * s, 118 * s, 7 * s);
    };
    boat(288, 308, 1.05, '#fff4de', alt ? null : '#d64541', '#ffb340');
    boat(196, 348, 0.62, '#ffe9c9', '#2ec4b6', alt ? '#2ec4b6' : '#d64541');
    boat(470, 292, 0.5, '#f4ead8', '#7c5cd6', '#ff8fab');
    // gulls
    const gull = (x, y, s) => {
      g.strokeStyle = '#fff6dd'; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 13 * s, y);
      g.quadraticCurveTo(x - 4 * s, y - 8 * s, x, y);
      g.quadraticCurveTo(x + 4 * s, y - 8 * s, x + 13 * s, y); g.stroke();
    };
    gull(430, 104, 1); gull(468, 128, 0.8); gull(404, 140, 0.7);
    if (!alt) { gull(452, 88, 0.9); gull(492, 108, 0.75); }
    // buoy
    if (!alt) {
      g.fillStyle = '#d64541';
      g.beginPath(); g.moveTo(262, 352); g.lineTo(274, 378); g.lineTo(250, 378); g.closePath(); g.fill();
      g.fillStyle = '#fff4de'; g.fillRect(254, 364, 16, 6);
      g.fillStyle = '#ffd166'; g.beginPath(); g.arc(262, 348, 5, 0, Math.PI * 2); g.fill();
    }
    // dock
    g.fillStyle = '#4a3220'; g.fillRect(420, 356, 140, 14);
    for (const px of [438, 492, 540]) g.fillRect(px, 356, 10, 52);
    const crate = (x, y, s) => {
      g.fillStyle = '#8a5a33'; g.fillRect(x, y, 34 * s, 30 * s);
      g.strokeStyle = '#5a3a22'; g.lineWidth = 2.4; g.strokeRect(x, y, 34 * s, 30 * s);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34 * s, y + 30 * s);
      g.moveTo(x + 34 * s, y); g.lineTo(x, y + 30 * s); g.stroke();
    };
    crate(440, 326, 1);
    if (!alt) crate(478, 326, 1);
    crate(458, 298, 0.85);
    // sign post
    g.fillStyle = '#3a2a1c'; g.fillRect(80, 330, 7, 66);
    g.fillStyle = '#f4ead8'; g.beginPath(); g.arc(84, 352, 24, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#6b4226'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = '#2b3a67'; g.lineWidth = 4; g.lineCap = 'round';
    if (alt) {
      g.beginPath(); g.arc(84, 352, 13, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.4;
        g.beginPath(); g.moveTo(84, 352);
        g.lineTo(84 + Math.cos(a) * 19, 352 + Math.sin(a) * 19); g.stroke();
      }
    } else {
      g.beginPath(); g.moveTo(84, 336); g.lineTo(84, 364); g.stroke();
      g.beginPath(); g.moveTo(72, 344); g.lineTo(96, 344); g.stroke();
      g.beginPath(); g.arc(84, 356, 12, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      g.beginPath(); g.arc(84, 336, 4.5, 0, Math.PI * 2); g.stroke();
    }
  },
};

/* ================= Scene 3 — Mountain Village ================= */
const village = {
  id: 'village', name: 'Mountain Village', sub: 'First snow on the high roofs', time: 180,
  diffs: [
    { x: 128, y: 92, r: 34, label: 'the tallest peak lost its snowcap' },
    { x: 428, y: 70, r: 30, label: 'a second moon rose over the ridge' },
    { x: 238, y: 238, r: 30, label: 'the chimney smoke curled the other way' },
    { x: 96, y: 300, r: 30, label: 'a pine tree was felled' },
    { x: 348, y: 286, r: 30, label: 'the cabin door turned red' },
    { x: 472, y: 330, r: 32, label: 'the deer slipped away' },
    { x: 186, y: 356, r: 30, label: 'the bridge lost a lantern' },
    { x: 300, y: 140, r: 28, label: 'the cable car stopped mid-line' },
    { x: 522, y: 263, r: 28, label: 'a window went dark' },
  ],
  draw(g, alt) {
    sky(g, [[0, '#1c2450'], [0.55, '#4a3a72'], [1, '#9a5a7a']]);
    stars(g, 41, 90, 170);
    moon(g, 76, 64, 24, false);
    if (alt) moon(g, 428, 70, 17, true);
    // peaks
    const peak = (x, base, w, h, snowcap) => {
      g.fillStyle = '#3d3568';
      g.beginPath(); g.moveTo(x - w / 2, base); g.lineTo(x, base - h); g.lineTo(x + w / 2, base);
      g.closePath(); g.fill();
      g.fillStyle = '#4c4280';
      g.beginPath(); g.moveTo(x, base - h); g.lineTo(x + w / 2, base); g.lineTo(x, base);
      g.closePath(); g.fill();
      if (snowcap) {
        g.fillStyle = '#eef4ff';
        g.beginPath();
        g.moveTo(x - w * 0.14, base - h * 0.72); g.lineTo(x, base - h); g.lineTo(x + w * 0.14, base - h * 0.72);
        g.lineTo(x + w * 0.05, base - h * 0.78); g.lineTo(x, base - h * 0.7); g.lineTo(x - w * 0.06, base - h * 0.79);
        g.closePath(); g.fill();
      }
    };
    peak(128, 268, 300, 190, !alt);
    peak(340, 268, 330, 150, true);
    peak(512, 268, 240, 120, true);
    // cable car line
    g.strokeStyle = 'rgba(240,230,210,.55)'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(40, 108); g.lineTo(540, 168); g.stroke();
    const carX = alt ? 300 : 392, carY = 108 + (carX - 40) * (60 / 500);
    g.strokeStyle = 'rgba(240,230,210,.8)';
    g.beginPath(); g.moveTo(carX, carY); g.lineTo(carX, carY + 14); g.stroke();
    g.fillStyle = '#d64541'; g.fillRect(carX - 17, carY + 14, 34, 26);
    g.fillStyle = '#ffe9a8'; g.fillRect(carX - 12, carY + 19, 24, 11);
    // snowy ground
    g.fillStyle = '#dfe9f7'; g.fillRect(0, 300, PANEL_W, 120);
    g.fillStyle = '#cddcf2';
    g.beginPath(); g.ellipse(140, 330, 190, 26, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(460, 392, 200, 30, 0, 0, Math.PI * 2); g.fill();
    // cabins
    const cabin = (x, y, w, h, door, windows) => {
      g.fillStyle = '#6b4a2f'; g.fillRect(x, y, w, h);
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x, y + i * h / 4); g.lineTo(x + w, y + i * h / 4); g.stroke(); }
      g.fillStyle = '#4a3220';
      g.beginPath(); g.moveTo(x - 10, y + 3); g.lineTo(x + w / 2, y - h * 0.55); g.lineTo(x + w + 10, y + 3);
      g.closePath(); g.fill();
      g.fillStyle = '#eef4ff';
      g.beginPath(); g.moveTo(x - 10, y + 3); g.lineTo(x + w / 2, y - h * 0.55); g.lineTo(x + w + 10, y + 3);
      g.lineTo(x + w - 2, y + 3); g.lineTo(x + w / 2, y - h * 0.42); g.lineTo(x + 2, y + 3);
      g.closePath(); g.fill();
      g.fillStyle = door; g.fillRect(x + w / 2 - 11, y + h - 38, 22, 38);
      for (const [wx, lit] of windows) {
        g.fillStyle = lit ? '#ffd166' : '#2b2450';
        g.fillRect(x + wx, y + 16, 16, 19);
        g.strokeStyle = '#3a2a1c'; g.strokeRect(x + wx, y + 16, 16, 19);
      }
    };
    cabin(196, 252, 96, 66, '#2ec4b6', [[12, true], [66, true]]);
    cabin(316, 262, 84, 58, alt ? '#d64541' : '#2ec4b6', [[10, true], [56, true]]);
    cabin(452, 238, 92, 62, '#7c5cd6', [[12, true], [62, !alt]]);
    // chimney smoke
    g.fillStyle = '#57489b'; g.fillRect(228, 216, 14, 26);
    g.fillStyle = 'rgba(240,244,255,.85)';
    const curl = alt ? -1 : 1;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(235 + curl * i * 13, 208 - i * 15, 7 + i * 3.4, 0, Math.PI * 2); g.fill();
    }
    // pines
    pine(g, 52, 336, 1.25, '#1d4a3a', true);
    if (!alt) pine(g, 96, 322, 1.0, '#1d4a3a', true);
    pine(g, 150, 344, 0.85, '#1d4a3a', true);
    pine(g, 428, 330, 0.9, '#1d4a3a', true);
    pine(g, 540, 322, 1.1, '#1d4a3a', true);
    // bridge over frozen stream
    g.fillStyle = '#a8c8e8'; g.fillRect(120, 368, 220, 30);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2;
    for (const [x, y, w] of [[150, 378, 44], [220, 388, 56], [286, 376, 36]]) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
    }
    g.strokeStyle = '#6b4226'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.arc(230, 392, 78, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    g.lineWidth = 3.4;
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * (1.14 + i * 0.12);
      g.beginPath();
      g.moveTo(230 + Math.cos(a) * 78, 392 + Math.sin(a) * 78);
      g.lineTo(230 + Math.cos(a) * 94, 392 + Math.sin(a) * 94); g.stroke();
    }
    lantern(g, 158, 338, 10, '#ff6b4a');
    if (!alt) lantern(g, 186, 330, 10, '#ffb340');
    lantern(g, 302, 338, 10, '#ff8fab');
    // deer
    if (!alt) {
      g.fillStyle = '#8a5a3a';
      g.beginPath(); g.ellipse(472, 338, 26, 15, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(496, 318, 8, 14, -0.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(504, 306, 8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8a5a3a'; g.lineWidth = 5; g.lineCap = 'round';
      for (const dx of [-17, -8, 12, 20]) {
        g.beginPath(); g.moveTo(472 + dx, 348); g.lineTo(472 + dx, 374); g.stroke();
      }
      g.strokeStyle = '#d9c8a8'; g.lineWidth = 3;
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(502, 300);
        g.quadraticCurveTo(502 + s * 8, 284, 502 + s * 15, 280); g.stroke();
        g.beginPath(); g.moveTo(502 + s * 6, 289); g.lineTo(502 + s * 13, 286); g.stroke();
      }
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(448, 332, 6, 0, Math.PI * 2); g.fill();
    }
    person(g, 118, 396, 0.95, '#d64541', '#fff1d6');
    person(g, 392, 398, 1.0, '#2b6cb0', '#ffd166');
  },
};

/* ================= Scene 4 — Snow Shrine ================= */
const shrine = {
  id: 'shrine', name: 'Snow Shrine', sub: 'A quiet wish at midnight', time: 195,
  diffs: [
    { x: 280, y: 166, r: 32, label: 'the gate bell turned gold' },
    { x: 108, y: 252, r: 30, label: 'a stone lantern went out' },
    { x: 452, y: 252, r: 30, label: 'the fox statue lost its scarf' },
    { x: 180, y: 96, r: 28, label: 'a prayer ribbon changed colour' },
    { x: 392, y: 330, r: 30, label: 'footprints appeared in the snow' },
    { x: 66, y: 140, r: 30, label: 'the great pine shed its snow' },
    { x: 500, y: 96, r: 30, label: 'the moon hid behind cloud' },
    { x: 280, y: 368, r: 30, label: 'the offering coins doubled' },
    { x: 150, y: 352, r: 28, label: 'a snow rabbit hopped in' },
    { x: 420, y: 168, r: 28, label: 'a crow landed on the beam' },
  ],
  draw(g, alt) {
    sky(g, [[0, '#141c44'], [0.6, '#2c3568'], [1, '#54608f']]);
    stars(g, 53, 110, 200);
    moon(g, 500, 96, 27, false);
    if (alt) {
      g.fillStyle = 'rgba(90,102,150,.92)';
      for (const [x, y, r] of [[478, 96, 24], [506, 86, 28], [528, 100, 20]]) {
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
    hill(g, 300, 20, '#39406e', 9);
    // great pines
    pine(g, 66, 300, 2.5, '#14332c', !alt);
    pine(g, 506, 306, 2.1, '#14332c', true);
    pine(g, 128, 316, 1.3, '#14332c', true);
    // snow ground + path
    g.fillStyle = '#e8eef9'; g.fillRect(0, 318, PANEL_W, 102);
    g.fillStyle = '#cfdaf0';
    g.beginPath(); g.moveTo(238, 420); g.lineTo(268, 318); g.lineTo(296, 318); g.lineTo(330, 420);
    g.closePath(); g.fill();
    g.fillStyle = '#b9c8e4';
    for (let i = 0; i < 5; i++) {
      g.beginPath(); g.ellipse(282, 336 + i * 19, 17 + i * 3, 5.5, 0, 0, Math.PI * 2); g.fill();
    }
    if (alt) {
      g.fillStyle = 'rgba(120,140,190,.65)';
      for (let i = 0; i < 6; i++) {
        g.beginPath(); g.ellipse(392 + (i % 2) * 14 - 7, 300 + i * 13, 6, 9.5, 0.25, 0, Math.PI * 2); g.fill();
      }
    }
    // lantern gate
    g.fillStyle = '#b03a30';
    g.fillRect(196, 150, 17, 172); g.fillRect(347, 150, 17, 172);
    g.beginPath();
    g.moveTo(158, 128); g.quadraticCurveTo(280, 106, 402, 128);
    g.lineTo(402, 146); g.quadraticCurveTo(280, 126, 158, 146);
    g.closePath(); g.fill();
    g.fillRect(186, 168, 188, 13);
    g.fillStyle = '#e8eef9';
    g.beginPath();
    g.moveTo(158, 128); g.quadraticCurveTo(280, 106, 402, 128);
    g.lineTo(402, 135); g.quadraticCurveTo(280, 114, 158, 135);
    g.closePath(); g.fill();
    // hanging bell
    g.strokeStyle = '#7a4a1f'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(280, 140); g.lineTo(280, 156); g.stroke();
    g.fillStyle = alt ? '#ffb340' : '#8a93a8';
    g.beginPath(); g.arc(280, 118 + 52, 17, Math.PI, 0); g.closePath(); g.fill();
    g.fillRect(261, 168, 38, 7);
    g.beginPath(); g.arc(280, 182, 5.5, 0, Math.PI * 2); g.fill();
    // prayer ribbons on the beam
    const ribbons = ['#ff6b4a', '#ffb340', '#2ec4b6', '#ff8fab', '#ffd166'];
    for (let i = 0; i < 5; i++) {
      const x = 168 + i * 14;
      g.fillStyle = i === 1 && alt ? '#7c5cd6' : ribbons[i];
      g.beginPath();
      g.moveTo(x, 84); g.lineTo(x + 9, 84); g.lineTo(x + 9, 110); g.lineTo(x + 4.5, 103);
      g.lineTo(x, 110); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(240,230,210,.7)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(160, 84); g.lineTo(244, 84); g.stroke();
    // crow
    if (alt) {
      g.fillStyle = '#12102a';
      g.beginPath(); g.ellipse(420, 168, 15, 9, -0.25, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(433, 160, 6.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(439, 160); g.lineTo(449, 163); g.lineTo(439, 166); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(407, 172); g.lineTo(390, 184); g.lineTo(404, 180); g.closePath(); g.fill();
    }
    // stone lanterns
    const stoneLantern = (x, lit) => {
      g.fillStyle = '#7d86a0';
      g.fillRect(x - 7, 282, 14, 44);
      g.fillRect(x - 17, 268, 34, 15);
      g.beginPath(); g.moveTo(x - 22, 268); g.lineTo(x, 248); g.lineTo(x + 22, 268);
      g.closePath(); g.fill();
      g.fillStyle = '#e8eef9';
      g.beginPath(); g.moveTo(x - 22, 268); g.lineTo(x, 248); g.lineTo(x + 22, 268);
      g.lineTo(x + 14, 268); g.lineTo(x, 256); g.lineTo(x - 14, 268); g.closePath(); g.fill();
      if (lit) {
        const halo = g.createRadialGradient(x, 275, 3, x, 275, 40);
        halo.addColorStop(0, 'rgba(255,190,90,.65)'); halo.addColorStop(1, 'rgba(255,190,90,0)');
        g.fillStyle = halo; g.beginPath(); g.arc(x, 275, 40, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffd98a'; g.fillRect(x - 8, 270, 16, 11);
      } else {
        g.fillStyle = '#39406e'; g.fillRect(x - 8, 270, 16, 11);
      }
    };
    stoneLantern(108, !alt);
    stoneLantern(452, true);
    // fox statue with scarf
    g.fillStyle = '#8a93a8';
    g.fillRect(432, 296, 42, 26);
    g.beginPath(); g.ellipse(453, 282, 15, 17, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(453, 258, 11, 0, Math.PI * 2); g.fill();
    for (const d of [-8, 5]) {
      g.beginPath(); g.moveTo(453 + d, 252); g.lineTo(453 + d + 3, 236);
      g.lineTo(453 + d + 8, 251); g.closePath(); g.fill();
    }
    g.beginPath(); g.ellipse(474, 288, 8, 16, 0.6, 0, Math.PI * 2); g.fill();
    if (!alt) {
      g.fillStyle = '#d64541';
      g.fillRect(440, 266, 27, 9);
      g.fillRect(460, 272, 9, 20);
    }
    // offering box + coins
    g.fillStyle = '#6b4226'; g.fillRect(244, 356, 74, 30);
    g.fillStyle = '#8a5a33'; g.fillRect(240, 348, 82, 11);
    g.fillStyle = '#ffd166';
    const coins = alt ? 8 : 4;
    for (let i = 0; i < coins; i++) {
      g.beginPath(); g.arc(256 + i * 8.5, 368 - (i % 2) * 5, 5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#c9932b'; g.lineWidth = 1.2; g.stroke();
    }
    // snow rabbit
    if (alt) {
      g.fillStyle = '#f4f8ff';
      g.beginPath(); g.ellipse(150, 358, 17, 12, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(166, 348, 9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(162, 330, 4, 13, -0.2, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(171, 331, 4, 12, 0.25, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2b2450';
      g.beginPath(); g.arc(169, 347, 1.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff8fab';
      g.beginPath(); g.arc(174, 351, 2, 0, Math.PI * 2); g.fill();
    }
    // falling snow
    const rnd = seeded(97);
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = 0.35 + rnd() * 0.6;
      g.beginPath(); g.arc(rnd() * PANEL_W, rnd() * PANEL_H, 1 + rnd() * 2.2, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  },
};

/* ================= Scene 5 — Garden Teahouse ================= */
const garden = {
  id: 'garden', name: 'Garden Teahouse', sub: 'Koi, maple shade and warm tea', time: 210,
  diffs: [
    { x: 120, y: 118, r: 34, label: 'the maple turned green' },
    { x: 350, y: 223, r: 32, label: 'the teahouse curtain changed colour' },
    { x: 418, y: 376, r: 32, label: 'a koi fish swam off' },
    { x: 196, y: 330, r: 30, label: 'the frog left its stone' },
    { x: 486, y: 130, r: 30, label: 'the paper umbrella closed' },
    { x: 262, y: 344, r: 28, label: 'a stepping stone sank' },
    { x: 84, y: 262, r: 28, label: 'the bamboo fountain tipped' },
    { x: 392, y: 96, r: 28, label: 'a dragonfly landed on the roof' },
    { x: 150, y: 392, r: 28, label: 'a lily bloomed' },
    { x: 512, y: 372, r: 28, label: 'the tea tray lost a cup' },
  ],
  draw(g, alt) {
    sky(g, [[0, '#2a2a5e'], [0.6, '#5e3a63'], [1, '#a85a63']]);
    stars(g, 61, 60, 140, 0.75);
    moon(g, 66, 56, 22, true);
    hill(g, 240, 22, '#33305e', 13);
    // garden ground
    g.fillStyle = '#2e4a3a'; g.fillRect(0, 262, PANEL_W, 158);
    g.fillStyle = '#38573f';
    for (const [x, y, r] of [[70, 300, 70], [500, 290, 80], [300, 410, 130]]) {
      g.beginPath(); g.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2); g.fill();
    }
    // pond
    const pond = g.createLinearGradient(0, 296, 0, 420);
    pond.addColorStop(0, '#3d5a8a'); pond.addColorStop(1, '#24355e');
    g.fillStyle = pond;
    g.beginPath(); g.ellipse(310, 366, 248, 58, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(180,220,255,.45)'; g.lineWidth = 2;
    for (const [x, y, w] of [[150, 352, 52], [330, 398, 70], [440, 346, 44], [240, 372, 38]]) {
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke();
    }
    // koi
    const koi = (x, y, s, body, flip) => {
      g.save(); g.translate(x, y); g.scale(flip * s, s);
      g.fillStyle = body;
      g.beginPath(); g.ellipse(0, 0, 21, 8.5, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-19, 0); g.lineTo(-32, -10); g.lineTo(-32, 10); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)';
      g.beginPath(); g.ellipse(6, -2, 8, 4.5, 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1c1838';
      g.beginPath(); g.arc(15, -2.5, 2.2, 0, Math.PI * 2); g.fill();
      g.restore();
    };
    koi(452, 300 + 52, 1, '#ff7a3c', 1);
    if (!alt) koi(418, 376, 0.8, '#fff4de', -1);
    koi(238, 396, 0.9, '#ffd166', 1);
    // lily pads
    const lily = (x, y, r, bloom) => {
      g.fillStyle = '#2e7d5b';
      g.beginPath(); g.moveTo(x, y);
      g.arc(x, y, r, 0.35, Math.PI * 2 - 0.35); g.closePath(); g.fill();
      if (bloom) {
        g.fillStyle = '#ff8fab';
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.55;
          g.beginPath();
          g.ellipse(x + Math.cos(a) * 7, y - 6 + Math.sin(a) * 4, 5.5, 9, a + Math.PI / 2, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = '#ffd166';
        g.beginPath(); g.arc(x, y - 7, 4, 0, Math.PI * 2); g.fill();
      }
    };
    lily(150, 392, 21, alt);
    lily(508, 398, 17, false);
    lily(96, 356, 14, false);
    // stepping stones
    g.fillStyle = '#8a93a8';
    const stones = [[196, 330], [262, 344], [330, 352], [398, 344]];
    stones.forEach(([x, y], i) => {
      if (alt && i === 1) return;
      g.beginPath(); g.ellipse(x, y, 26, 11, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#a8b2c8';
      g.beginPath(); g.ellipse(x - 4, y - 3, 17, 6.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8a93a8';
    });
    // frog on stone
    if (!alt) {
      g.fillStyle = '#4caf6d';
      g.beginPath(); g.ellipse(196, 318, 14, 10, 0, 0, Math.PI * 2); g.fill();
      for (const dx of [-7, 7]) {
        g.beginPath(); g.arc(196 + dx, 308, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(196 + dx, 307, 3.4, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1c1838'; g.beginPath(); g.arc(196 + dx, 307, 1.8, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#4caf6d';
      }
      g.strokeStyle = '#2e7d4f'; g.lineWidth = 2;
      g.beginPath(); g.arc(196, 318, 8, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
    }
    // teahouse
    g.fillStyle = '#e8dcc4'; g.fillRect(286, 196, 128, 84);
    g.fillStyle = '#5a3a22';
    for (const px of [286, 330, 374, 406]) g.fillRect(px, 196, 8, 84);
    g.fillStyle = alt ? '#2ec4b6' : '#b03a30';
    g.fillRect(300, 206, 100, 34);
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.beginPath(); g.arc(350, 223, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = alt ? '#2ec4b6' : '#b03a30';
    g.beginPath(); g.arc(356, 218, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd98a'; g.fillRect(306, 250, 30, 26); g.fillRect(366, 250, 30, 26);
    g.strokeStyle = '#5a3a22'; g.lineWidth = 2;
    g.strokeRect(306, 250, 30, 26); g.strokeRect(366, 250, 30, 26);
    g.fillStyle = '#3d2c4e';
    g.beginPath();
    g.moveTo(268, 200); g.quadraticCurveTo(350, 158, 432, 200);
    g.lineTo(418, 200); g.quadraticCurveTo(350, 172, 282, 200);
    g.closePath(); g.fill();
    g.fillRect(336, 150, 28, 12);
    if (alt) {
      g.strokeStyle = '#2ec4b6'; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(392, 96); g.lineTo(392, 116); g.stroke();
      g.fillStyle = 'rgba(160,230,255,.75)';
      for (const [dx, dy] of [[-11, -4], [11, -4], [-10, 5], [10, 5]]) {
        g.beginPath(); g.ellipse(392 + dx, 100 + dy, 11, 4, dx > 0 ? 0.5 : -0.5, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#ff6b4a';
      g.beginPath(); g.arc(392, 94, 4.5, 0, Math.PI * 2); g.fill();
    }
    // maple tree
    g.strokeStyle = '#4a3220'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(118, 300); g.quadraticCurveTo(112, 220, 120, 168); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(118, 220); g.quadraticCurveTo(84, 190, 66, 158); g.stroke();
    g.beginPath(); g.moveTo(119, 205); g.quadraticCurveTo(152, 182, 172, 152); g.stroke();
    const leaf = alt ? ['#2e7d5b', '#3f9d6d', '#57b87e'] : ['#d64541', '#e86a4a', '#f08c4a'];
    const rnd = seeded(71);
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * 62;
      const x = 120 + Math.cos(a) * d * 1.25, y = 118 + Math.sin(a) * d * 0.72;
      g.fillStyle = leaf[i % 3];
      g.beginPath(); g.arc(x, y, 13 + rnd() * 12, 0, Math.PI * 2); g.fill();
    }
    // bamboo fountain
    g.strokeStyle = '#7fae5a'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(64, 300); g.lineTo(64, 252); g.stroke();
    g.save(); g.translate(84, 262); g.rotate(alt ? 0.62 : -0.28);
    g.strokeStyle = '#97c46e'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(-26, 0); g.lineTo(30, 0); g.stroke();
    g.restore();
    if (!alt) {
      g.strokeStyle = 'rgba(180,220,255,.85)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(112, 254); g.quadraticCurveTo(118, 282, 112, 306); g.stroke();
    }
    g.fillStyle = '#7d86a0';
    g.beginPath(); g.ellipse(104, 312, 30, 12, 0, 0, Math.PI * 2); g.fill();
    // paper umbrella + bench
    g.fillStyle = '#6b4226'; g.fillRect(448, 252, 92, 10); g.fillRect(456, 262, 9, 30); g.fillRect(524, 262, 9, 30);
    if (alt) {
      g.fillStyle = '#ff8fab';
      g.beginPath(); g.moveTo(486, 96); g.lineTo(496, 196); g.lineTo(478, 196); g.closePath(); g.fill();
      g.strokeStyle = '#5a3a22'; g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(487, 196); g.lineTo(487, 258); g.stroke();
    } else {
      g.fillStyle = '#ff8fab';
      g.beginPath(); g.arc(486, 158, 58, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(140,40,70,.5)'; g.lineWidth = 2;
      for (const dx of [-38, -19, 0, 19, 38]) {
        g.beginPath(); g.moveTo(486, 100); g.lineTo(486 + dx, 158); g.stroke();
      }
      g.fillStyle = '#fff4de';
      g.beginPath(); g.arc(486, 130, 13, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#5a3a22'; g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(486, 100); g.lineTo(486, 258); g.stroke();
    }
    person(g, 474, 252, 0.92, '#7c5cd6');
    // tea tray
    g.fillStyle = '#5a3a22'; g.fillRect(484, 380, 56, 8);
    const cup = (x) => {
      g.fillStyle = '#fff4de'; g.fillRect(x, 366, 15, 14);
      g.fillStyle = '#c98a4a'; g.fillRect(x + 2, 368, 11, 4);
    };
    cup(492);
    if (!alt) cup(516);
    lanternString(g, 180, 66, 470, 52, 20, 6, ['#ffb340', '#ff8fab', '#ffd166'], 10);
  },
};

/* ================= Scene 6 — Desert Oasis ================= */
const oasis = {
  id: 'oasis', name: 'Desert Oasis', sub: 'Campfire under the milky way', time: 225,
  diffs: [
    { x: 300, y: 74, r: 36, label: 'the milky way shifted' },
    { x: 107, y: 182, r: 32, label: 'a palm lost its coconuts' },
    { x: 440, y: 236, r: 34, label: 'the tent flap opened' },
    { x: 210, y: 322, r: 34, label: 'the camel sat down' },
    { x: 356, y: 352, r: 30, label: 'the campfire burned blue' },
    { x: 128, y: 368, r: 28, label: 'a jar cracked open' },
    { x: 512, y: 120, r: 28, label: 'a shooting star streaked by' },
    { x: 262, y: 292, r: 34, label: 'the oasis pool shrank' },
    { x: 60, y: 300, r: 28, label: 'a scorpion scuttled in' },
    { x: 478, y: 356, r: 28, label: 'the lantern by the tent went out' },
    { x: 176, y: 96, r: 28, label: 'the crescent flipped' },
  ],
  draw(g, alt) {
    sky(g, [[0, '#10173e'], [0.55, '#2c2a5e'], [1, '#6e4468']]);
    stars(g, 83, 150, 240);
    // milky way band
    g.save();
    g.translate(300, 74); g.rotate(alt ? 0.62 : 0.38);
    const rnd = seeded(88);
    for (let i = 0; i < 130; i++) {
      const x = (rnd() - 0.5) * 520, y = (rnd() - 0.5) * 44 * (1 - Math.abs(x) / 340);
      g.globalAlpha = 0.14 + rnd() * 0.5;
      g.fillStyle = '#e8ecff';
      g.beginPath(); g.arc(x, y, 0.8 + rnd() * 1.9, 0, Math.PI * 2); g.fill();
    }
    g.restore(); g.globalAlpha = 1;
    // crescent (flips in the twin)
    g.save();
    g.shadowColor = 'rgba(255,236,180,.8)'; g.shadowBlur = 22;
    g.fillStyle = '#ffedb8';
    g.beginPath(); g.arc(176, 96, 26, 0, Math.PI * 2); g.fill();
    g.restore();
    g.fillStyle = '#1a1f4c';
    g.beginPath(); g.arc(176 + (alt ? -13 : 13), 88, 22, 0, Math.PI * 2); g.fill();
    if (alt) {
      const grad = g.createLinearGradient(452, 84, 540, 138);
      grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(1, '#ffffff');
      g.strokeStyle = grad; g.lineWidth = 3.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(452, 84); g.lineTo(538, 136); g.stroke();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(538, 136, 4, 0, Math.PI * 2); g.fill();
    }
    // dunes
    const dune = (y, color, seed) => {
      g.fillStyle = color;
      g.beginPath(); g.moveTo(0, PANEL_H);
      for (let x = 0; x <= PANEL_W; x += 28) {
        g.lineTo(x, y + Math.sin(x * 0.008 + seed) * 26);
      }
      g.lineTo(PANEL_W, PANEL_H); g.closePath(); g.fill();
    };
    dune(252, '#8a5a63', 2);
    dune(300, '#b87a52', 5);
    dune(352, '#d99a5f', 8);
    // oasis pool
    g.fillStyle = '#2e7d8a';
    g.beginPath(); g.ellipse(262, 196 + 96, 118, 26, 0, 0, Math.PI * 2); g.fill();
    if (!alt) {
      g.fillStyle = '#3d9db0';
      g.beginPath(); g.ellipse(262, 288, 86, 17, 0, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(220,245,255,.6)'; g.lineWidth = 2.2;
    for (const [x, y, w] of [[200, 290, 46], [292, 300, 54]]) {
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4, x + w, y); g.stroke();
    }
    // palms
    const palm = (x, y, s, lean, nuts) => {
      g.strokeStyle = '#7a5a38'; g.lineWidth = 9 * s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + lean * 18 * s, y - 62 * s, x + lean * 40 * s, y - 112 * s); g.stroke();
      const tx = x + lean * 40 * s, ty = y - 112 * s;
      g.strokeStyle = '#2e7d5b'; g.lineWidth = 6 * s;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.08 + i * 0.14);
        g.beginPath(); g.moveTo(tx, ty);
        g.quadraticCurveTo(tx + Math.cos(a) * 44 * s, ty - Math.sin(a) * 40 * s,
          tx + Math.cos(a) * 66 * s, ty - Math.sin(a) * 30 * s + 26 * s);
        g.stroke();
      }
      if (nuts) {
        g.fillStyle = '#8a5a33';
        for (const [dx, dy] of [[-9, 8], [7, 10], [0, 16]]) {
          g.beginPath(); g.arc(tx + dx * s, ty + dy * s, 7 * s, 0, Math.PI * 2); g.fill();
        }
      }
    };
    palm(84, 300, 1.15, 0.5, !alt);
    palm(158, 316, 0.9, -0.4, true);
    palm(508, 306, 1.0, -0.55, true);
    // tent
    g.fillStyle = '#c9553e';
    g.beginPath(); g.moveTo(372, 300); g.lineTo(440, 196); g.lineTo(508, 300); g.closePath(); g.fill();
    g.fillStyle = '#e0705a';
    g.beginPath(); g.moveTo(440, 196); g.lineTo(508, 300); g.lineTo(440, 300); g.closePath(); g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(392, 268); g.lineTo(488, 268); g.stroke();
    if (alt) {
      g.fillStyle = '#ffe9a8';
      g.beginPath(); g.moveTo(440, 232); g.lineTo(464, 300); g.lineTo(416, 300); g.closePath(); g.fill();
      g.fillStyle = '#a83e2c';
      g.beginPath(); g.moveTo(440, 232); g.lineTo(416, 300); g.lineTo(398, 300); g.closePath(); g.fill();
    } else {
      g.fillStyle = '#a83e2c';
      g.beginPath(); g.moveTo(440, 232); g.lineTo(462, 300); g.lineTo(418, 300); g.closePath(); g.fill();
      g.strokeStyle = '#7a2a1e'; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(440, 232); g.lineTo(440, 300); g.stroke();
    }
    g.fillStyle = '#ffd166';
    g.beginPath(); g.moveTo(440, 196); g.lineTo(466, 186); g.lineTo(440, 176); g.closePath(); g.fill();
    // camel (standing vs sitting)
    g.fillStyle = '#c98a52';
    if (alt) {
      g.beginPath(); g.ellipse(210, 338, 42, 24, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(196, 314, 17, 15, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(226, 312, 15, 13, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(252, 312, 9, 20, -0.45, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(264, 292, 10, 0, Math.PI * 2); g.fill();
      g.fillRect(268, 292, 16, 8);
      g.fillStyle = '#a86f3e';
      g.beginPath(); g.ellipse(186, 356, 24, 9, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(238, 358, 24, 9, 0, 0, Math.PI * 2); g.fill();
    } else {
      g.beginPath(); g.ellipse(210, 306, 44, 23, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(194, 282, 17, 15, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(226, 280, 15, 13, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(254, 278, 9, 22, -0.45, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(267, 256, 10, 0, Math.PI * 2); g.fill();
      g.fillRect(271, 256, 16, 8);
      g.strokeStyle = '#c98a52'; g.lineWidth = 9; g.lineCap = 'round';
      for (const dx of [-30, -16, 20, 33]) {
        g.beginPath(); g.moveTo(210 + dx, 322); g.lineTo(210 + dx, 366); g.stroke();
      }
    }
    g.fillStyle = '#2b2450';
    g.beginPath(); g.arc(alt ? 266 : 269, alt ? 290 : 254, 2.4, 0, Math.PI * 2); g.fill();
    // saddle blanket
    g.fillStyle = '#b03a6e';
    g.fillRect(196, alt ? 300 : 268, 30, 20);
    g.fillStyle = '#ffd166'; g.fillRect(196, alt ? 314 : 282, 30, 5);
    // campfire
    g.fillStyle = '#5a3a22';
    for (const a of [-0.5, 0, 0.5]) {
      g.save(); g.translate(356, 374); g.rotate(a); g.fillRect(-26, -4, 52, 8); g.restore();
    }
    const flame = alt ? ['#3d9db0', '#7fd4e8', '#e8fbff'] : ['#e86a2a', '#ffb340', '#ffe9a8'];
    const halo = g.createRadialGradient(356, 352, 4, 356, 352, 62);
    halo.addColorStop(0, alt ? 'rgba(110,210,240,.5)' : 'rgba(255,170,80,.55)');
    halo.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(356, 352, 62, 0, Math.PI * 2); g.fill();
    [[30, 52, 0], [21, 40, 1], [12, 27, 2]].forEach(([w, h, i]) => {
      g.fillStyle = flame[i];
      g.beginPath();
      g.moveTo(356 - w / 2, 374);
      g.quadraticCurveTo(356 - w / 2, 374 - h * 0.6, 356, 374 - h);
      g.quadraticCurveTo(356 + w / 2, 374 - h * 0.6, 356 + w / 2, 374);
      g.closePath(); g.fill();
    });
    // jars
    const jar = (x, y, cracked) => {
      g.fillStyle = '#b86a42';
      g.beginPath(); g.ellipse(x, y, 17, 21, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(x - 8, y - 28, 16, 10);
      g.fillStyle = '#8a4a2c'; g.fillRect(x - 10, y - 31, 20, 6);
      g.strokeStyle = '#ffd166'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(x - 16, y - 4); g.quadraticCurveTo(x, y + 4, x + 16, y - 4); g.stroke();
      if (cracked) {
        g.strokeStyle = '#3a2012'; g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(x - 2, y - 18); g.lineTo(x + 6, y - 6); g.lineTo(x - 4, y + 4); g.lineTo(x + 5, y + 16);
        g.stroke();
      }
    };
    jar(128, 368, alt);
    jar(168, 378, false);
    // scorpion
    if (alt) {
      g.fillStyle = '#3a2a4e';
      g.beginPath(); g.ellipse(60, 306, 15, 8, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#3a2a4e'; g.lineWidth = 4.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(46, 304);
      g.quadraticCurveTo(28, 292, 34, 272); g.stroke();
      g.beginPath(); g.moveTo(34, 272); g.lineTo(26, 262); g.stroke();
      for (const dx of [-9, 0, 9]) {
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(60 + dx, 310); g.lineTo(52 + dx, 322); g.stroke();
        g.beginPath(); g.moveTo(60 + dx, 310); g.lineTo(70 + dx, 322); g.stroke();
      }
      g.beginPath(); g.arc(79, 300, 7, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(79, 313, 7, 0, Math.PI * 2); g.fill();
    }
    // tent lantern
    lantern(g, 478, 356, 13, alt ? '#5a4a6e' : '#ffb340', !alt);
    person(g, 316, 392, 0.95, '#2ec4b6', '#fff1d6');
  },
};

export const SCENES = [market, harbor, village, shrine, garden, oasis];
