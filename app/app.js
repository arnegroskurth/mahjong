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

/** Adds a cols×rows block of tiles at (x, y) on layer z, skipping occupied spots. */
function block(P, x, y, cols, rows, z) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = { x: x + 2 * c, y: y + 2 * r, z };
      if (!P.some(q => q.x === p.x && q.y === p.y && q.z === p.z)) P.push(p);
    }
  }
  return P;
}

const LAYOUTS = {
  classic: {
    name: 'Klassisch',
    build() {
      const P = [];
      const cx = 14;
      [12, 8, 10, 12, 12, 10, 8, 12].forEach((w, r) => block(P, cx - w, 2 * r, w, 1, 0));
      P.push({ x: 0, y: 7, z: 0 }, { x: 26, y: 7, z: 0 }, { x: 28, y: 7, z: 0 });
      block(P, cx - 6, 2, 6, 6, 1);
      block(P, cx - 4, 4, 4, 4, 2);
      block(P, cx - 2, 6, 2, 2, 3);
      P.push({ x: 13, y: 7, z: 4 });
      return P;
    },
  },
  pyramid: {
    name: 'Pyramide',
    build() {
      const P = [];
      block(P, 0, 0, 8, 8, 0);
      block(P, 2, 2, 6, 6, 1);
      block(P, 4, 4, 4, 4, 2);
      block(P, 6, 6, 2, 2, 3);
      return P;
    },
  },
  cross: {
    name: 'Kreuz',
    build() {
      const P = [];
      block(P, 0, 8, 12, 4, 0);
      block(P, 8, 0, 4, 12, 0);
      block(P, 4, 10, 8, 2, 1);
      block(P, 10, 4, 2, 8, 1);
      block(P, 10, 10, 2, 2, 2);
      return P;
    },
  },
  fortress: {
    name: 'Festung',
    build() {
      const P = [];
      block(P, 0, 0, 10, 6, 0);
      // Walls on the outer ring, towers on the corners.
      for (let r = 0; r < 6; r++)
        for (let c = 0; c < 10; c++)
          if (r === 0 || r === 5 || c === 0 || c === 9) P.push({ x: 2 * c, y: 2 * r, z: 1 });
      for (const [x, y] of [[0, 0], [18, 0], [0, 10], [18, 10]]) P.push({ x, y, z: 2 });
      return P;
    },
  },
  twins: {
    name: 'Zwillinge',
    build() {
      const P = [];
      block(P, 0, 0, 4, 6, 0);
      block(P, 2, 2, 2, 4, 1);
      block(P, 14, 0, 4, 6, 0);
      block(P, 16, 2, 2, 4, 1);
      block(P, 8, 4, 3, 2, 0); // bridge between the towers
      return P;
    },
  },
};
const DEFAULT_LAYOUT = 'classic';

/** Positions of a layout, optionally turned sideways for portrait screens. */
function layoutPositions(id, rotated) {
  const P = LAYOUTS[id].build();
  return rotated ? P.map(p => ({ x: p.y, y: p.x, z: p.z })) : P;
}

/** Face ids for a board of `count` tiles: the full set, or random matching pairs from it. */
function faceSetFor(count) {
  if (count === 144) return fullSet();
  return makePairs(fullSet()).slice(0, count / 2).flat();
}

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
const BEST_KEY = 'mahjong-solitaire-best-v2';      // { layoutId: seconds }
const OLD_BEST_KEY = 'mahjong-solitaire-best-v1';  // single best time (classic layout)

const $ = s => document.querySelector(s);
const board = $('#board');
const wrap = $('#wrap');

let G = null;        // { layout, rotated, tiles: [{x,y,z,f,r}], history, elapsed, started, won }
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
    if (!g || !Array.isArray(g.tiles)) return null;
    // Games saved before layouts were selectable.
    if (g.layout === 'wide' || g.layout === 'tall') {
      g.rotated = g.layout === 'tall';
      g.layout = 'classic';
    }
    if (LAYOUTS[g.layout] && g.tiles.length === LAYOUTS[g.layout].build().length && g.tiles.every(t => FACES[t.f])) return g;
  } catch { /* ignore */ }
  return null;
}

/** Best times per layout id, in seconds. */
function bestTimes() {
  let best = {};
  try {
    best = JSON.parse(localStorage.getItem(BEST_KEY)) || {};
    const old = +localStorage.getItem(OLD_BEST_KEY);
    if (old && !best.classic) best.classic = old;
  } catch { /* ignore */ }
  return best;
}

