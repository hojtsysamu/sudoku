/* Sudoku-motor: feladványkészítés, egyediség-ellenőrzés, nehézség, magyarázó tippek.
   Böngészőben, workerben és Node alatt is fut. */
(function (root) {
'use strict';
const ALL = 511;
const UNITS = [], PEERS = [], CU = [];
for (let r = 0; r < 9; r++) UNITS.push([...Array(9)].map((_, c) => r * 9 + c));
for (let c = 0; c < 9; c++) UNITS.push([...Array(9)].map((_, r) => r * 9 + c));
for (let b = 0; b < 9; b++) UNITS.push([...Array(9)].map((_, i) => (Math.floor(b / 3) * 3 + Math.floor(i / 3)) * 9 + (b % 3) * 3 + i % 3));
const rowOf = i => Math.floor(i / 9), colOf = i => i % 9, boxOf = i => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);
for (let i = 0; i < 81; i++) {
  CU[i] = [rowOf(i), 9 + colOf(i), 18 + boxOf(i)];
  PEERS[i] = [...new Set(CU[i].flatMap(u => UNITS[u]))].filter(j => j !== i);
}
const bit = d => 1 << (d - 1);
const POP = new Uint8Array(512); for (let i = 1; i < 512; i++) POP[i] = POP[i >> 1] + (i & 1);
const digits = m => { const a = []; for (let d = 1; d <= 9; d++) if (m & bit(d)) a.push(d); return a; };
const low = m => 32 - Math.clz32(m & -m);
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sees = (a, b) => a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));

/* Visszalépéses megoldó: legfeljebb `limit` megoldást számol meg. */
function solve(grid, limit = 2, rnd = null) {
  const v = grid.slice(), R = new Array(9).fill(0), C = new Array(9).fill(0), B = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) if (v[i]) {
    const m = bit(v[i]), r = rowOf(i), c = colOf(i), b = boxOf(i);
    if ((R[r] | C[c] | B[b]) & m) return { count: 0, solution: null };
    R[r] |= m; C[c] |= m; B[b] |= m;
  }
  let count = 0, solution = null;
  (function rec() {
    let best = -1, bm = 0, bn = 10;
    for (let i = 0; i < 81; i++) if (!v[i]) {
      const m = ALL & ~(R[rowOf(i)] | C[colOf(i)] | B[boxOf(i)]), n = POP[m];
      if (n < bn) { best = i; bm = m; bn = n; if (n < 2) break; }
    }
    if (best < 0) { count++; if (!solution) solution = v.slice(); return; }
    if (!bn) return;
    const r = rowOf(best), c = colOf(best), b = boxOf(best), ds = digits(bm);
    if (rnd) shuffle(ds, rnd);
    for (const d of ds) {
      const m = bit(d);
      v[best] = d; R[r] |= m; C[c] |= m; B[b] |= m;
      rec();
      v[best] = 0; R[r] &= ~m; C[c] &= ~m; B[b] &= ~m;
      if (count >= limit) return;
    }
  })();
  return { count, solution };
}

function candidates(v) {
  const c = new Array(81).fill(0);
  for (let i = 0; i < 81; i++) if (!v[i]) { let m = ALL; for (const p of PEERS[i]) if (v[p]) m &= ~bit(v[p]); c[i] = m; }
  return c;
}

/* --- Beírást adó lépések --- */
function* singles(v, c) {
  for (let u = 0; u < 27; u++) { const e = UNITS[u].filter(i => !v[i]); if (e.length === 1 && c[e[0]]) yield { t: 'last', tier: 1, unit: u, cell: e[0], d: low(c[e[0]]) }; }
  for (const [from, to, tier] of [[18, 27, 1], [0, 18, 2]])
    for (let d = 1; d <= 9; d++) for (let u = from; u < to; u++) {
      let at = -1, n = 0;
      for (const i of UNITS[u]) if (c[i] & bit(d)) { at = i; if (++n > 1) break; }
      if (n === 1) yield { t: 'hidden', tier, unit: u, cell: at, d };
    }
  for (let i = 0; i < 81; i++) if (!v[i] && POP[c[i]] === 1) yield { t: 'naked', tier: 2, cell: i, d: low(c[i]) };
}

