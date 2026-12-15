// main.js — page wiring: HUD, menus, mouse and keyboard, screenshot poses.
// The game itself lives in game.js; this file only talks to the DOM.
import { Game } from './game.js';
import { SCENES } from './scenes.js';
import { sound } from './audio.js';

const $ = (id) => document.getElementById(id);
const els = {
  levelName: $('levelName'), counter: $('counter'), counterNum: $('counterNum'),
  score: $('score'), combo: $('combo'), clock: $('clock'),
  timerBar: $('timerBar'), dots: $('dots'), message: $('message'),
  hintBtn: $('hintBtn'), hintCount: $('hintCount'), comboBar: $('comboBar'),
  menu: $('menuOverlay'), win: $('winOverlay'), pause: $('pauseOverlay'), lose: $('loseOverlay'),
  levelGrid: $('levelGrid'), winTitle: $('winTitle'), winStars: $('winStars'),
  winStats: $('winStats'), loseText: $('loseText'),
};
const wraps = document.querySelectorAll('.panelWrap');

const store = {
  stars(i) { try { return Number(localStorage.getItem(`twin-lanterns-stars-${i}`) || 0); } catch { return 0; } },
  saveStars(i, n) {
    try {
      if (n > this.stars(i)) localStorage.setItem(`twin-lanterns-stars-${i}`, String(n));
    } catch { /* private mode: stars just do not persist */ }
  },
};

function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const ui = {
  message(text, bad = false) {
    els.message.textContent = text;
    els.message.classList.toggle('bad', bad);
  },
  onLevelStart(game) {
    els.levelName.textContent = `Scene ${game.sceneIndex + 1} · ${game.scene.name} — ${game.scene.sub}`;
    els.dots.innerHTML = game.scene.diffs.map(() => '<span class="dot"></span>').join('');
    els.menu.classList.add('hidden');
    els.win.classList.add('hidden');
    els.lose.classList.add('hidden');
    els.pause.classList.add('hidden');
    this.onHud(game);
  },
  onHud(game) {
    els.counterNum.textContent = game.remaining;
    els.score.textContent = game.score.toLocaleString('en-US');
    els.combo.textContent = `×${game.combo}`;
    els.combo.classList.toggle('hot', game.combo >= 3);
    els.hintCount.textContent = game.hintsLeft;
    els.hintBtn.disabled = game.hintsLeft <= 0 || game.state !== 'playing';
  },
  onClock(game) {
    const since = performance.now() - (game.lastFindAt || 0);
    const comboShare = game.combo > 1 && !game.frozen ? Math.max(0, 1 - since / 7000) : (game.frozen && game.combo > 1 ? 0.62 : 0);
    els.comboBar.style.width = `${comboShare * 100}%`;
    els.clock.textContent = fmtClock(game.timeLeft ?? game.scene.time);
    els.clock.classList.toggle('low', game.state === 'playing' && game.timeLeft <= 15);
    const share = game.timeTotal ? Math.max(0, game.timeLeft / game.timeTotal) : 1;
    els.timerBar.style.width = `${share * 100}%`;
  },
  onFound(game) {
    els.counter.classList.remove('pop');
    void els.counter.offsetWidth;
    els.counter.classList.add('pop');
    [...els.dots.children].forEach((dot, i) => dot.classList.toggle('found', game.found.has(i)));
  },
  onMiss(panel) {
    wraps[panel].classList.remove('shake');
    void wraps[panel].offsetWidth;
    wraps[panel].classList.add('shake');
  },
  onPause(on) { els.pause.classList.toggle('hidden', !on); },
  onWin(game) {
    const s = game.winStats;
    store.saveStars(game.sceneIndex, s.stars);
    els.winTitle.textContent = `${game.scene.name} — solved!`;
    els.winStars.innerHTML = [1, 2, 3]
      .map((i) => `<span class="${i <= s.stars ? '' : 'off'}">★</span>`).join('');
    els.winStats.innerHTML = [
      ['Score', s.score.toLocaleString('en-US')],
      ['Time to spare', `${fmtClock(s.timeLeft)} (+${s.timeBonus})`],
      ['Best combo', `×${s.bestCombo}`],
      ['Wrong clicks', s.mistakes],
      ['Hints used', s.hintsUsed],
    ].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('nextBtn').textContent = game.sceneIndex + 1 < SCENES.length ? 'Next scene' : 'All levels';
    setTimeout(() => els.win.classList.remove('hidden'), game.frozen ? 0 : 650);
  },
  onLose(game) {
    els.loseText.textContent =
      `Time ran out with ${game.remaining} difference${game.remaining === 1 ? '' : 's'} still hiding in the ${game.scene.name}.`;
    els.lose.classList.remove('hidden');
  },
};