function saveBestTime(layoutId, seconds) {
  const best = bestTimes();
  best[layoutId] = seconds;
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
    localStorage.removeItem(OLD_BEST_KEY);
  } catch { /* ignore */ }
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

/** Whether a layout gets bigger tiles when turned sideways on this screen. */
function prefersRotation(id) {
  const { w, h } = availableSize();
  return tileWidthFor(layoutPositions(id, true), w, h) > tileWidthFor(layoutPositions(id, false), w, h) * 1.05;
}

const DEAL_ANIM_MS = 280;   // duration of one stone's drop (matches style.css)
let dealTimer = 0;

/**
 * Drops the stones onto the board layer by layer, with a soft click for the
 * stones as they land. Input is ignored until the deal is finished.
 */
function animateDeal(indices = G.tiles.map((_, i) => i)) {
  clearTimeout(dealTimer);
  board.classList.remove('dealing');
  for (const el of els) { el.classList.remove('deal'); el.style.animationDelay = ''; }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  void board.offsetWidth; // restart the animation if a deal is still running
  const order = [...indices]
    .sort((a, b) => G.tiles[a].z - G.tiles[b].z || G.tiles[a].y - G.tiles[b].y || G.tiles[a].x - G.tiles[b].x);
  const spread = Math.min(1300, Math.max(700, order.length * 9));
  const step = spread / order.length;
  const clickEvery = Math.ceil(order.length / 45);
  const landings = [];
  order.forEach((i, k) => {
    const delay = k * step;
    els[i].classList.remove('flash');
    els[i].style.animationDelay = `${delay.toFixed(0)}ms`;
    els[i].classList.add('deal');
    if (k % clickEvery === 0) landings.push((delay + DEAL_ANIM_MS * 0.8) / 1000);
  });
  board.classList.add('dealing');
  Music.dealt(landings);
  dealTimer = setTimeout(() => {
    board.classList.remove('dealing');
    for (const el of els) { el.classList.remove('deal'); el.style.animationDelay = ''; }
  }, spread + DEAL_ANIM_MS + 50);
  return true;
}

function build(dealing = false) {
  clearTimeout(dealTimer);
  board.classList.remove('dealing');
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
  if (dealing) animateDeal();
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
    // Thickness shows on the lower-left, so stones further left or further down
    // must be drawn on top. Weighting x and y equally keeps that true for
    // half-row offsets too (e.g. the end stones of the classic layout).
    el.style.zIndex = t.z * 1000 + (t.y - t.x) + 100;
    // Lower layers are slightly darker so the stacking is easy to read.
    el.style.filter = t.z < maxZ ? `brightness(${(0.86 + 0.14 * t.z / maxZ).toFixed(3)})` : '';
  });
}

