'use strict';

/* ================= Tile faces ================= */

const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const SUIT_NAMES = { d: 'Kreise', b: 'Bambus', c: 'Zeichen' };
// Cells (0–8) of a 3×3 grid used for 1–9 pips.
const PIP_CELLS = {
  1: [4], 2: [1, 7], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8], 7: [0, 1, 2, 4, 6, 7, 8], 8: [0, 1, 2, 3, 5, 6, 7, 8],
  9: [0, 1, 2, 3, 4, 5, 6, 7, 8],
};
const PIP_COLORS = ['var(--blue)', 'var(--red)', 'var(--green)'];

const FACES = {};
function addFace(id, key, html, label) { FACES[id] = { id, key, html, label }; }

for (const s of ['d', 'b', 'c']) {
  for (let n = 1; n <= 9; n++) {
    let html;
    if (s === 'c') {
      html = `<span class="idx">${n}</span><span class="cn">${CN_NUM[n - 1]}</span><span class="wan">萬</span>`;
    } else {
      const cells = PIP_CELLS[n].map((c, i) => {
        const area = `grid-area:${Math.floor(c / 3) + 1}/${(c % 3) + 1}`;
        if (s === 'd') {
          if (n === 1) return `<i class="pip one" style="color:var(--blue)"></i>`;
          return `<i class="pip" style="${area};color:${PIP_COLORS[(i + n) % 3]}"></i>`;
        }
        if (n === 1) return `<i class="stick one" style="color:var(--red)"></i>`;
        const color = n % 2 === 1 && c === 4 ? 'var(--red)' : (i % 2 ? 'var(--blue)' : 'var(--green)');
        return `<i class="stick" style="${area};color:${color}"></i>`;
      }).join('');
      html = `<span class="pips">${cells}</span>`;
    }
    addFace(s + n, s + n, html, `${n} ${n === 1 && s === 'd' ? 'Kreis' : SUIT_NAMES[s]}`);
  }
}
[['E', 'O', '東', 'Ost'], ['S', 'S', '南', 'Süd'], ['W', 'W', '西', 'West'], ['N', 'N', '北', 'Nord']].forEach(([k, letter, ch, name]) =>
  addFace('w' + k, 'w' + k, `<span class="idx">${letter}</span><span class="big wind">${ch}</span>`, `${name}wind`));
addFace('rR', 'rR', `<span class="big red">中</span>`, 'Roter Drache');
addFace('rG', 'rG', `<span class="big green">發</span>`, 'Grüner Drache');
addFace('rW', 'rW', `<span class="white-dragon"></span>`, 'Weißer Drache');
[['🌸', 'Pflaume'], ['🌷', 'Orchidee'], ['🌼', 'Chrysantheme'], ['🎍', 'Bambus']].forEach(([e, name], i) =>
  addFace('f' + (i + 1), 'F', `<span class="emoji">${e}</span><span class="bonus-label flower">Blume</span>`, `Blume: ${name}`));
[['🌱', 'Frühling'], ['☀️', 'Sommer'], ['🍁', 'Herbst'], ['❄️', 'Winter']].forEach(([e, name], i) =>
  addFace('s' + (i + 1), 'S', `<span class="emoji">${e}</span><span class="bonus-label season">Saison</span>`, `Jahreszeit: ${name}`));

/** The 144 face ids of a full set: 34 kinds × 4, plus 4 flowers and 4 seasons. */
function fullSet() {
  const ids = [];
  for (const f of Object.values(FACES)) {
    if (f.key === 'F' || f.key === 'S') ids.push(f.id);
    else ids.push(f.id, f.id, f.id, f.id);
  }
  return ids;
}

const keyOf = id => FACES[id].key;

/* ================= Layouts ================= */
// Coordinates are in half-tile units; every tile covers a 2×2 cell area.

function wideLayout() {
  const P = [];
  const cx = 14;
  [12, 8, 10, 12, 12, 10, 8, 12].forEach((w, r) => {
    for (let i = 0; i < w; i++) P.push({ x: cx - w + 2 * i, y: 2 * r, z: 0 });
  });
  P.push({ x: 0, y: 7, z: 0 }, { x: 26, y: 7, z: 0 }, { x: 28, y: 7, z: 0 });
  const square = (n, z) => {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) P.push({ x: cx - n + 2 * c, y: 8 - n + 2 * r, z });
  };
  square(6, 1);
  square(4, 2);
  square(2, 3);
  P.push({ x: 13, y: 7, z: 4 });
  return P;
}

const LAYOUTS = {
  wide: wideLayout,
  // Same shape turned sideways, for portrait screens.
  tall: () => wideLayout().map(p => ({ x: p.y, y: p.x, z: p.z })),
};