const game = new Game($('panelLeft'), $('panelRight'), ui);

/* ---------- level menu ---------- */
const MODES = {
  relaxed: { name: 'Relaxed', time: 1.6, score: 0.7 },
  festival: { name: 'Festival', time: 1, score: 1 },
  midnight: { name: 'Midnight', time: 0.65, score: 2 },
};
document.querySelectorAll('#modeRow button').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.unlock(); sound.click();
    game.mode = MODES[btn.dataset.mode];
    document.querySelectorAll('#modeRow button').forEach((b) =>
      b.classList.toggle('primary', b === btn));
  });
});

function buildMenu() {
  const total = SCENES.reduce((sum, _s, i) => sum + store.stars(i), 0);
  els.levelGrid.parentElement.querySelector('#totalStars').textContent =
    total > 0 ? `Festival stars collected: ${total} of ${SCENES.length * 3}` : '';
  els.levelGrid.innerHTML = '';
  SCENES.forEach((scene, i) => {
    const stars = store.stars(i);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'levelCard';
    card.innerHTML = `
      <div class="lvNum">SCENE ${i + 1}</div>
      <div class="lvName">${scene.name}</div>
      <div class="lvMeta">${scene.sub}<br>${scene.diffs.length} differences · ${fmtClock(scene.time)}</div>
      <div class="lvStars">${[1, 2, 3].map((n) => `<span class="${n <= stars ? '' : 'off'}">★</span>`).join('')}</div>`;
    card.addEventListener('click', () => { sound.unlock(); sound.click(); game.startLevel(i); });
    els.levelGrid.appendChild(card);
  });
}

function showMenu() {
  game.state = 'menu';
  buildMenu();
  els.menu.classList.remove('hidden');
  els.win.classList.add('hidden');
  els.lose.classList.add('hidden');
  els.pause.classList.add('hidden');
}

/* ---------- input ---------- */
function panelPoint(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (canvas.width / rect.width),
    y: (ev.clientY - rect.top) * (canvas.height / rect.height),
  };
}
game.canvases.forEach((canvas, panel) => {
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  canvas.addEventListener('pointerdown', (ev) => {
    sound.unlock();
    const { x, y } = panelPoint(canvas, ev);
    if (ev.button === 2 || ev.shiftKey) {
      game.lens = { panel, x, y, on: true };
      return;
    }
    game.crosshair = { panel, x, y, shown: false };
    game.guess(panel, x, y);
  });
  canvas.addEventListener('pointermove', (ev) => {
    const { x, y } = panelPoint(canvas, ev);
    if (game.lens.on && game.lens.panel === panel) { game.lens.x = x; game.lens.y = y; }
    else if (ev.shiftKey) game.lens = { panel, x, y, on: true };
  });
  canvas.addEventListener('pointerup', () => { game.lens.on = false; });
  canvas.addEventListener('pointerleave', () => { game.lens.on = false; });
});
document.addEventListener('keyup', (ev) => {
  if (ev.key === 'Shift') game.lens.on = false;
});

document.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
  sound.unlock();
  if (key === 'm') { ui.message(sound.toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (key === 'p' || key === 'escape') {
    if (game.state === 'playing' || game.state === 'paused') game.pause(game.state === 'playing');
    return;
  }
  if (game.state !== 'playing') return;
  const step = ev.shiftKey ? 34 : 13;
  if (key === 'arrowleft' || key === 'a') game.moveCrosshair(-step, 0);
  else if (key === 'arrowright' || key === 'd') game.moveCrosshair(step, 0);
  else if (key === 'arrowup' || key === 'w') game.moveCrosshair(0, -step);
  else if (key === 'arrowdown' || key === 's') game.moveCrosshair(0, step);
  else if (key === 'tab') {
    ev.preventDefault();
    game.crosshair.panel = 1 - game.crosshair.panel;
    game.crosshair.shown = true;
  } else if (key === 'enter' || key === ' ') {
    game.crosshair.shown = true;
    game.guess(game.crosshair.panel, game.crosshair.x, game.crosshair.y);
  } else if (key === 'h') game.hint();
});

