/* Sudoku – felület, mentés, statisztika. Minden adat a telefonon marad. */
(function () {
'use strict';
const S = Sudoku, $ = id => document.getElementById(id);
const NAMES = { konnyu: 'Könnyű', kozepes: 'Közepes', nehez: 'Nehéz', szakerto: 'Szakértő' };
const ABOUT = { konnyu: 'Laza bemelegítés', kozepes: 'Már figyelni kell', nehez: 'Jegyzetelni érdemes', szakerto: 'Igazi fejtörő' };
const THEMES = { vilagos: 'Világos', sotet: 'Sötét', menta: 'Menta', levendula: 'Levendula', barack: 'Barack' };
const OPTIONS = [
  ['errors', 'Hibák jelzése', 'A rossz számok pirosak lesznek'],
  ['clean', 'Jegyzetek takarítása', 'Beíráskor törli a feleslegessé vált jegyzeteket'],
  ['same', 'Azonos számok kiemelése', ''],
  ['timer', 'Időmérő mutatása', ''],
  ['buzz', 'Rezgés', '']
];
const MONTHS = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const SAY = {
  home: ['Na, megjöttél végre?', 'Ma még nem is sudokuztál.', 'Nem hiányoztál. Vagyis… kicsit.', 'Egy sudoku, és máris jobb kedvem lesz.'],
  happy: ['Ma már sudokuztál. Szép nap ez.', 'Jókedvem van, és ez a te érdemed.', 'Elégedett vagyok veled.', 'Még egyet? Szívesen nézem.'],
  start: ['Lássuk, mit tudsz.', 'Figyelek. Szigorúan.', 'Kezdd ott, ahol a legtöbb a szám.', 'Csak nyugodtan, ráérünk.'],
  back: ['Itt hagytuk abba. Vigyáztam rá.', 'Őriztem a helyed.'],
  error: ['Hmpf. Ezt nézd meg még egyszer.', 'Nem jó, de ettől még jól haladsz.', 'Ejnye. Mindenkivel előfordul.', 'Majdnem. Próbálj mást, menni fog.', 'Ezt most nem láttam. Javítsd ki gyorsan.'],
  good: ['Ez az, megvan!', 'Látod, megy ez.', 'Szép munka volt.', 'Ezt már szeretem.'],
  stuck: ['Elakadtál? Nézz rá egy másik blokkra.', 'Semmi baj, a nehezén rágódni kell.', 'Kérj egy tippet, nem árulom el senkinek.'],
  hint: ['Na gyere, megmutatom.', 'Figyelj, ezt így látom.', 'Bölcs dolog segítséget kérni.'],
  reveal: ['Ezt most elárultam.', 'Tessék. Egyszer belefér.'],
  full: ['Betelt a tábla, de valahol hiba van.'],
  win: ['Ezt szépen megoldottad. Büszke vagyok rád.', 'Remek munka. Megérdemelsz egy simogatást. Én is.', 'Tudtam, hogy menni fog.'],
  wake: ['Nem aludtam. Csak pihentettem a szemem.', 'Mi az? Ja, folytatjuk.']
};

/* ---------- mentés ---------- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('morcos.' + k)) || d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem('morcos.' + k, JSON.stringify(v)); } catch { /* betelt vagy tiltott tár: a játék attól még megy */ } };
const set = Object.assign({ theme: 'vilagos', errors: true, clean: true, same: true, timer: true, buzz: true }, load('beallitas', {}));
let stats = load('stat', {}), queue = load('sor', {}), daily = load('napi', {}), gifts = load('ajandek', []);
/* A sima játéknak egy helye van, a napiaknak naponként és szintenként külön: így nem írják felül egymást. */
const slot = g => g.day ? `napi.${g.day}.${g.level}` : 'jatek';
const loadGame = k => { const g = load(k, null); return g && g.v && g.v.length === 81 && g.n && g.sol && g.sol.length === 81 && NAMES[g.level] ? g : null; };
let G = loadGame(load('utolso', 'jatek')) || loadGame('jatek');
const save = () => { if (G) store(slot(G), G); };
const drop = k => { try { localStorage.removeItem('morcos.' + k); } catch { /* nincs mit törölni */ } };
function pruneDaily() { let k = []; try { k = Object.keys(localStorage).filter(x => x.startsWith('morcos.napi.')).sort(); } catch { /* tiltott tár */ } while (k.length > 11) drop(k.shift().slice(7)); }