/* --- Kizáró lépések. elim: [mező, kizárt számok maszkja] --- */
function step(t, tier, cells, mask, elim, extra) {
  return elim.length ? Object.assign({ t, tier, cells, mask, elim, key: t + ':' + cells.join() + ':' + mask + ':' + (extra && extra.unit !== undefined ? extra.unit : '') }, extra) : null;
}
const elimIn = (c, list, mask) => list.filter(i => c[i] & mask).map(i => [i, c[i] & mask]);
function combos(a, n) {
  const out = [];
  (function go(s, cur) { if (cur.length === n) { out.push(cur); return; } for (let i = s; i < a.length; i++) go(i + 1, cur.concat([a[i]])); })(0, []);
  return out;
}
function* locked(v, c) {
  for (let u = 0; u < 27; u++) for (let d = 1; d <= 9; d++) {
    const cells = UNITS[u].filter(i => c[i] & bit(d));
    if (cells.length < 2 || cells.length > 3) continue;
    for (const w of CU[cells[0]]) {
      if (w === u || (u < 18 && w < 18) || !cells.every(i => CU[i].includes(w))) continue;
      const s = step('locked', 3, cells, bit(d), elimIn(c, UNITS[w].filter(i => !cells.includes(i)), bit(d)), { unit: u, unit2: w });
      if (s) yield s;
    }
  }
}
function* nakedSet(v, c, n) {
  for (let u = 0; u < 27; u++) {
    const e = UNITS[u].filter(i => c[i]), k = e.filter(i => POP[c[i]] <= n);
    if (e.length <= n) continue;
    for (const s of combos(k, n)) {
      const m = s.reduce((a, i) => a | c[i], 0); if (POP[m] !== n) continue;
      const st = step('naked' + n, n === 2 ? 3 : 4, s, m, elimIn(c, e.filter(i => !s.includes(i)), m), { unit: u });
      if (st) yield st;
    }
  }
}
function* hiddenSet(v, c, n) {
  for (let u = 0; u < 27; u++) {
    const e = UNITS[u].filter(i => c[i]); if (e.length <= n) continue;
    const ds = []; for (let d = 1; d <= 9; d++) { const q = e.filter(i => c[i] & bit(d)).length; if (q >= 2 && q <= n) ds.push(d); }
    for (const s of combos(ds, n)) {
      const m = s.reduce((a, d) => a | bit(d), 0), cells = e.filter(i => c[i] & m);
      if (cells.length !== n) continue;
      const st = step('hidden' + n, n === 2 ? 3 : 4, cells, m, cells.filter(i => c[i] & ~m).map(i => [i, c[i] & ~m]), { unit: u });
      if (st) yield st;
    }
  }
}
function* fish(v, c, n) {
  for (const base of [0, 9]) for (let d = 1; d <= 9; d++) {
    const pos = i => base ? rowOf(i) : colOf(i), lines = [];
    for (let l = 0; l < 9; l++) { const cells = UNITS[base + l].filter(i => c[i] & bit(d)); if (cells.length >= 2 && cells.length <= n) lines.push({ l: base + l, cells }); }
    for (const s of combos(lines, n)) {
      const cover = [...new Set(s.flatMap(x => x.cells.map(pos)))]; if (cover.length !== n) continue;
      const cells = s.flatMap(x => x.cells), other = base ? 0 : 9;
      const st = step('fish' + n, 4, cells, bit(d), elimIn(c, cover.flatMap(p => UNITS[other + p]).filter(i => !cells.includes(i)), bit(d)), { lines: s.map(x => x.l), covers: cover.map(p => other + p).sort((a, b) => a - b) });
      if (st) yield st;
    }
  }
}
function* xyWing(v, c) {
  for (let p = 0; p < 81; p++) if (POP[c[p]] === 2) {
    const w = PEERS[p].filter(i => POP[c[i]] === 2 && POP[c[i] & c[p]] === 1);
    for (const [a, b] of combos(w, 2)) {
      const z = c[a] & c[b] & ~c[p];
      if (POP[z] !== 1 || (c[a] & c[p]) === (c[b] & c[p])) continue;
      const st = step('xywing', 4, [p, a, b], z, elimIn(c, PEERS[a].filter(i => i !== p && sees(i, b)), z), {});
      if (st) yield st;
    }
  }
}
const FINDERS = {
  locked, naked2: (v, c) => nakedSet(v, c, 2), hidden2: (v, c) => hiddenSet(v, c, 2),
  naked3: (v, c) => nakedSet(v, c, 3), hidden3: (v, c) => hiddenSet(v, c, 3),
  fish2: (v, c) => fish(v, c, 2), xywing: xyWing, fish3: (v, c) => fish(v, c, 3)
};
const ORDER = Object.keys(FINDERS);
const first = g => { const r = g.next(); return r.done ? null : r.value; };
const applyElim = (c, s) => { for (const [i, m] of s.elim) c[i] &= ~m; };
function findElim(v, c) { for (const t of ORDER) { const s = first(FINDERS[t](v, c)); if (s) return s; } return null; }