function fmtTime(s) {
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

/** A time difference in words, e.g. "14 Sekunden" or "1:05 Minuten". */
function fmtDiff(s) {
  if (s < 60) return s === 1 ? '1 Sekunde' : `${s} Sekunden`;
  return `${fmtTime(s)} Minuten`;
}

const escapeHtml = str => str.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Small SVG picture of a layout, drawn the same way as the board. */
function layoutPreview(P) {
  const { cols, rows, maxZ } = extent(P);
  const o = 0.35; // layer offset
  const tiles = [...P].sort((a, b) => a.z - b.z || a.y - b.y || b.x - a.x);
  const rects = tiles.map(p => {
    const x = p.x + (p.z + 1) * o;
    const y = p.y * ASPECT + (maxZ - p.z) * o;
    const light = 72 + Math.round((p.z / Math.max(1, maxZ)) * 18);
    return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="1.9" height="${(2 * ASPECT - 0.1).toFixed(2)}" rx="0.3" fill="hsl(45 55% ${light}%)" stroke="#8a7a4e" stroke-width="0.12"/>`;
  }).join('');
  const w = cols * 2 + (maxZ + 1) * o, h = rows * 2 * ASPECT + (maxZ + 1) * o;
  return `<svg viewBox="-0.2 -0.2 ${(w + 0.4).toFixed(2)} ${(h + 0.4).toFixed(2)}" aria-hidden="true">${rects}</svg>`;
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

function refreshFaces(indices, flash = true) {
  for (const i of indices) {
    const f = FACES[G.tiles[i].f];
    els[i].innerHTML = `<div class="face">${f.html}</div>`;
    els[i].setAttribute('aria-label', f.label);
    els[i].classList.remove('flash');
    if (!flash) continue;
    void els[i].offsetWidth; // restart animation
    els[i].classList.add('flash');
  }
}

/* ================= Dialog & toast ================= */

let dialogDismissable = true;

/**
 * Shows the modal dialog. Options: `content` (extra element below the text),
 * `wide` (wider box), `dismissable` (Escape closes it; default true).
 */
function showDialog(title, text, buttons, { content = null, wide = false, dismissable = true } = {}) {
  $('#dlg-title').textContent = title;
  $('#dlg-text').textContent = text;
  const extra = $('#dlg-content');
  extra.textContent = '';
  if (content) extra.appendChild(content);
  $('#overlay .dialog').classList.toggle('wide', wide);
  dialogDismissable = dismissable;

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
  (extra.querySelector('.current') || box.querySelector('.primary') || extra.querySelector('button') || box.firstChild)?.focus();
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

function newGame(id = G?.layout || DEFAULT_LAYOUT) {
  hideDialog();
  Fireworks.stop();
  const rotated = prefersRotation(id);
  const tiles = layoutPositions(id, rotated).map(p => ({ ...p, f: null, r: false }));
  const assign = solvableAssignment(tiles, tiles.map((_, i) => i), faceSetFor(tiles.length));
  if (!assign) { toast('Das Spielfeld konnte nicht ausgeteilt werden – bitte erneut versuchen.'); return; }
  assign.forEach((f, i) => { tiles[i].f = f; });
  G = { layout: id, rotated, tiles, history: [], elapsed: 0, started: false, won: false };
  sel = -1;
  build(true);
  save();
}

/** True if the current game is unfinished and at least one pair has been removed. */
const hasProgress = () => !!G && !G.won && G.tiles.some(t => t.r);

/** Layout picker shown before every new game. */
function chooseLayout() {
  const inProgress = hasProgress();
  const best = bestTimes();
  const grid = document.createElement('div');
  grid.className = 'layout-grid';
  for (const [id, L] of Object.entries(LAYOUTS)) {
    const P = L.build();
    const layers = extent(P).maxZ + 1;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'layout-card' + ((G?.layout || DEFAULT_LAYOUT) === id ? ' current' : '');
    card.innerHTML = `${layoutPreview(P)}
      <span class="layout-name">${escapeHtml(L.name)}</span>
      <span class="layout-meta">${P.length} Steine · ${layers} ${layers === 1 ? 'Ebene' : 'Ebenen'}</span>
      <span class="layout-best">${best[id] ? `Bestzeit ${fmtTime(best[id])}` : 'Noch nicht gelöst'}</span>`;
    card.onclick = () => newGame(id);
    grid.appendChild(card);
  }
  showDialog('Layout wählen', inProgress ? 'Das aktuelle Spiel geht dabei verloren.' : '',
    G ? [{ label: 'Abbrechen' }] : [],
    { content: grid, wide: true, dismissable: !!G });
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
  // Pick the remaining stones up and deal them again (flip them if motion is reduced).
  refreshFaces(idx, false);
  if (!animateDeal(idx)) refreshFaces(idx);
  update();
  save();
}

function noMoves() {
  showDialog('Keine Züge mehr', 'Es gibt keine passenden freien Paare mehr. Mische die restlichen Steine, nimm Züge zurück oder beginne neu.', [
    { label: 'Zurück', action: undo },
    { label: 'Neues Spiel', action: chooseLayout },
    { label: 'Mischen', action: shuffle, primary: true },
  ]);
}

function win() {
  G.won = true;
  sel = -1;
  const time = G.elapsed;
  const prev = bestTimes()[G.layout] || 0;
  const isBest = !prev || time < prev;
  if (isBest) saveBestTime(G.layout, time);
  update();
  save();
  Fireworks.start(6000);

  let delta;
  if (!prev) delta = '<div class="result-delta better">Erste Bestzeit für dieses Layout!</div>';
  else if (time < prev) delta = `<div class="result-delta better">Neue Bestzeit – ${fmtDiff(prev - time)} schneller!</div>`;
  else if (time === prev) delta = '<div class="result-delta">Genau deine Bestzeit.</div>';
  else delta = `<div class="result-delta worse">${fmtDiff(time - prev)} langsamer als deine Bestzeit.</div>`;

  const result = document.createElement('div');
  result.className = 'result';
  result.innerHTML = `
    <div class="result-row"><span>Diese Runde</span><b>${fmtTime(time)}</b></div>
    ${prev ? `<div class="result-row"><span>${isBest ? 'Bisherige Bestzeit' : 'Bestzeit'}</span><b>${fmtTime(prev)}</b></div>` : ''}
    ${delta}`;

  // Let the first rockets burst before the dialog appears.
  setTimeout(() => showDialog(isBest ? 'Neue Bestzeit! 🏆' : 'Geschafft! 🎉',
    `Layout: ${LAYOUTS[G.layout].name}`,
    [{ label: 'Neues Spiel', action: chooseLayout, primary: true }],
    { content: result }), 1500);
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

$('#btn-new').onclick = chooseLayout;
$('#btn-undo').onclick = undo;
$('#btn-hint').onclick = hint;
$('#btn-shuffle').onclick = shuffle;

/* ----- Music popup: on/off switch and volume slider ----- */

const musicBtn = $('#btn-music');
const musicPop = $('#music-pop');
const musicOn = $('#music-on');
const musicVolume = $('#music-volume');
const musicVolumeOut = $('#music-volume-out');

function syncMusicControls() {
  musicBtn.classList.toggle('off', !Music.enabled);
  musicOn.checked = Music.enabled;
  musicVolume.value = Math.round(Music.volume * 100);
  musicVolume.disabled = !Music.enabled;
  musicVolumeOut.textContent = `${musicVolume.value} %`;
}

function toggleMusic() {
  Music.setEnabled(!Music.enabled);
  syncMusicControls();
}

const musicPopOpen = () => !musicPop.hidden;

function placeMusicPop() {
  const r = musicBtn.getBoundingClientRect();
  const w = musicPop.offsetWidth;
  musicPop.style.top = `${Math.round(r.bottom + 8)}px`;
  musicPop.style.left = `${Math.round(Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8))}px`;
}

function openMusicPop() {
  syncMusicControls();
  musicPop.hidden = false;
  musicBtn.setAttribute('aria-expanded', 'true');
  placeMusicPop();
  musicOn.focus();
}

function closeMusicPop(returnFocus = false) {
  if (!musicPopOpen()) return;
  musicPop.hidden = true;
  musicBtn.setAttribute('aria-expanded', 'false');
  if (returnFocus) musicBtn.focus();
}

musicBtn.onclick = () => (musicPopOpen() ? closeMusicPop() : openMusicPop());
musicOn.onchange = () => { Music.setEnabled(musicOn.checked); syncMusicControls(); };
musicVolume.oninput = () => { Music.setVolume(musicVolume.value / 100); syncMusicControls(); };

// Close when tapping anywhere outside the popup or its button.
document.addEventListener('pointerdown', e => {
  if (musicPopOpen() && !musicPop.contains(e.target) && !musicBtn.contains(e.target)) closeMusicPop();
});
syncMusicControls();

document.addEventListener('keydown', e => {
  if (musicPopOpen()) {
    if (e.key === 'Escape') closeMusicPop(true);
    return; // keys go to the switch/slider while the popup is open
  }
  if (dialogOpen()) {
    if (e.key === 'Escape' && dialogDismissable) hideDialog();
    return;
  }
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'n') chooseLayout();
  else if (k === 'z') undo();
  else if (k === 't') hint();
  else if (k === 'm') shuffle();
  else if (k === 'l') toggleMusic();
  else if (k === 'escape') { sel = -1; update(); }
});

let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    layout();
    if (musicPopOpen()) placeMusicPop();
  });
});

setInterval(() => {
  if (!G || G.won || !G.started || document.hidden) return;
  G.elapsed++;
  $('#stat-time').textContent = fmtTime(G.elapsed);
  if (G.elapsed % 5 === 0) save();
}, 1000);

document.addEventListener('visibilitychange', () => { if (document.hidden && G) save(); });

// Resume a game the player has already made progress in; otherwise start with
// the layout picker (an untouched saved deal just stays behind the dialog).
G = load();
if (G) build();
if (hasProgress()) {
  if (!availablePairs().length) noMoves();
} else {
  chooseLayout();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