/* ================= Rules ================= */

/** A tile is free when nothing lies on it and its left or right side is open. */
function isFreeAmong(tiles, i, present) {
  const t = tiles[i];
  let left = false, right = false;
  for (let j = 0; j < tiles.length; j++) {
    if (j === i || !present(j)) continue;
    const u = tiles[j];
    if (Math.abs(u.y - t.y) >= 2) continue;
    if (u.z > t.z) {
      if (Math.abs(u.x - t.x) < 2) return false;
    } else if (u.z === t.z) {
      if (u.x === t.x - 2) left = true;
      else if (u.x === t.x + 2) right = true;
    }
  }
  return !(left && right);
}

function shuffleArr(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Groups face ids into random matching pairs. */
function makePairs(faceIds) {
  const groups = {};
  for (const id of faceIds) (groups[keyOf(id)] ||= []).push(id);
  const pairs = [];
  for (const g of Object.values(groups)) {
    shuffleArr(g);
    for (let i = 0; i + 1 < g.length; i += 2) pairs.push([g[i], g[i + 1]]);
  }
  return shuffleArr(pairs);
}

/**
 * Assigns faces to the given positions so the board is guaranteed solvable:
 * it plays a random game on the blank board, removing two free positions at a
 * time and giving them a matching pair. Returns Map(index -> faceId) or null.
 */
function solvableAssignment(tiles, indices, faceIds, attempts = 400) {
  for (let a = 0; a < attempts; a++) {
    const present = new Set(indices);
    const has = j => present.has(j);
    const out = new Map();
    let ok = true;
    for (const [fa, fb] of makePairs(faceIds)) {
      const free = [...present].filter(i => isFreeAmong(tiles, i, has));
      if (free.length < 2) { ok = false; break; }
      const p = free.splice(Math.floor(Math.random() * free.length), 1)[0];
      const q = free[Math.floor(Math.random() * free.length)];
      out.set(p, fa);
      out.set(q, fb);
      present.delete(p);
      present.delete(q);
    }
    if (ok) return out;
  }
  return null;
}

/* ================= State ================= */

const STORE_KEY = 'mahjong-solitaire-game-v1';
const BEST_KEY = 'mahjong-solitaire-best-v1';

const $ = s => document.querySelector(s);
const board = $('#board');
const wrap = $('#wrap');

let G = null;        // { layout, tiles: [{x,y,z,f,r}], history, elapsed, started, won }
let els = [];        // DOM element per tile
let sel = -1;        // selected tile index
let hintTimer = 0;

const alive = i => !G.tiles[i].r;
const isFree = i => isFreeAmong(G.tiles, i, alive);

function freeTiles() {
  return G.tiles.map((_, i) => i).filter(i => alive(i) && isFree(i));
}

/** All currently matchable pairs. */
function availablePairs() {
  const byKey = {};
  for (const i of freeTiles()) (byKey[keyOf(G.tiles[i].f)] ||= []).push(i);
  const pairs = [];
  for (const g of Object.values(byKey))
    for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) pairs.push([g[a], g[b]]);
  return pairs;
}

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(G)); } catch { /* storage unavailable */ }
}

function load() {
  try {
    const g = JSON.parse(localStorage.getItem(STORE_KEY));
    if (g && Array.isArray(g.tiles) && g.tiles.length === 144 && g.tiles.every(t => FACES[t.f]) && LAYOUTS[g.layout]) return g;
  } catch { /* ignore */ }
  return null;
}

function bestTime() {
  try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; }
}

/* ================= Rendering ================= */

const DEPTH = 0.09; // tile thickness relative to width
const ASPECT = 1.3; // tile height / width

function extent(tiles) {
  let maxX = 0, maxY = 0, maxZ = 0;
  for (const t of tiles) {
    maxX = Math.max(maxX, t.x);
    maxY = Math.max(maxY, t.y);
    maxZ = Math.max(maxZ, t.z);
  }
  return { cols: maxX / 2 + 1, rows: maxY / 2 + 1, maxZ };
}

function availableSize() {
  const r = wrap.getBoundingClientRect();
  const cs = getComputedStyle(wrap);
  return {
    w: r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
    h: r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
  };
}

function tileWidthFor(tiles, w, h) {
  const { cols, rows, maxZ } = extent(tiles);
  const depthUnits = (maxZ + 1) * DEPTH;
  return Math.min(w / (cols + depthUnits), h / (rows * ASPECT + depthUnits));
}

function bestLayout() {
  const { w, h } = availableSize();
  let best = 'wide', bestW = 0;
  for (const [name, fn] of Object.entries(LAYOUTS)) {
    const tw = tileWidthFor(fn(), w, h);
    if (tw > bestW * 1.05) { best = name; bestW = tw; }
  }
  return best;
}

