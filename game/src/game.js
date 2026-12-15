// game.js — the hunt itself: timer, combo scoring, hints, markers and effects.
// Rendering is plain canvas 2D; scenes.js paints the pictures, this file
// paints everything the player earns on top of them.
import { SCENES, PANEL_W, PANEL_H, setAnimTime } from './scenes.js';
import { sound } from './audio.js';

const COMBO_WINDOW = 7000; // ms to keep a chain alive
const WRONG_PENALTY = 5;   // seconds
const HINT_COST = 150;

export class Game {
  constructor(leftCanvas, rightCanvas, ui) {
    this.canvases = [leftCanvas, rightCanvas];
    this.ctxs = this.canvases.map((c) => c.getContext('2d'));
    this.ui = ui;
    this.state = 'menu';
    this.sceneIndex = 0;
    this.found = new Set();
    this.effects = [];
    this.crosshair = { panel: 1, x: PANEL_W / 2, y: PANEL_H / 2, shown: false };
    this.lens = { panel: 1, x: 0, y: 0, on: false };
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = PANEL_W; this.offscreen.height = PANEL_H;
    this.frozen = false; // screenshot mode: no clock, no drift
    this.lastFrame = 0;
    this.raf = null;
  }

  get scene() { return SCENES[this.sceneIndex]; }
  get remaining() { return this.scene.diffs.length - this.found.size; }

  startLevel(index) {
    this.sceneIndex = index;
    this.found = new Set();
    this.effects = [];
    this.score = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.lastFindAt = 0;
    this.mistakes = 0;
    this.hintsLeft = 3;
    this.hintsUsed = 0;
    this.timeLeft = this.scene.time;
    this.timeTotal = this.scene.time;
    this.state = 'playing';
    this.ui.onLevelStart(this);
    this.ui.message(`Find ${this.scene.diffs.length} differences in the ${this.scene.name}.`);
    this.loop();
  }