$('hintBtn').addEventListener('click', () => { sound.unlock(); game.hint(); });
$('muteBtn').addEventListener('click', (ev) => {
  sound.unlock();
  ev.currentTarget.textContent = sound.toggleMute() ? '♪̸' : '♪';
});
$('pauseBtn').addEventListener('click', () => game.pause(game.state === 'playing'));
$('menuBtn').addEventListener('click', showMenu);
$('resumeBtn').addEventListener('click', () => game.pause(false));
$('quitBtn').addEventListener('click', showMenu);
$('loseMenuBtn').addEventListener('click', showMenu);
$('retryBtn').addEventListener('click', () => game.startLevel(game.sceneIndex));
$('replayBtn').addEventListener('click', () => game.startLevel(game.sceneIndex));
$('nextBtn').addEventListener('click', () => {
  if (game.sceneIndex + 1 < SCENES.length) game.startLevel(game.sceneIndex + 1);
  else showMenu();
});

/* ---------- boot + screenshot poses (?shot=cover|menu|harbor|win) ---------- */
const shot = new URLSearchParams(location.search).get('shot');

function pose(level, foundIdx, patch) {
  game.frozen = true;
  game.startLevel(level);
  for (const i of foundIdx) game.found.add(i);
  Object.assign(game, patch);
  ui.onHud(game);
  ui.onFound(game);
  ui.onClock(game);
  game.render();
}

if (shot === 'cover') {
  pose(0, [0, 1, 4], { score: 640, combo: 3, timeLeft: 84 });
  game.lens = { panel: 1, x: 408, y: 330, on: true };
  game.effects.push({ kind: 'hint', x: 262, y: 268, r: 46, born: performance.now() - 500, life: 1500 });
  game.effects.push({ kind: 'popup', x: 92, y: 238, text: '+300', born: performance.now() - 260, life: 1100 });
  game.render();
  ui.message('Found it — the stall awning changed colour. +300 (combo ×3) · 4 to go.');
} else if (shot === 'harbor') {
  pose(1, [0, 1, 3, 5, 7], { score: 1250, combo: 4, timeLeft: 97 });
  ui.message('Found it — the little boat changed its flag. +400 (combo ×4) · 3 to go.');
} else if (shot === 'shrine') {
  pose(3, [0, 2, 4, 6, 7, 9], { score: 1980, combo: 5, timeLeft: 121 });
  ui.message('Found it — a crow landed on the beam. +500 (combo ×5) · 4 to go.');
} else if (shot === 'village') {
  pose(2, [0, 4, 5, 7], { score: 1100, combo: 3, timeLeft: 132 });
  ui.message('Found it — the deer slipped away. +300 (combo \u00d73) \u00b7 5 to go.');
} else if (shot === 'garden') {
  pose(4, [0, 1, 3, 5, 8], { score: 1420, combo: 4, timeLeft: 148 });
  ui.message('Found it — a lily bloomed. +400 (combo \u00d74) \u00b7 5 to go.');
} else if (shot === 'oasis') {
  pose(5, [2, 3, 4, 6, 9], { score: 1680, combo: 5, timeLeft: 176 });
  ui.message('Found it — the campfire burned blue. +500 (combo \u00d75) \u00b7 6 to go.');
} else if (shot === 'win') {
  pose(0, [0, 1, 2, 3, 4, 5, 6], { score: 1540, combo: 4, timeLeft: 63, mistakes: 1, bestCombo: 4 });
  game.win();
} else if (shot === 'menu') {
  game.frozen = true;
  game.startLevel(0);
  showMenu();
  game.render();
} else {
  game.startLevel(0);
  showMenu();
}