function build() {
  board.textContent = '';
  els = G.tiles.map((t, i) => {
    const el = document.createElement('div');
    el.className = 'tile';
    el.dataset.i = i;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', FACES[t.f].label);
    el.innerHTML = `<div class="face">${FACES[t.f].html}</div>`;
    board.appendChild(el);
    return el;
  });
  layout();
  update();
}

function layout() {
  if (!G) return;
  const { w, h } = availableSize();
  const tw = Math.max(8, Math.floor(tileWidthFor(G.tiles, w, h)));
  const th = Math.round(tw * ASPECT);
  const d = Math.max(2, Math.round(tw * DEPTH));
  const { cols, rows, maxZ } = extent(G.tiles);

  board.style.setProperty('--tw', tw + 'px');
  board.style.setProperty('--th', th + 'px');
  board.style.setProperty('--d', d + 'px');
  board.style.width = cols * tw + (maxZ + 1) * d + 'px';
  board.style.height = rows * th + (maxZ + 1) * d + 'px';

  G.tiles.forEach((t, i) => {
    const el = els[i];
    // Higher layers shift up and right; thickness shows on the lower-left.
    el.style.left = (t.x / 2) * tw + (t.z + 1) * d + 'px';
    el.style.top = (t.y / 2) * th + (maxZ - t.z) * d + 'px';
    el.style.zIndex = t.z * 1000 + t.y * 20 + (60 - t.x);
    // Lower layers are slightly darker so the stacking is easy to read.
    el.style.filter = t.z < maxZ ? `brightness(${(0.86 + 0.14 * t.z / maxZ).toFixed(3)})` : '';
  });
}

function fmtTime(s) {
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function update() {
  G.tiles.forEach((t, i) => {
    els[i].classList.toggle('removed', t.r);
    els[i].classList.toggle('selected', i === sel);
  });
  $('#stat-tiles').textContent = G.tiles.filter(t => !t.r).length;
  $('#stat-moves').textContent = G.won ? 0 : availablePairs().length;
  $('#stat-time').textContent = fmtTime(G.elapsed);
  $('#btn-undo').disabled = G.history.length === 0;
}

function refreshFaces(indices) {
  for (const i of indices) {
    const f = FACES[G.tiles[i].f];
    els[i].innerHTML = `<div class="face">${f.html}</div>`;
    els[i].setAttribute('aria-label', f.label);
    els[i].classList.remove('flash');
    void els[i].offsetWidth; // restart animation
    els[i].classList.add('flash');
  }
}

/* ================= Dialog & toast ================= */

function showDialog(title, text, buttons) {
  $('#dlg-title').textContent = title;
  $('#dlg-text').textContent = text;
  const box = $('#dlg-buttons');
  box.textContent = '';
  buttons.forEach(({ label, action, primary }) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (primary) b.className = 'primary';
    b.onclick = () => { hideDialog(); action && action(); };
    box.appendChild(b);
  });
  $('#overlay').hidden = false;
  (box.querySelector('.primary') || box.firstChild)?.focus();
}

function hideDialog() { $('#overlay').hidden = true; }
const dialogOpen = () => !$('#overlay').hidden;

let toastTimer = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

/* ================= Game actions ================= */

function newGame() {
  hideDialog();
  Fireworks.stop();
  const name = bestLayout();
  const tiles = LAYOUTS[name]().map(p => ({ ...p, f: null, r: false }));
  const assign = solvableAssignment(tiles, tiles.map((_, i) => i), fullSet());
  if (!assign) { toast('Das Spielfeld konnte nicht ausgeteilt werden – bitte erneut versuchen.'); return; }
  assign.forEach((f, i) => { tiles[i].f = f; });
  G = { layout: name, tiles, history: [], elapsed: 0, started: false, won: false };
  sel = -1;
  build();
  save();
}

function confirmNewGame() {
  if (G && G.history.length && !G.won) {
    showDialog('Neues Spiel?', 'Das aktuelle Spiel geht dabei verloren.', [
      { label: 'Abbrechen' },
      { label: 'Neues Spiel', action: newGame, primary: true },
    ]);
  } else {
    newGame();
  }
}

function clearHint() {
  clearTimeout(hintTimer);
  els.forEach(el => el.classList.remove('hint'));
}

function hint() {
  if (G.won) return;
  clearHint();
  const pairs = availablePairs();
  if (!pairs.length) { noMoves(); return; }
  const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
  sel = -1;
  update();
  els[a].classList.add('hint');
  els[b].classList.add('hint');
  hintTimer = setTimeout(clearHint, 2000);
}