/* ---------- dátumok ---------- */
const two = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const dayName = d => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8)}.`;
const daysIn = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
const stepMonth = (m, k) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + k, 1); return `${d.getFullYear()}-${two(d.getMonth() + 1)}`; };
const solvedDay = d => !!daily[d] && Object.keys(daily[d]).length > 0;
const solvedIn = m => { let n = 0; for (let i = 1; i <= daysIn(m); i++) if (solvedDay(`${m}-${two(i)}`)) n++; return n; };
const num = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

/* ---------- feladványok előre gyártása a háttérben ---------- */
let worker = null, wait = [];
try {
  worker = new Worker('worker.js');
  worker.onmessage = e => { const w = wait.shift(); if (w) w.done(e.data); };
  worker.onerror = () => { worker = null; const w = wait; wait = []; w.forEach(x => x.done(make(x))); };
} catch { worker = null; }
const make = x => S.generate(x.level, x.seed ? S.rng(x.seed) : undefined);
const produce = (level, seed) => new Promise(done => {
  if (!worker) return setTimeout(() => done(make({ level, seed })), 30);
  wait.push({ level, seed, done }); worker.postMessage({ level, seed });
});
async function fillQueue() { for (const l in NAMES) if (!queue[l]) { const p = await produce(l); queue[l] = p; store('sor', queue); } }

/* ---------- cica ---------- */
let moodTimer = 0, idleSec = 0;
function cat(mood, text, ms) {
  clearTimeout(moodTimer); Cat.mood($('catGame'), mood); if (text !== undefined) $('say').textContent = text;
  if (ms) moodTimer = setTimeout(() => Cat.mood($('catGame'), 'idle'), ms);
}
const buzz = p => { if (set.buzz && navigator.vibrate) navigator.vibrate(p); };

/* ---------- tábla ---------- */
let sel = -1, noteMode = false, H = null, paused = false, dialog = null, screen = 'home', good = 0, busy = false;
const cells = [];
for (let i = 0; i < 81; i++) {
  const b = document.createElement('button'), r = S.rowOf(i), c = S.colOf(i);
  b.className = 'cell'; b.dataset.i = i; cells.push(b); $('board').append(b);
  b.baseClass = 'cell' + (c === 2 || c === 5 ? ' r' : '') + (r === 2 || r === 5 ? ' b' : '') + (c === 8 ? ' lastc' : '') + (r === 8 ? ' lastr' : '');
}
for (let d = 1; d <= 9; d++) { const b = document.createElement('button'); b.dataset.d = d; b.append(String(d), document.createElement('small')); $('pad').append(b); }
$('pad').insertAdjacentHTML('beforeend', '<button id="tErase"><svg viewBox="0 0 24 24"><path d="M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4"/></svg>Törlés</button>');

const given = i => G.p[i] !== '0';
const wrong = i => G.v[i] && G.v[i] !== +G.sol[i];
const noteHtml = (mask, strike, hl) => { let o = '<span class="notes">'; for (let d = 1; d <= 9; d++) { const m = S.bit(d); o += `<span${strike & m ? ' class="x"' : hl & m ? ' class="hl"' : ''}>${mask & m ? d : ''}</span>`; } return o + '</span>'; };

function render() {
  if (!G) return;
  const cls = Array.from({ length: 81 }, () => []), over = {};
  if (H) decorate(H.steps[H.i], cls, over);
  else if (sel >= 0) {
    for (const p of S.PEERS[sel]) cls[p].push('peer');
    if (set.same && G.v[sel]) G.v.forEach((d, i) => { if (d === G.v[sel]) cls[i].push('same'); });
    cls[sel].push('sel');
  }
  const cur = !H && set.same && sel >= 0 ? G.v[sel] : 0;
  for (let i = 0; i < 81; i++) {
    const b = cells[i], d = G.v[i], bad = set.errors && wrong(i);
    b.className = b.baseClass + (given(i) ? ' given' : G.rev.includes(i) ? ' rev' : '') + (bad ? ' err' : '') + (cls[i].length ? ' ' + cls[i].join(' ') : '');
    const h = d ? String(d) : over[i] || (G.n[i] ? noteHtml(G.n[i], 0, cur ? S.bit(cur) : 0) : '');
    if (b.shown !== h) { b.innerHTML = h; b.shown = h; }
    b.setAttribute('aria-label', `${S.cellName(i)}, ${d ? d + (given(i) ? ', megadott' : bad ? ', hibás' : '') : G.n[i] ? 'jegyzet: ' + S.digits(G.n[i]).join(', ') : 'üres'}`);
    b.setAttribute('aria-pressed', i === sel);
  }
  for (const b of $('pad').children) if (b.dataset.d) {
    const left = 9 - G.v.filter(x => x === +b.dataset.d).length;
    b.lastChild.textContent = left > 0 ? left + ' maradt' : 'kész'; b.classList.toggle('done', left <= 0);
  }
  $('tUndo').disabled = !G.h.length; $('tNote').setAttribute('aria-pressed', noteMode);
  $('gLevel').textContent = (G.day ? 'Napi ' + NAMES[G.level].toLowerCase() : NAMES[G.level]); tick();
  $('gErr').textContent = set.errors ? `Hibák: ${G.err}` : ''; $('gErr').classList.toggle('has', G.err > 0);
}
const fmt = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
function tick() { $('gTime').textContent = set.timer && G ? fmt(G.t) : ''; }

/* ---------- lépések ---------- */
const finished = i => S.UNITS.some(u => u.includes(i) && u.every(k => G.v[k] === +G.sol[k])); // betelt egy sor, oszlop vagy blokk
const snap = () => { G.h.push([G.v.join(''), G.n.join(), G.rev.join()]); if (G.h.length > 300) G.h.shift(); };
function put(i, d, how) {
  snap(); G.v[i] = d; G.n[i] = 0;
  if (how === 'reveal') G.rev.push(i);
  if (set.clean && d === +G.sol[i]) for (const p of S.PEERS[i]) G.n[p] &= ~S.bit(d);
  const full = !G.v.includes(0);
  if (full && !G.v.some((_, k) => wrong(k))) return win();
  if (wrong(i) && set.errors) { G.err++; good = 0; cat('offended', pick(SAY.error), 4500); buzz([40, 60, 40]); }
  else if (full) { cat('offended', pick(SAY.full), 6000); buzz([40, 60, 40]); }
  else { buzz(12); if (!how) { if (set.errors && (++good % 8 === 0 || finished(i))) cat('happy', pick(SAY.good), 3500); else if ($('catGame').dataset.mood !== 'idle') cat('idle', ''); } }
  save(); render();
}
function press(d) {
  if (!G || H || paused) return;
  if (sel < 0) return cat('idle', 'Előbb válassz ki egy mezőt.');
  if (given(sel) || G.rev.includes(sel)) return;
  if (noteMode) {
    if (G.v[sel]) return cat('idle', 'Ide már írtál számot. Előbb töröld.');
    snap(); G.n[sel] ^= S.bit(d); buzz(8); save(); return render();
  }
  if (G.v[sel] === d) return erase();
  put(sel, d);
}
function erase() {
  if (!G || H || paused || sel < 0 || given(sel) || G.rev.includes(sel) || (!G.v[sel] && !G.n[sel])) return;
  snap(); G.v[sel] = 0; G.n[sel] = 0; buzz(12); save(); render();
}
function undo() {
  if (!G || H || paused || !G.h.length) return;
  const [v, n, r] = G.h.pop(); G.v = [...v].map(Number); G.n = n.split(',').map(Number); G.rev = r ? r.split(',').map(Number) : [];
  save(); render();
}
function reveal() {
  if (paused || H) return;
  if (sel < 0 || (G.v[sel] && !wrong(sel))) return cat('wise', 'Válassz ki egy üres mezőt, és felfedem.', 4000);
  const i = sel; G.reveals++; cat('wise', pick(SAY.reveal), 3500); put(i, +G.sol[i], 'reveal');
}

/* ---------- tipp ---------- */
function hint() {
  if (paused || H) return;
  const bad = G.v.findIndex((_, i) => wrong(i));
  if (bad >= 0) H = { i: 0, steps: [{ t: 'bad', cell: bad }] };
  else { const s = S.hint(G.v); if (!s) return; H = { i: 0, steps: s }; }
  G.hints++; save(); cat('wise', pick(SAY.hint)); showHint();
}
function showHint() {
  const s = H.steps[H.i], end = H.i === H.steps.length - 1;
  $('hint').hidden = false; for (const e of document.querySelectorAll('.tools,.pad')) e.inert = true;
  $('hTitle').textContent = H.steps.length > 1 ? `Tipp (${H.i + 1}/${H.steps.length})` : 'Tipp';
  $('hText').textContent = s.t === 'bad' ? `Előbb javítsunk: a kiemelt mezőben (${S.cellName(s.cell)}) ${S.theNum(G.v[s.cell])} hibás.` : S.explain(s);
  $('hText').scrollTop = 0; $('hPrev').hidden = !H.i;
  $('hNext').textContent = s.t === 'bad' ? 'Törlöm' : end ? `Beírom ${S.theNum(s.d)}t` : 'Tovább';
  render();
}
function closeHint() { H = null; $('hint').hidden = true; for (const e of document.querySelectorAll('.tools,.pad')) e.inert = false; cat('idle', ''); render(); }
function hintNext() {
  const s = H.steps[H.i];
  if (H.i < H.steps.length - 1) { H.i++; return showHint(); }
  closeHint(); sel = s.cell;
  if (s.t === 'bad') erase(); else put(s.cell, s.d, 'hint');
}
function decorate(s, cls, over) {
  const mark = (a, c) => a.forEach(i => cls[i].push(c));
  if (s.t === 'bad') return mark([s.cell], 'h-elim');
  const units = s.lines || (s.unit !== undefined ? [s.unit, ...(s.unit2 !== undefined ? [s.unit2] : [])] : []);
  units.forEach(u => mark(S.UNITS[u], 'h-unit'));
  if (s.elim) {
    s.cells.forEach(i => { cls[i].push('h-pat'); over[i] = noteHtml(s.cands[i], 0, s.mask); });
    for (const [i, m] of s.elim) { cls[i].push(s.cells.includes(i) ? 'h-pat' : 'h-elim'); over[i] = noteHtml(s.cands[i], m, s.cells.includes(i) ? s.mask : 0); }
    return;
  }
  if (!s.after) { // melyik beírt számok zárják ki a többi mezőt
    if (s.t === 'hidden') { const e = S.UNITS[s.unit].filter(i => !G.v[i] && i !== s.cell); G.v.forEach((d, i) => { if (d === s.d && e.some(x => S.PEERS[x].includes(i))) cls[i].push('h-block'); }); }
    if (s.t === 'naked') { const seen = new Set(); S.PEERS[s.cell].forEach(i => { if (G.v[i] && !seen.has(G.v[i])) { seen.add(G.v[i]); cls[i].push('h-block'); } }); }
  }
  cls[s.cell].push('h-goal'); over[s.cell] = `<span class="goal">${s.d}</span>`;
}

/* ---------- játék indítása, vége ---------- */
async function start(level, day) {
  if (busy) return;
  closeDialog(); if (G) save();
  const old = day && loadGame(slot({ level, day })); if (old) { G = old; return openGame(pick(SAY.back)); }
  const from = screen, say = $(from === 'daily' ? 'dSay' : 'homeSay'); busy = true; say.textContent = 'Egy pillanat, kitalálok egy jót…';
  let p = !day && queue[level]; if (p) delete queue[level]; else p = await produce(level, day && `${day}/${level}`);
  busy = false; store('sor', queue); if (screen !== from || dialog) return; // közben máshova lépett
  G = { level, p: p.puzzle, sol: p.solution, v: [...p.puzzle].map(Number), n: new Array(81).fill(0), rev: [], h: [], t: 0, err: 0, hints: 0, reveals: 0 };
  if (day) { G.day = day; G.again = !!(daily[day] && daily[day][level]); pruneDaily(); }
  if (!G.again) { const s = stats[level] = stats[level] || { started: 0, done: 0, total: 0, best: 0, solo: 0 }; s.started++; store('stat', stats); }
  save(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  openGame(pick(SAY.start)); fillQueue();
}
function openGame(text) {
  store('utolso', slot(G)); sel = -1; H = null; noteMode = false; paused = false; good = 0; idleSec = 0; $('hint').hidden = true; $('paused').hidden = true;
  show('game'); render(); cat('idle', text);
}
function win() {
  const g = G, solo = !g.hints && !g.reveals, sc = S.score(g.level, g.t, g.err, g.hints, g.reveals); let best = false, record = false, gift = 0;
  if (!g.again) {
    const s = stats[g.level] = stats[g.level] || { started: 1, done: 0, total: 0, best: 0, solo: 0 }; best = solo && (!s.best || g.t < s.best); record = sc.total > (s.top || 0);
    s.done++; s.total += g.t; if (solo) { s.solo++; if (best) s.best = g.t; }
    s.pts = (s.pts || 0) + sc.total; if (record) s.top = sc.total; store('stat', stats);
  }
  store('megoldva', today());
  if (g.day) {
    const d = daily[g.day] = daily[g.day] || {}, m = g.day.slice(0, 7); if (!g.again) d[g.level] = sc.total; store('napi', daily);
    if (!gifts.includes(m) && solvedIn(m) === daysIn(m)) { gifts.push(m); store('ajandek', gifts); gift = +m.slice(5); }
  }
  render(); drop(slot(g)); G = null; buzz([30, 50, 30, 50, 80]); cat('happy', '');
  const line = (t, v, c = '') => `<span class="${c}">${t}</span><span class="${c}">${v}</span>`;
  openDialog(`<div id="catWin"></div><h2 class="center">Megoldottad!</h2><p class="center">${g.day ? `${S.cap(dayName(g.day))} kipipálva. ` : ''}${pick(SAY.win)}</p>
    <div class="facts center"><div><b>${fmt(g.t)}</b><span>${best ? 'új legjobb idő' : 'idő'}</span></div><div><b>${g.err}</b><span>hiba</span></div><div><b>${g.hints + g.reveals}</b><span>segítség</span></div></div>
    ${g.again ? '<p class="center soft">Ezt a napit már megoldottad, ezért most nem jár érte új pont.</p>' : `<div class="pts">${line(NAMES[g.level] + ' szint', num(sc.base))}${sc.speed ? line('Gyorsaság', '+' + num(sc.speed)) : ''}${sc.err ? line('Hibák', '−' + num(sc.err)) : ''}${sc.help ? line('Segítség', '−' + num(sc.help)) : ''}${line(record ? 'Pont, új rekord' : sc.floor ? 'Pont (ennyi mindenképp jár)' : 'Pont', num(sc.total), 'sum')}</div>`}
    ${gift ? `<button class="big primary" data-gift="${gift}">Ajándékod érkezett</button>` : ''}
    ${g.day ? `<button class="big${gift ? '' : ' primary'}" data-cal>Vissza a naptárhoz</button>` : `<button class="big primary" data-new="${g.level}">Még egy ${NAMES[g.level].toLowerCase()}</button>`}<button class="big" data-home>Kezdőlap</button>`, g.day ? 'win-day' : 'win');
  Cat.mount($('catWin'), 'happy');
}
function openGift(m) {
  set.gift = m; store('beallitas', set); Cat.wear(m);
  openDialog(`<div id="catWin"></div><h2 class="center">${S.cap(Cat.gift(m))}</h2><p class="center">Minden napot kipipáltál ebben a hónapban, ezért a cica ezt kapta tőled. A napi sudoku oldalán bármikor leveheted vagy lecserélheted.</p><button class="big primary" data-cal>Köszönöm</button>`, 'win-day');
  Cat.mount($('catWin'), 'happy');
}
function pause(on) {
  if (!G || screen !== 'game' || on === paused) return; if (H) closeHint();
  paused = on; $('paused').hidden = !on; $('board').inert = on; if (on) { save(); cat('sleep', 'Szundítok egyet.'); } else { idleSec = 0; cat('idle', pick(SAY.wake)); }
}

/* ---------- képernyők, ablakok, Vissza gomb ---------- */
const guard = () => { if (!(history.state && history.state.g)) history.pushState({ g: 1 }, ''); };
const SCREENS = ['home', 'daily', 'game'];
function show(name) {
  if (name !== 'game') { if (G) { if (H) closeHint(); save(); } paused = false; $('board').inert = false; }
  screen = name; for (const x of SCREENS) $(x).hidden = x !== name;
  if (name !== 'home') guard();
  if (name === 'home') home(); else if (name === 'daily') calendar();
}
function home() {
  if (!G) G = loadGame('jatek');
  const good = load('megoldva', '') === today(), pts = Object.values(stats).reduce((a, s) => a + (s.pts || 0), 0), b = $('bCont');
  Cat.mood($('catHome'), good ? 'happy' : 'idle'); $('homeSay').textContent = pick(good ? SAY.happy : SAY.home);
  $('homePts').textContent = pts ? num(pts) + ' pont' : '';
  $('dailyState').textContent = S.cap(dayName(today())) + (solvedDay(today()) ? ' Kész, kipipálva.' : ' Még vár rád.');
  b.hidden = !G; if (G) b.textContent = `Folytatás: ${G.day ? `napi ${NAMES[G.level].toLowerCase()}, ${dayName(G.day)}` : NAMES[G.level].toLowerCase()} (${fmt(G.t)})`;
}

/* ---------- napi sudoku ---------- */
let calM = '', calD = '';
function calendar() {
  const now = today(); if (!calM) { calM = now.slice(0, 7); calD = now; }
  const n = daysIn(calM), first = (new Date(+calM.slice(0, 4), +calM.slice(5) - 1, 1).getDay() + 6) % 7, done = solvedIn(calM), gift = Cat.gift(+calM.slice(5));
  $('mName').textContent = `${calM.slice(0, 4)}. ${MONTHS[+calM.slice(5) - 1]}`;
  $('mNext').disabled = calM >= now.slice(0, 7); $('mPrev').disabled = calM <= stepMonth(now.slice(0, 7), -12);
  $('days').innerHTML = Array.from({ length: n }, (_, i) => {
    const d = `${calM}-${two(i + 1)}`, ok = solvedDay(d);
    return `<button data-day="${d}"${i ? '' : ` style="grid-column-start:${first + 1}"`} class="${ok ? 'done' : ''}${d === now ? ' today' : ''}${d === calD ? ' on' : ''}"${d > now ? ' disabled' : ''} aria-label="${dayName(d)}${ok ? ', kész' : ''}" aria-pressed="${d === calD}">${i + 1}</button>`;
  }).join('');
  $('mBar').style.width = done / n * 100 + '%';
  $('mGoal').textContent = gifts.includes(calM) ? `Mind a ${n} nap kész, tiéd az ajándék: ${gift}.` : `${n} napból ${done} kész. Ha mind megvan, a cica ajándékot kap: ${gift}.`;
  $('dName').textContent = S.cap(dayName(calD));
  $('dSay').textContent = solvedDay(calD) ? 'Kipipálva. Ha van kedved, a többi szintet is megcsinálhatod.' : 'Válassz szintet. Egy is elég a pipához.';
  $('dLevels').innerHTML = Object.keys(NAMES).map(l => { const p = (daily[calD] || {})[l], g = loadGame(slot({ level: l, day: calD })); return `<button data-l="${l}">${NAMES[l]}<small>${g ? `Folytatás, ${fmt(g.t)}` : p ? `Kész, ${num(p)} pont` : ABOUT[l]}</small></button>`; }).join('');
  const have = [...new Set(gifts.map(m => +m.slice(5)))].sort((a, b) => a - b);
  $('gifts').innerHTML = have.length ? `<b>A cica ruhatára</b><div>${have.map(m => `<button data-wear="${m}" aria-pressed="${set.gift === m}">${S.cap(Cat.gift(m))}</button>`).join('')}</div>` : '';
}
let before = null;
function openDialog(html, name) { if (!dialog) before = document.activeElement; dialog = name; $('dlg').innerHTML = html; $('dlg').scrollTop = 0; $('veil').hidden = false; for (const x of SCREENS) $(x).inert = true; guard(); $('dlg').focus({ preventScroll: true }); }
function closeDialog() { if (!dialog) return; dialog = null; $('veil').hidden = true; $('dlg').innerHTML = ''; for (const x of SCREENS) $(x).inert = false; if (before && before.isConnected) before.focus({ preventScroll: true }); }
function dismiss() { const w = dialog; closeDialog(); if (w === 'win') show('home'); else if (w === 'win-day') show('daily'); else if (screen === 'home') home(); }
const leave = () => show(screen === 'game' && G && G.day ? 'daily' : 'home');
addEventListener('popstate', () => {
  if (dialog) dismiss(); else if (H) closeHint(); else if (screen !== 'home') leave();
  if (screen !== 'home') guard();
});
const row = (id, t, d) => `<button class="row" role="switch" data-opt="${id}" aria-checked="${!!set[id]}"><span>${t}${d ? `<small>${d}</small>` : ''}</span><span class="sw"></span></button>`;
function settings() {
  openDialog(`<h2>Beállítások</h2><h3>Téma</h3><div class="themes">${Object.keys(THEMES).map(t => `<button data-theme="${t}" data-set-theme aria-pressed="${set.theme === t}"><i></i>${THEMES[t]}</button>`).join('')}</div>
    <div>${OPTIONS.map(o => row(...o)).join('')}</div><button class="big primary" data-close>Kész</button>`, 'set');
}
function statistics() {
  const L = Object.keys(NAMES), of = l => stats[l] || {}, sum = k => L.reduce((a, l) => a + (of(l)[k] || 0), 0);
  openDialog(`<h2>Statisztika</h2><p>${sum('done') ? `Eddig ${sum('done')} feladványt oldottál meg, és <b>${num(sum('pts'))} pontot</b> gyűjtöttél.` : 'Még nincs megoldott feladványod. A cica türelmesen vár.'}</p>
    <table><tr><th>Szint</th><th>Kész</th><th>Átlag</th><th>Legjobb*</th><th>Rekord</th></tr>${L.map(l => { const s = of(l); return `<tr><td>${NAMES[l]}</td><td>${s.done || 0}/${s.started || 0}</td><td>${s.done ? fmt(Math.round(s.total / s.done)) : '–'}</td><td>${s.best ? fmt(s.best) : '–'}</td><td>${s.top ? num(s.top) : '–'}</td></tr>`; }).join('')}</table>
    <p class="soft">* A legjobb időbe csak a segítség nélkül megoldott játékok számítanak. A rekord az egy játékban szerzett legtöbb pont.</p>
    <h3>Így jár a pont</h3><p class="soft">Nehezebb szintért több az alappont, és minél gyorsabb vagy, annál több jön hozzá. Egy hiba az alappont 5%-ába, egy tipp 8%-ába, egy felfedés 15%-ába kerül.</p>
    <button class="big primary" data-close>Kész</button><button class="big" data-reset>Statisztika törlése</button>`, 'stat');
}
function askNew(level) {
  const g = G && !G.day ? G : loadGame('jatek'); if (!g) return start(level);
  openDialog(`<h2>Új játékot kezdesz?</h2><p>A félbehagyott ${NAMES[g.level].toLowerCase()} játékod elvész.</p><button class="big primary" data-close>Mégsem</button><button class="big" data-new="${level}">Igen, új ${NAMES[level].toLowerCase()} játék</button>`, 'new');
}
function theme() {
  document.documentElement.dataset.theme = set.theme;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
}

/* ---------- események ---------- */
$('dlg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('close' in d) dismiss();
  else if (d.new) start(d.new);
  else if ('home' in d) { closeDialog(); show('home'); }
  else if ('cal' in d) { closeDialog(); show('daily'); }
  else if (d.gift) openGift(+d.gift);
  else if ('setTheme' in d) { set.theme = d.theme; store('beallitas', set); theme(); for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); }
  else if (d.opt) { set[d.opt] = !set[d.opt]; b.setAttribute('aria-checked', set[d.opt]); store('beallitas', set); if (screen === 'game') render(); }
  else if ('reset' in d) { if (d.sure) { stats = {}; store('stat', stats); statistics(); } else { d.sure = 1; b.textContent = 'Biztosan törlöd? Nem vonható vissza.'; } }
});
$('veil').addEventListener('click', e => { if (e.target === $('veil') && !dialog.startsWith('win')) dismiss(); });
$('levels').innerHTML = Object.keys(NAMES).map(l => `<button data-l="${l}">${NAMES[l]}<small>${ABOUT[l]}</small></button>`).join('');
$('levels').addEventListener('click', e => { const b = e.target.closest('button'); if (b) askNew(b.dataset.l); });
$('board').addEventListener('click', e => { const b = e.target.closest('.cell'); if (!b || !G) return; if (H) closeHint(); sel = +b.dataset.i; render(); });
$('pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.dataset.d ? press(+b.dataset.d) : erase(); });
const on = (id, f) => $(id).addEventListener('click', f);
on('bCont', () => openGame(pick(SAY.back))); on('bStats', statistics); on('bSet', settings); on('bSet2', settings);
on('bBack', leave); on('dBack', () => show('home')); on('bDaily', () => { calM = ''; show('daily'); });
const turn = k => { calM = stepMonth(calM, k); const now = today(); calD = calM === now.slice(0, 7) ? now : `${calM}-01`; calendar(); }; on('mPrev', () => turn(-1)); on('mNext', () => turn(1));
$('days').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !busy) { calD = b.dataset.day; calendar(); } });
$('dLevels').addEventListener('click', e => { const b = e.target.closest('button'); if (b) start(b.dataset.l, calD); });
$('gifts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const m = +b.dataset.wear; set.gift = set.gift === m ? 0 : m; store('beallitas', set); Cat.wear(set.gift); calendar(); });
 on('bPause', () => pause(!paused)); on('paused', () => pause(false));
on('tUndo', undo); on('tHint', hint); on('tReveal', reveal); on('tNote', () => { if (!paused) { noteMode = !noteMode; render(); } });
on('hClose', closeHint); on('hNext', hintNext); on('hPrev', () => { H.i--; showHint(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (dialog) dismiss(); else if (H) closeHint(); return; }
  if (dialog || screen !== 'game' || !G || e.ctrlKey || e.metaKey) return;
  const mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (/^[1-9]$/.test(e.key)) press(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete') erase();
  else if (mv && !H) { e.preventDefault(); sel = sel < 0 ? 40 : (sel + mv + 81) % 81; render(); cells[sel].focus(); }
});

/* Tétlenség: előbb bátorít, aztán elalszik. */
function wake() { if (idleSec >= 90 && G && !paused && !H && screen === 'game') cat('idle', pick(SAY.wake)); idleSec = 0; }
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
setInterval(() => {
  if (!G || screen !== 'game' || document.hidden || paused || dialog) return;
  G.t++; tick(); if (G.t % 5 === 0) save();
  if (H) { idleSec = 0; return; }
  idleSec++; if (idleSec === 40) cat('idle', pick(SAY.stuck)); if (idleSec === 90) cat('sleep', '');
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (!dialog && !busy && screen === 'home') home(); else if (!dialog && !busy && screen === 'daily') calendar(); });
addEventListener('pagehide', save);

/* ---------- indulás ---------- */
theme(); Cat.wear(set.gift || 0); Cat.mount($('catHome')); Cat.mount($('catGame')); show('home'); fillQueue();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
