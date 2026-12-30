/* A cica. Saját SVG-rajz öt hangulattal: idle, happy, offended, wise, sleep.
   A bundás rétegek külön elemek, így mozgatáskor a telefonnak nem kell újrarajzolnia őket. */
(function () {
'use strict';
const BODY = 'M240 170C322 170 366 204 396 262C424 318 434 376 408 410C396 426 370 430 340 430H140C110 430 84 426 72 410C46 376 56 318 84 262C114 204 158 170 240 170Z';
const HEAD = 'M240 64C290 64 324 82 337 118C348 140 362 164 357 190C349 228 304 246 240 246C176 246 131 228 123 190C118 164 132 140 143 118C156 82 190 64 240 64Z';
const LEG = 'M112 418C104 380 106 336 126 308C146 288 176 300 184 334C190 364 186 396 184 418Z';
const EAR = 'M200 72C176 57 146 48 122 52C112 54 110 62 114 72C121 93 134 112 150 124Z';
const TAIL = 'M352 428C402 434 450 420 454 384C456 362 436 354 426 368C416 388 392 396 356 396Z';
const G = {
  body: k => `<radialGradient id="${k}body" gradientUnits="userSpaceOnUse" cx="235" cy="275" r="215"><stop offset="0" stop-color="#98a1b0"/><stop offset=".55" stop-color="#7a8494"/><stop offset="1" stop-color="#4d5563"/></radialGradient>`,
  head: k => `<radialGradient id="${k}head" gradientUnits="userSpaceOnUse" cx="232" cy="130" r="135"><stop offset="0" stop-color="#99a2b1"/><stop offset=".6" stop-color="#7f8999"/><stop offset="1" stop-color="#5a6270"/></radialGradient>`,
  leg: k => `<linearGradient id="${k}leg" x1="0" x2="1"><stop offset="0" stop-color="#596170"/><stop offset=".45" stop-color="#8b94a3"/><stop offset="1" stop-color="#5b6371"/></linearGradient>`,
  paw: k => `<linearGradient id="${k}paw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a1a9b6"/><stop offset="1" stop-color="#68717f"/></linearGradient>`,
  ear: k => `<linearGradient id="${k}ear" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a7382"/><stop offset="1" stop-color="#7f8999"/></linearGradient><linearGradient id="${k}earin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#94808b"/><stop offset="1" stop-color="#4c4a56"/></linearGradient>`,
  iris: k => `<radialGradient id="${k}iris"><stop offset=".25" stop-color="#ffcf4d"/><stop offset=".7" stop-color="#f2a01c"/><stop offset="1" stop-color="#a95c08"/></radialGradient><linearGradient id="${k}lidsh" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#1d1205" stop-opacity=".6"/><stop offset="1" stop-color="#1d1205" stop-opacity="0"/></linearGradient>`,
  puff: k => `<radialGradient id="${k}puff"><stop offset="0" stop-color="#b9c0cb"/><stop offset=".6" stop-color="#a5adba" stop-opacity=".75"/><stop offset="1" stop-color="#8a93a2" stop-opacity="0"/></radialGradient>`,
  dark: k => `<radialGradient id="${k}dark"><stop offset="0" stop-color="#2e3440" stop-opacity=".62"/><stop offset="1" stop-color="#2e3440" stop-opacity="0"/></radialGradient>`,
  sh: k => `<radialGradient id="${k}sh"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset=".7" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`
};
/* Szemek és száj hangulatonként. brow: [bal, jobb] szemöldök; mindkettő a bal szem tükrözhető rajza. */
const BROW_LOW = ['M-26 -23C-12 -32 10 -29 27 -13', 8, .5], BROW_SOFT = ['M-24 -20C-10 -36 12 -36 24 -22', 4, .3], BROW_UP = ['M-27 -28C-13 -47 11 -46 25 -30', 8, .5];
const CLOSED = 'M-25 2C-12 13 10 15 24 9';
const MOUTH_SAD = 'M240 187V199C232 203 218 206 208 217M240 199C248 203 262 206 272 217';
const MOODS = {
  idle: { shape: 'M-25 -4C-19 -22 11 -20 24 2C20 26 -18 28 -25 -4Z', lid: 'M-26 -5C-19 -22 11 -20 25 3', lw: 5.5, p: [-3, 3, 10, 13], hl: [3.6, 3.2, 1.5, .5], brow: [BROW_LOW, BROW_LOW], shut: CLOSED, mouth: MOUTH_SAD },
  happy: { shape: 'M-25 1C-22 -27 16 -30 25 2C19 21 -17 22 -25 1Z', lid: 'M-25 1C-22 -27 16 -30 25 2', lw: 4, p: [0, -2, 15, 16], hl: [5, 4.6, 2.6, .9], brow: [BROW_SOFT, BROW_SOFT], shut: 'M-24 9C-14 -5 13 -6 24 8', mouth: 'M240 187V197C234 210 214 212 200 198q-5-3-6-8M240 197C246 210 266 212 280 198q5-3 6-8' },
  offended: { shape: 'M-25 -2C-18 -16 12 -14 24 3C19 22 -18 24 -25 -2Z', lid: 'M-26 -3C-18 -16 12 -14 25 4', lw: 6, p: [10, 1, 9, 11], hl: [3.2, 2.8, 1.4, .5], brow: [BROW_LOW, BROW_UP], shut: CLOSED, mouth: 'M240 187V200M218 210C228 201 250 200 266 207' },
  wise: { shape: 'M-25 -1C-15 -11 14 -11 24 1C19 23 -18 24 -25 -1Z', lid: 'M-26 -2C-15 -12 14 -12 25 1', lw: 6, p: [0, 7, 11, 12], hl: [3.2, 2.6, 1.4, .5], brow: [BROW_SOFT, BROW_UP], shut: CLOSED, mouth: 'M240 187V199C233 207 219 207 210 201M240 199C247 207 261 207 270 201' },
  sleep: { asleep: true, brow: [BROW_SOFT, BROW_SOFT], shut: CLOSED, mouth: 'M240 187V199C233 206 221 206 213 202M240 199C247 206 259 206 267 202' }
};
/* Havi ajándékok, 1–12. hónap. [név, réteg (H: fej, B: test), rajz] */
const petals = (x, y, r, c, mid, n = 8) => { let o = ''; for (let i = 0; i < n; i++) o += `<ellipse cx="${x}" cy="${(y - r * .62).toFixed(1)}" rx="${(r * .27).toFixed(1)}" ry="${(r * .44).toFixed(1)}" fill="${c}" stroke="rgba(40,45,60,.25)" stroke-width="1" transform="rotate(${360 / n * i} ${x} ${y})"/>`; return o + `<circle cx="${x}" cy="${y}" r="${(r * .3).toFixed(1)}" fill="${mid}"/>`; };
const line = (d, c, w, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
const BAND = 'M136 226C178 256 302 256 344 226C352 240 350 256 340 264C300 290 180 290 140 264C130 256 128 240 136 226Z';
const ITEMS = {
  1: ['kötött sapka', 'H', fill('M166 88C162 14 318 14 314 88Z', '#4f7fb5') + line('M200 42L194 76M226 32L224 76M254 32L256 76M280 42L286 76', '#335d8c', 4, .55) + '<rect x="154" y="70" width="172" height="27" rx="13" fill="#e9eef5"/>' + line('M172 76v15M190 76v15M208 76v15M226 76v15M244 76v15M262 76v15M280 76v15M298 76v15', '#b4c1d2', 4) + '<circle cx="240" cy="24" r="17" fill="#e9eef5"/>' + line('M230 18l6 5M246 14l-3 8M250 27l-8 0M234 33l4-6', '#b4c1d2', 3)],
  2: ['szívecskés csokornyakendő', 'B', fill('M240 270C218 246 188 246 184 258C180 268 180 280 184 290C190 300 220 292 240 272C260 292 290 300 296 290C300 280 300 268 296 258C292 246 262 246 240 270Z', '#c23a4b') + line('M196 262q14 4 26 10M196 284q14-2 26-10M284 262q-14 4-26 10M284 284q-14-2-26-10', '#8f2435', 3, .6) + fill('M240 288C222 274 222 258 232 258C237 258 240 263 240 266C240 263 243 258 248 258C258 258 258 274 240 288Z', '#ffb9c4')],
  3: ['kokárda', 'B', fill('M290 306L276 352L288 346L296 356L304 310Z', '#c8323c') + fill('M298 308L300 358L308 348L320 354L312 306Z', '#3f8a52') + '<circle cx="300" cy="296" r="25" fill="#3f8a52"/><circle cx="300" cy="296" r="17" fill="#fbfaf5"/><circle cx="300" cy="296" r="9" fill="#c8323c"/>' + line('M300 273v5M300 314v5M277 296h5M318 296h5M284 280l4 4M312 308l4 4M316 280l-4 4M288 308l-4 4', '#2b6339', 2.5, .7)],
  4: ['tavaszi virág', 'H', fill('M326 96C346 84 366 92 372 106C352 114 336 110 326 96Z', '#5f9b5c') + fill('M310 104C302 122 310 138 324 142C330 126 326 112 310 104Z', '#5f9b5c') + petals(316, 92, 27, '#f2a3bd', '#f5cf5b', 7)],
  5: ['margarétakoszorú', 'H', line('M146 112C168 68 312 68 334 112', '#5f9b5c', 8) + [[148, 108], [172, 86], [204, 74], [240, 70], [276, 74], [308, 86], [332, 108]].map(p => petals(p[0], p[1], 20, '#fdfcf6', '#f2bd3a')).join('')],
  6: ['szalmakalap', 'H', '<ellipse cx="240" cy="82" rx="122" ry="19" fill="#dcb869"/>' + fill('M184 80C182 16 298 16 296 80C270 90 210 90 184 80Z', '#ebcb82') + fill('M184 62C210 72 270 72 296 62L296 80C270 90 210 90 184 80Z', '#b5473f') + line('M128 84C170 98 310 98 352 84M196 52C220 58 260 58 284 52M206 43C224 47 256 47 274 43', '#b58f43', 2.5, .6)],
  7: ['napszemüveg', 'H', line('M130 104L156 92M350 104L324 92M224 92Q240 84 256 92', '#23262f', 6) + ['M154 82H226C228 100 218 114 194 114C168 114 154 102 154 82Z', 'M254 82H326C326 102 312 114 286 114C262 114 252 100 254 82Z'].map(d => `<path d="${d}" fill="#2c3444" stroke="#23262f" stroke-width="5" stroke-linejoin="round"/>`).join('') + line('M168 90L180 104M268 90L280 104', '#8fa9c9', 5, .7)],
  8: ['matrózkendő', 'B', fill(BAND, '#2f5b94') + line('M148 252C188 274 292 274 332 252', '#f2f5fa', 4) + fill('M232 276L200 330L226 326Z', '#2f5b94') + fill('M248 276L280 330L254 326Z', '#264b7b') + line('M209 320l16-2M271 320l-16-2', '#f2f5fa', 4) + '<rect x="224" y="264" width="32" height="22" rx="9" fill="#c23a4b"/>'],
  9: ['olvasószemüveg', 'H', ['192', '288'].map(x => `<circle cx="${x}" cy="148" r="38" fill="#fff" fill-opacity=".1" stroke="#b98a35" stroke-width="5"/>`).join('') + line('M230 146Q240 138 250 146M154 144L130 134M326 144L350 134', '#b98a35', 5) + line('M170 126q8-8 18-9M266 126q8-8 18-9', '#fff', 4, .6)],
  10: ['tökkalap', 'H', '<ellipse cx="196" cy="62" rx="34" ry="30" fill="#d8752a"/><ellipse cx="284" cy="62" rx="34" ry="30" fill="#d8752a"/><ellipse cx="218" cy="58" rx="32" ry="35" fill="#e6863a"/><ellipse cx="262" cy="58" rx="32" ry="35" fill="#e6863a"/><ellipse cx="240" cy="57" rx="25" ry="37" fill="#f09a4c"/>' + fill('M232 26C232 12 238 4 252 2L256 10C248 14 247 20 248 28Z', '#5c7d43') + line('M248 24C264 10 280 18 276 28C272 34 264 28 270 22', '#5c7d43', 4)],
  11: ['meleg sál', 'B', fill('M276 262L318 256L330 350L288 356Z', '#c99526') + line('M280 292l42-5M284 324l42-5', '#8f3f36', 9) + line('M291 356v12M301 355v12M311 354v12M321 352v12', '#c99526', 5) + fill(BAND, '#dba936') + line('M168 246l-8 26M206 256l-4 26M246 259v26M286 256l6 24', '#8f3f36', 9) + line('M146 250C190 272 290 272 334 250', '#a87713', 2.5, .5)],
  12: ['mikulássapka', 'H', fill('M170 82C182 18 244 -8 300 8C334 18 350 42 350 62C336 46 320 42 304 46C310 58 312 70 310 82Z', '#c2313c') + line('M300 44C284 34 262 32 246 36M304 48C300 60 300 68 302 76', '#8c1e28', 4, .5) + '<rect x="154" y="68" width="172" height="28" rx="14" fill="#f7f5f0"/>' + line('M172 78q8 6 14 0M200 86q8 5 14 0M228 77q8 6 14 0M256 86q8 5 14 0M284 77q8 6 14 0', '#d4d0c6', 3) + '<circle cx="350" cy="66" r="17" fill="#f7f5f0"/>' + line('M342 62q6 5 11 0M348 72q5 4 9-1', '#d4d0c6', 3)]
};
const mir = s => `<g transform="translate(480 0) scale(-1 1)">${s}</g>`;
const svg = s => `<svg viewBox="14 24 456 424" aria-hidden="true" focusable="false">${s}</svg>`;

function eye(k, mood, x, m) {
  const c = MOODS[mood], id = `${k}${mood}${x}`, b = c.brow[m > 0 ? 0 : 1];
  let o = `<g transform="translate(${x} 148)">`;
  if (!c.asleep) {
    const [px, py, rx, ry] = c.p, h = c.hl;
    o += `<clipPath id="${id}"><path transform="scale(${m} 1)" d="${c.shape}"/></clipPath><g class="open"><path transform="scale(${m} 1)" d="${c.shape}" fill="#262a33" stroke="#262a33" stroke-width="6" stroke-linejoin="round"/>
    <g clip-path="url(#${id})"><circle cx="${px}" cy="${py}" r="34" fill="url(#${k}iris)"/><circle cx="${px}" cy="${py}" r="16" fill="none" stroke="#a85a08" stroke-width="11" stroke-dasharray="1 3.2" opacity=".28"/>
    <ellipse cx="${px}" cy="${py}" rx="${rx}" ry="${ry}" fill="#14161c"/><rect x="-30" y="-30" width="60" height="36" fill="url(#${k}lidsh)"/>
    <ellipse cx="${px + 5}" cy="${py - 7}" rx="${h[0]}" ry="${h[1]}" fill="#fff"/><circle cx="${px - 6}" cy="${py + 7}" r="${h[2]}" fill="#fff" opacity="${h[3]}"/></g>
    <path transform="scale(${m} 1)" d="${c.lid}" fill="none" stroke="#262a33" stroke-width="${c.lw}" stroke-linecap="round"/></g>`;
  }
  return o + `<path class="shut" transform="scale(${m} 1)" d="${c.shut}" fill="none" stroke="#262a33" stroke-width="5" stroke-linecap="round"/>
    <path transform="scale(${m} 1)" d="${b[0]}" fill="none" stroke="#4b5362" stroke-width="${b[1]}" stroke-linecap="round" opacity="${b[2]}"/></g>`;
}
function markup(k) {
  const leg = `<path class="furL" d="${LEG}" fill="url(#${k}leg)"/><path class="furP" d="M112 416C104 400 112 389 126 386C140 381 160 381 172 387C188 392 192 404 186 418C178 432 122 433 112 416Z" fill="url(#${k}paw)"/>
    <path d="M134 429C130 420 130 412 133 405M150 431C148 421 148 412 150 404M167 429C168 420 168 412 165 405" stroke="#454c59" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`;
  const ear = kk => `<defs>${G.ear(kk)}</defs>`, earIn = kk => `<path class="furE" d="${EAR}" fill="url(#${kk}ear)"/><path d="M180 74C162 65 142 60 125 61C127 79 138 97 151 108C158 94 168 83 180 74Z" fill="url(#${kk}earin)"/>
    <path d="M152 112C148 98 142 86 134 76M160 104C156 92 150 82 143 72M169 95C166 86 161 78 155 70" stroke="#aab2bf" stroke-width="1.6" fill="none" opacity=".75"/>`;
  const wh = `<path d="M196 196C160 188 124 188 92 198M195 202C162 202 128 208 100 222M198 208C172 214 146 226 126 242M197 190C166 176 136 170 108 172" fill="none" stroke="#eef1f5" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
    <path d="M192 192h.1M185 199h.1M194 203h.1M203 196h.1M202 208h.1" stroke="#4b5260" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>`;
  const faces = Object.keys(MOODS).map(m => `<g class="mood ${m}">${eye(k, m, 192, 1)}${eye(k, m, 288, -1)}</g>`).join('');
  const mouths = Object.keys(MOODS).map(m => `<path class="mood ${m}" d="${MOODS[m].mouth}" stroke="#343a46" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return `<div class="ly">${svg(`<defs>${G.sh(k)}</defs><ellipse cx="244" cy="430" rx="212" ry="15" fill="url(#${k}sh)"/>`)}</div>
  <div class="ly c-tail">${svg(`<path class="furT" d="${TAIL}" fill="#616a79"/>`)}</div>
  <div class="ly c-body">${svg(`<defs>${G.body(k)}${G.leg(k)}${G.paw(k)}${G.dark(k)}${G.puff(k + 'b')}<clipPath id="${k}bc"><path d="${BODY}"/></clipPath></defs>
    <path class="furB" d="${BODY}" fill="url(#${k}body)"/><g clip-path="url(#${k}bc)"><ellipse cx="240" cy="240" rx="132" ry="52" fill="url(#${k}dark)"/><ellipse cx="240" cy="432" rx="95" ry="34" fill="url(#${k}dark)"/>
    <ellipse cx="98" cy="372" rx="26" ry="76" fill="url(#${k}dark)" opacity=".7"/><ellipse cx="382" cy="372" rx="26" ry="76" fill="url(#${k}dark)" opacity=".7"/><ellipse cx="240" cy="322" rx="62" ry="80" fill="url(#${k}bpuff)" opacity=".7"/></g>
    <g class="chest"></g>${leg}${mir(leg)}`)}<div class="ly wearB"></div></div>
  <div class="ly c-pose"><div class="ly c-head">
    <div class="ly c-earL">${svg(ear(k + 'l') + earIn(k + 'l'))}</div><div class="ly c-earR">${svg(ear(k + 'r') + mir(earIn(k + 'r')))}</div>
    <div class="ly">${svg(`<defs>${G.head(k)}</defs><path class="furH" d="${HEAD}" fill="url(#${k}head)"/>`)}</div>
    <div class="ly">${svg(`<defs>${G.iris(k)}${G.puff(k)}</defs><ellipse cx="240" cy="136" rx="17" ry="42" fill="url(#${k}puff)" opacity=".5"/>
      <path d="M224 84C226 94 227 102 226 112M240 80V108M256 84C254 94 253 102 254 112" stroke="#566070" stroke-width="5" fill="none" stroke-linecap="round" opacity=".3"/>${faces}
      <ellipse cx="240" cy="224" rx="28" ry="15" fill="url(#${k}puff)" opacity=".8"/><ellipse cx="216" cy="200" rx="36" ry="26" fill="url(#${k}puff)"/><ellipse cx="264" cy="200" rx="36" ry="26" fill="url(#${k}puff)"/>${mouths}
      <path d="M227 173C232 169 248 169 253 173C254 181 246 186 240 188C234 186 226 181 227 173Z" fill="#3b404c"/><path d="M232 173.5Q240 171 248 173.5" stroke="#828a99" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M232 180q3-2 4 1M248 180q-3-2-4 1" stroke="#171a21" stroke-width="2" fill="none" stroke-linecap="round"/>${wh}${mir(wh)}`)}</div><div class="ly wearH"></div>
  </div></div><div class="zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></div>`;
}

/* Bunda: rövid szőrszálak a felületen és a körvonalon. Rögzített véletlen, mindig ugyanaz. */
function fur(root) {
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const NS = 'http://www.w3.org/2000/svg';
  const add = (after, d, c, w, o) => { const p = document.createElementNS(NS, 'path'); for (const [a, b] of [['d', d], ['stroke', c], ['stroke-width', w], ['opacity', o], ['fill', 'none'], ['stroke-linecap', 'round']]) p.setAttribute(a, b); after.after(p); };
  const hair = (x, y, a, l) => { const b = a + (R() - .5) * .5; return `M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a) * l * .5).toFixed(1)} ${(Math.sin(a) * l * .5).toFixed(1)} ${(Math.cos(b) * l).toFixed(1)} ${(Math.sin(b) * l).toFixed(1)}`; };
  const flow = { B: (x, y) => Math.atan2(1.1, (x - 240) / 170), H: (x, y) => Math.atan2(y - 172, (x - 240) * 1.15), L: () => Math.PI / 2, E: () => -2.5, T: () => 0, P: () => Math.PI / 2 };
  const cfg = { B: [1100, 11, 7], H: [800, 7.5, 5.5], L: [170, 8, 4.5], E: [60, 6, 4.5], T: [90, 9, 4.5], P: [70, 5, 4.5] };
  for (const t in cfg) root.querySelectorAll('.fur' + t).forEach(p => {
    const [num, len, edge] = cfg[t], b = p.getBBox(), pt = p.ownerSVGElement.createSVGPoint(), tones = ['', '', ''];
    for (let made = 0, guard = 0; made < num && guard < num * 4; guard++) {
      const x = pt.x = b.x + R() * b.width, y = pt.y = b.y + R() * b.height;
      if (p.isPointInFill(pt)) tones[made++ % 3] += hair(x, y, flow[t](x, y) + (R() - .5) * .5, len * (.7 + R() * .6));
    }
    ['#4c5462', '#aeb6c3', '#666f7e'].forEach((c, i) => add(p, tones[i], c, 1.3, [.34, .42, .4][i]));
    const L = p.getTotalLength(), e = ['', ''];
    for (let q = 0, i = 0; q < L; q += 2.1, i++) {
      const a = p.getPointAtLength(q), c = p.getPointAtLength((q + 1) % L);
      if (a.y > 424) continue;
      const n = Math.atan2(c.y - a.y, c.x - a.x) - Math.PI / 2, f = flow[t](a.x, a.y);
      const dir = Math.atan2(Math.sin(n) + Math.sin(f) * .9, Math.cos(n) + Math.cos(f) * .9);
      e[i % 2] += hair(a.x - Math.cos(n) * 3, a.y - Math.sin(n) * 3, t === 'E' || t === 'T' ? n + .5 : dir, edge * (.7 + R() * .6));
    }
    add(p, e[0], '#636c7b', 1.9, .95); add(p, e[1], '#7b8493', 1.7, .95);
  });
  const g = root.querySelector('.chest'), m = document.createElementNS(NS, 'path'); g.append(m); let l = '', d = '';
  for (let i = 0; i < 260; i++) { const u = R() * 2 - 1, y = 246 + R() * 118, w = 78 * (1 - (y - 246) / 210), h = hair(240 + u * w, y, Math.PI / 2 - u * .35, 15 + R() * 13); if (i % 5 < 3) l += h; else d += h; }
  add(m, l, '#bcc3ce', 1.6, .55); add(m, d, '#59616f', 1.5, .4); m.remove();
}

let tpl = null, n = 0, worn = 0;
const dress = (el, m) => { for (const L of 'BH') el.querySelector('.wear' + L).innerHTML = ITEMS[m] && ITEMS[m][1] === L ? svg(ITEMS[m][2]) : ''; };
const LABEL = { idle: 'A cica figyel', happy: 'A cica örül', offended: 'A cica sértődötten néz', wise: 'A cica segít', sleep: 'A cica alszik' };
window.Cat = {
  mount(el, mood = 'idle') {
    if (!tpl) {
      const t = document.createElement('div'); t.className = 'cat'; t.style.cssText = 'position:absolute;visibility:hidden;width:300px;left:-999px;top:0';
      t.innerHTML = markup('KATT'); document.body.append(t); fur(t); tpl = t.innerHTML; t.remove();
    }
    el.classList.add('cat'); el.setAttribute('role', 'img');
    el.innerHTML = tpl.replaceAll('KATT', 'k' + (++n)); this.mood(el, mood); dress(el, worn);
  },
  gift: m => ITEMS[m][0],
  wear(m) { worn = m; document.querySelectorAll('.cat').forEach(el => dress(el, m)); },
  dress,
  mood(el, mood) { el.dataset.mood = mood; el.setAttribute('aria-label', LABEL[mood]); }
};
})();