  loop() {
    cancelAnimationFrame(this.raf);
    this.lastFrame = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      if (this.state === 'playing' && !this.frozen) {
        this.timeLeft -= dt;
        if (this.timeLeft <= 10.05 && this.timeLeft > 0) {
          const whole = Math.ceil(this.timeLeft);
          if (whole !== this.lastTick) { this.lastTick = whole; sound.tick(); }
        }
        if (this.timeLeft <= 0) { this.timeLeft = 0; this.lose(); }
        if (now - this.lastFindAt > COMBO_WINDOW && this.combo > 1) {
          this.combo = 1;
          this.ui.onHud(this);
        }
      }
      this.effects = this.effects.filter((e) => now - e.born < e.life);
      this.render(now);
      this.ui.onClock(this);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  pause(on) {
    if (on && this.state === 'playing') this.state = 'paused';
    else if (!on && this.state === 'paused') this.state = 'playing';
    this.ui.onPause(this.state === 'paused');
  }

  guess(panel, x, y) {
    if (this.state !== 'playing') return;
    const hit = this.scene.diffs.findIndex(
      (d, i) => !this.found.has(i) && Math.hypot(d.x - x, d.y - y) <= d.r + 8,
    );
    if (hit >= 0) this.registerFind(hit);
    else this.registerMiss(panel, x, y);
  }

  registerFind(index) {
    const now = performance.now();
    if (now - this.lastFindAt <= COMBO_WINDOW && this.found.size > 0) {
      this.combo = Math.min(8, this.combo + 1);
    } else {
      this.combo = 1;
    }
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.lastFindAt = now;
    this.found.add(index);
    const gained = 100 * this.combo;
    this.score += gained;
    const d = this.scene.diffs[index];
    this.effects.push({ kind: 'ring', x: d.x, y: d.y, r: d.r, born: now, life: 750 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      this.effects.push({
        kind: 'spark', x: d.x, y: d.y, vx: Math.cos(a), vy: Math.sin(a),
        born: now, life: 620,
      });
    }
    sound.found(this.combo);
    this.ui.message(
      this.remaining === 0
        ? 'That was the last one!'
        : `Found it — ${d.label}. +${gained}${this.combo > 1 ? ` (combo ×${this.combo})` : ''} · ${this.remaining} to go.`,
    );
    this.ui.onHud(this);
    this.ui.onFound(this);
    if (this.remaining === 0) this.win();
  }

  registerMiss(panel, x, y) {
    this.mistakes += 1;
    this.combo = 1;
    this.timeLeft = Math.max(0, this.timeLeft - WRONG_PENALTY);
    this.effects.push({ kind: 'cross', panel, x, y, born: performance.now(), life: 650 });
    sound.wrong();
    this.ui.onMiss(panel);
    this.ui.message(`Not there — minus ${WRONG_PENALTY} seconds. The twin is smug about it.`, true);
    this.ui.onHud(this);
    if (this.timeLeft <= 0) this.lose();
  }

  hint() {
    if (this.state !== 'playing' || this.hintsLeft <= 0) return;
    const hiding = this.scene.diffs
      .map((d, i) => ({ d, i }))
      .filter(({ i }) => !this.found.has(i));
    if (!hiding.length) return;
    const { d } = hiding[Math.floor(Math.random() * hiding.length)];
    this.hintsLeft -= 1;
    this.hintsUsed += 1;
    this.score = Math.max(0, this.score - HINT_COST);
    this.combo = 1;
    this.effects.push({ kind: 'hint', x: d.x, y: d.y, r: d.r + 16, born: performance.now(), life: 1500 });
    sound.hint();
    this.ui.message(`A lantern flickers near one hiding spot… (−${HINT_COST} points)`);
    this.ui.onHud(this);
  }

  stars() {
    const timeShare = this.timeLeft / this.timeTotal;
    if (this.mistakes === 0 && timeShare > 0.35) return 3;
    if (this.mistakes <= 3 && timeShare > 0.15) return 2;
    return 1;
  }

  win() {
    this.state = 'won';
    const timeBonus = Math.round(this.timeLeft) * 10;
    this.score += timeBonus;
    this.winStats = {
      stars: this.stars(), score: this.score, timeBonus,
      timeLeft: Math.ceil(this.timeLeft), mistakes: this.mistakes,
      bestCombo: this.bestCombo, hintsUsed: this.hintsUsed,
    };
    sound.win();
    this.ui.onHud(this);
    this.ui.onWin(this);
  }

  lose() {
    if (this.state !== 'playing') return;
    this.state = 'lost';
    sound.lose();
    this.ui.onLose(this);
  }

  /* ---------------- rendering ---------------- */
  render(now = performance.now()) {
    setAnimTime(this.frozen ? 1200 : now);
    this.ctxs.forEach((g, panel) => {
      this.scene.draw(g, panel);
      for (const i of this.found) this.drawMarker(g, this.scene.diffs[i]);
      for (const e of this.effects) this.drawEffect(g, e, panel, now);
      if (this.crosshair.shown && this.crosshair.panel === panel && this.state === 'playing') {
        this.drawCrosshair(g);
      }
      if (this.lens.on && this.lens.panel === panel) this.drawLens(g, panel);
    });
  }

  drawMarker(g, d) {
    g.save();
    g.strokeStyle = '#ffb340'; g.lineWidth = 4;
    g.shadowColor = 'rgba(255,179,64,.9)'; g.shadowBlur = 12;
    g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,243,218,.95)'; g.lineWidth = 1.8; g.shadowBlur = 0;
    g.beginPath(); g.arc(d.x, d.y, d.r - 5, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  drawEffect(g, e, panel, now) {
    const t = (now - e.born) / e.life;
    if (t < 0 || t > 1) return;
    g.save();
    if (e.kind === 'ring') {
      g.globalAlpha = 1 - t;
      g.strokeStyle = '#ffe9a8'; g.lineWidth = 5 - t * 3;
      g.beginPath(); g.arc(e.x, e.y, e.r + t * 34, 0, Math.PI * 2); g.stroke();
    } else if (e.kind === 'spark') {
      g.globalAlpha = 1 - t;
      g.fillStyle = '#ffd166';
      const dist = 16 + t * 52;
      g.beginPath();
      g.arc(e.x + e.vx * dist, e.y + e.vy * dist + t * t * 26, 3.4 - t * 1.8, 0, Math.PI * 2);
      g.fill();
    } else if (e.kind === 'cross' && e.panel === panel) {
      g.globalAlpha = 1 - t;
      g.strokeStyle = '#ff5d5d'; g.lineWidth = 5; g.lineCap = 'round';
      const s = 15;
      g.beginPath();
      g.moveTo(e.x - s, e.y - s); g.lineTo(e.x + s, e.y + s);
      g.moveTo(e.x + s, e.y - s); g.lineTo(e.x - s, e.y + s);
      g.stroke();
    } else if (e.kind === 'hint') {
      const pulse = 1 + Math.sin(t * Math.PI * 6) * 0.13;
      g.globalAlpha = Math.sin(Math.min(1, t) * Math.PI);
      g.strokeStyle = '#2ec4b6'; g.lineWidth = 4;
      g.setLineDash([10, 8]);
      g.beginPath(); g.arc(e.x, e.y, e.r * pulse, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }

  drawCrosshair(g) {
    const { x, y } = this.crosshair;
    g.save();
    g.strokeStyle = '#ffe9a8'; g.lineWidth = 2.6;
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 4;
    g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.stroke();
    for (const [dx, dy] of [[0, -26], [0, 26], [-26, 0], [26, 0]]) {
      g.beginPath();
      g.moveTo(x + dx * 0.72, y + dy * 0.72);
      g.lineTo(x + dx, y + dy);
      g.stroke();
    }
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // Magnifier: a brass-rimmed lens that zooms the picture under the cursor.
  drawLens(g, panel) {
    const { x, y } = this.lens;
    const R = 74, zoom = 2.1;
    const og = this.offscreen.getContext('2d');
    this.scene.draw(og, panel);
    for (const i of this.found) this.drawMarker(og, this.scene.diffs[i]);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 18;
    g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fillStyle = '#000'; g.fill();
    g.shadowBlur = 0;
    g.clip();
    const sw = (R * 2) / zoom;
    g.drawImage(this.offscreen, x - sw / 2, y - sw / 2, sw, sw, x - R, y - R, R * 2, R * 2);
    const sheen = g.createLinearGradient(x - R, y - R, x + R, y + R);
    sheen.addColorStop(0, 'rgba(255,255,255,.20)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.fillStyle = sheen; g.fillRect(x - R, y - R, R * 2, R * 2);
    g.restore();
    g.save();
    g.strokeStyle = '#c9932b'; g.lineWidth = 6;
    g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#ffe9a8'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, R - 4, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#8a5a33'; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x + R * 0.72, y + R * 0.72);
    g.lineTo(x + R * 0.72 + 34, y + R * 0.72 + 34);
    g.stroke();
    g.restore();
  }

  moveCrosshair(dx, dy) {
    this.crosshair.shown = true;
    this.crosshair.x = Math.max(8, Math.min(PANEL_W - 8, this.crosshair.x + dx));
    this.crosshair.y = Math.max(8, Math.min(PANEL_H - 8, this.crosshair.y + dy));
  }
}