function undo() {
  const h = G.history.pop();
  if (!h) return;
  Fireworks.stop();
  clearHint();
  sel = -1;
  G.won = false;
  if (h.match) {
    for (const i of h.match) G.tiles[i].r = false;
  } else if (h.shuffle) {
    for (const [i, f] of h.shuffle) G.tiles[i].f = f;
    refreshFaces(h.shuffle.map(([i]) => i));
  }
  update();
  save();
}

function shuffle() {
  if (G.won) return;
  clearHint();
  const idx = G.tiles.map((_, i) => i).filter(alive);
  const assign = solvableAssignment(G.tiles, idx, idx.map(i => G.tiles[i].f));
  if (!assign) {
    toast('Für diese Steine gibt es keine lösbare Anordnung – versuche „Zurück“.');
    return;
  }
  G.history.push({ shuffle: idx.map(i => [i, G.tiles[i].f]) });
  assign.forEach((f, i) => { G.tiles[i].f = f; });
  sel = -1;
  G.started = true;
  refreshFaces(idx);
  update();
  save();
}

function noMoves() {
  showDialog('Keine Züge mehr', 'Es gibt keine passenden freien Paare mehr. Mische die restlichen Steine, nimm Züge zurück oder beginne neu.', [
    { label: 'Zurück', action: undo },
    { label: 'Neues Spiel', action: newGame },
    { label: 'Mischen', action: shuffle, primary: true },
  ]);
}

function win() {
  G.won = true;
  sel = -1;
  const prev = bestTime();
  const isBest = !prev || G.elapsed < prev;
  if (isBest) try { localStorage.setItem(BEST_KEY, G.elapsed); } catch { /* ignore */ }
  update();
  save();
  Fireworks.start(6000);
  // Let the first rockets burst before the dialog appears.
  setTimeout(() => showDialog('Geschafft! 🎉',
    `Zeit: ${fmtTime(G.elapsed)}` + (isBest ? ' – neue Bestzeit!' : ` (Bestzeit ${fmtTime(prev)})`),
    [{ label: 'Nochmal spielen', action: newGame, primary: true }]), 1500);
}

function afterMatch() {
  update();
  save();
  if (G.tiles.every(t => t.r)) win();
  else if (!availablePairs().length) {
    // Re-check when the timer fires: the player may have shuffled or undone meanwhile.
    setTimeout(() => { if (!G.won && !dialogOpen() && !availablePairs().length) noMoves(); }, 300);
  }
}

function onTile(i) {
  if (G.won || G.tiles[i].r) return;
  clearHint();
  const el = els[i];
  if (!isFree(i)) {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    return;
  }
  G.started = true;
  if (sel === -1) {
    sel = i;
  } else if (sel === i) {
    sel = -1;
  } else if (keyOf(G.tiles[sel].f) === keyOf(G.tiles[i].f)) {
    G.tiles[sel].r = G.tiles[i].r = true;
    G.history.push({ match: [sel, i] });
    sel = -1;
    Music.matched();
    afterMatch();
    return;
  } else {
    sel = i;
  }
  update();
}

/* ================= Wiring ================= */

board.addEventListener('click', e => {
  const el = e.target.closest('.tile');
  if (el) onTile(+el.dataset.i);
});

$('#btn-new').onclick = confirmNewGame;
$('#btn-undo').onclick = undo;
$('#btn-hint').onclick = hint;
$('#btn-shuffle').onclick = shuffle;

const musicBtn = $('#btn-music');
function syncMusicButton() {
  musicBtn.setAttribute('aria-pressed', String(Music.enabled));
  musicBtn.classList.toggle('off', !Music.enabled);
}
function toggleMusic() {
  Music.setEnabled(!Music.enabled);
  syncMusicButton();
}
musicBtn.onclick = toggleMusic;
syncMusicButton();

document.addEventListener('keydown', e => {
  if (dialogOpen()) {
    if (e.key === 'Escape') hideDialog();
    return;
  }
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'n') confirmNewGame();
  else if (k === 'z') undo();
  else if (k === 't') hint();
  else if (k === 'm') shuffle();
  else if (k === 'l') toggleMusic();
  else if (k === 'escape') { sel = -1; update(); }
});

let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(layout);
});

setInterval(() => {
  if (!G || G.won || !G.started || document.hidden) return;
  G.elapsed++;
  $('#stat-time').textContent = fmtTime(G.elapsed);
  if (G.elapsed % 5 === 0) save();
}, 1000);

document.addEventListener('visibilitychange', () => { if (document.hidden && G) save(); });

G = load();
if (G) {
  build();
  if (!G.won && !availablePairs().length) noMoves();
} else {
  newGame();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