/* Emberi módszerekkel végigoldja; a legnehezebb szükséges szintet adja vissza. */
function grade(grid) {
  const v = grid.slice(), c = candidates(v); let tier = 0, left = v.filter(x => !x).length, hard = 0;
  while (left) {
    let s = first(singles(v, c));
    if (s) { v[s.cell] = s.d; c[s.cell] = 0; for (const p of PEERS[s.cell]) c[p] &= ~bit(s.d); left--; }
    else { s = findElim(v, c); if (!s) return { solved: false, tier: 5, hard }; applyElim(c, s); if (s.tier >= 3) hard++; }
    if (s.tier > tier) tier = s.tier;
  }
  return { solved: true, tier, hard, solution: v };
}

const LEVELS = {
  konnyu:   { tier: 1, clues: [40, 44] },
  kozepes:  { tier: 2, clues: [30, 34] },
  nehez:    { tier: 3, clues: [22, 28] },
  szakerto: { tier: 4, clues: [20, 27] }
};
function make(level, rnd) {
  const L = LEVELS[level], sol = solve(new Array(81).fill(0), 1, rnd).solution, v = sol.slice();
  const target = L.clues[0] + Math.floor(rnd() * (L.clues[1] - L.clues[0] + 1));
  let n = 81;
  for (const i of shuffle([...Array(41).keys()], rnd)) {
    const j = 80 - i, k = i === j ? 1 : 2;
    if (n - k < target) continue;
    v[i] = v[j] = 0;
    if (solve(v, 2).count !== 1) { v[i] = sol[i]; v[j] = sol[j]; } else n -= k;
  }
  if (n > L.clues[1]) return null;
  const g = grade(v);
  return g.solved && g.tier === L.tier ? { level, puzzle: v.join(''), solution: sol.join('') } : null;
}
function generate(level, rnd = Math.random) { let p; do p = make(level, rnd); while (!p); return p; }

/* Szövegből (pl. dátum/szint) mindig ugyanazt a véletlensort adja: így lesz mindenhol azonos a napi feladvány. */
function rng(text) {
  let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* Pontozás: alap a szint szerint, gyorsasági pont, levonás hibáért és segítségért; legalább az alap tizede jár. */
const POINTS = { konnyu: [1000, 480], kozepes: [2000, 900], nehez: [3500, 1500], szakerto: [5000, 2400] }; // [alappont, jó idő másodpercben]
function score(level, sec, errors, hints, reveals) {
  const [base, par] = POINTS[level], r = x => Math.round(x / 10) * 10;
  const speed = r(base * Math.max(0, 1 - sec / (2 * par))), err = r(base * .05 * errors), help = r(base * (.08 * hints + .15 * reveals));
  const sum = base + speed - err - help, min = base / 10;
  return { base, speed, err, help, total: Math.max(min, sum), floor: sum < min };
}

/* --- Tipp: a legegyszerűbb következő szám, és ha kell, a hozzá vezető kizárások --- */
function hint(v) {
  let c = candidates(v); const steps = [];
  for (;;) {
    const s = first(singles(v, c));
    if (s) return prune(v, steps, s);
    const e = findElim(v, c); if (!e) return null;
    applyElim(c, e); steps.push(e);
  }
}
function replay(v, steps, target) {
  const c = candidates(v), out = [];
  for (const s of steps) {
    let hit = null; for (const x of FINDERS[s.t](v, c)) if (x.key === s.key) { hit = x; break; }
    if (!hit) return null;
    out.push(Object.assign(hit, { cands: c.slice() })); applyElim(c, hit);
  }
  for (const s of singles(v, c)) if (s.cell === target.cell && s.d === target.d) return out.concat([Object.assign(s, { cands: c.slice(), after: out.length > 0 })]);
  return null;
}
function prune(v, steps, target) {
  let cur = steps.slice(), res = replay(v, cur, target);
  for (let i = cur.length - 1; i >= 0; i--) { const t = cur.filter((_, k) => k !== i), r = replay(v, t, target); if (r) { cur = t; res = r; } }
  return res;
}

/* --- Magyar magyarázatok --- */
const RAG = ['', 'es', 'es', 'as', 'es', 'ös', 'os', 'es', 'as', 'es'];
const BOX = ['bal felső', 'felső középső', 'jobb felső', 'bal középső', 'középső', 'jobb középső', 'bal alsó', 'alsó középső', 'jobb alsó'];
const az = n => (n === 1 || n === 5 ? 'az ' : 'a ');
const num = d => d + '-' + RAG[d];
const cap = s => s[0].toUpperCase() + s.slice(1);
const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' és ' + a[a.length - 1];
const unitName = u => u < 9 ? az(u + 1) + (u + 1) + '. sor' : u < 18 ? az(u - 8) + (u - 8) + '. oszlop' : (u === 25 ? 'az ' : 'a ') + BOX[u - 18] + ' blokk';
const unitIn = u => unitName(u) + 'ban';
const cellName = i => `${rowOf(i) + 1}. sor ${colOf(i) + 1}. oszlop`;
const theNum = d => az(d) + num(d);
const nums = m => join(digits(m).map(num));
function explain(s) {
  const d = s.d || low(s.mask || 1), D = theNum(d);
  switch (s.t) {
    case 'last': return `${cap(unitIn(s.unit))} már csak ez az egy mező üres, és ${D} hiányzik belőle.`;
    case 'hidden': return s.after
      ? `Az előbbi kizárás után ${unitIn(s.unit)} ${D} már csak ide kerülhet.`
      : `${cap(unitIn(s.unit))} ${D} csak ide kerülhet. A többi üres mezőt a pályán lévő ${num(d)} számok már kizárják.`;
    case 'naked': return s.after
      ? `Az előbbi kizárás után ebbe a mezőbe már csak ${D} fér.`
      : `Ebbe a mezőbe csak ${D} jöhet. A sorában, az oszlopában és a blokkjában az összes többi szám már szerepel.`;
    case 'locked': return `${cap(unitIn(s.unit))} ${D} csak a kiemelt mezőkben lehet, és ezek mind ${unitIn(s.unit2)} vannak. Ezért ${unitName(s.unit2)} többi mezőjéből ${D} kizárható.`;
    case 'naked2': return `${cap(unitIn(s.unit))} a két kiemelt mezőbe csak ${nums(s.mask)} kerülhet. Ez a két szám tehát ott lesz, így ${unitName(s.unit)} többi mezőjéből kizárhatók.`;
    case 'naked3': return `${cap(unitIn(s.unit))} a három kiemelt mezőbe csak ${nums(s.mask)} kerülhet. Ez a három szám ott osztozik, így ${unitName(s.unit)} többi mezőjéből kizárhatók.`;
    case 'hidden2': return `${cap(unitIn(s.unit))} ${nums(s.mask)} csak a két kiemelt mezőben lehet. Így ezekbe más szám már nem kerülhet.`;
    case 'hidden3': return `${cap(unitIn(s.unit))} ${nums(s.mask)} csak a három kiemelt mezőben lehet. Így ezekbe más szám már nem kerülhet.`;
    case 'fish2': case 'fish3': return `${cap(join(s.lines.map(unitIn)))} ${D} csak a kiemelt mezőkben lehet. Ezek együtt lefoglalják ${join(s.covers.map(unitName))} ${num(d)} számát, így azok többi mezőjéből ${D} kizárható.`;
    case 'xywing': return `A három kiemelt mezőben csak két-két szám lehet. Bármelyik szám kerül az elsőbe (${cellName(s.cells[0])}), a másik kettő egyike biztosan ${num(d)} lesz. Ezért ${D} kizárható abból a mezőből, amelyik mindkettőt látja.`;
  }
  return '';
}

const api = { UNITS, PEERS, LEVELS, solve, candidates, grade, make, generate, rng, score, hint, explain, digits, bit, rowOf, colOf, boxOf, cellName, theNum, num, cap, singles, FINDERS, POP };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sudoku = api;
})(typeof self !== 'undefined' ? self : this);
