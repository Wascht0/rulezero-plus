// Fernseher am Spieltisch: koppeln per QR-Code, danach nur lesen. Eigene, einfache Datei, denn Fernseher haben oft alte Browser:
// kein ?. und ??, keine neuen Funktionen ohne Ersatz. Alles vom Server kommt als Text hinein.
import { CONFIG } from '../config.js';
import { qrModules } from '../qr.js';

const DE = {
  title: 'Auf den Fernseher', lead: 'Das laufende Spiel groß für alle im Raum.', s1: 'App am Tisch öffnen', s2: '„Auf den Fernseher“ wählen', s3: 'Diesen Code scannen', valid: 'Neuer Code in', wait: 'Einen Moment', number: 'Steht am Handy dieselbe Zahl?', numberHint: 'Dann dort bestätigen.',
  denied: 'Am Handy abgelehnt', ended: 'Das Spiel ist vorbei', endedHint: 'Für das nächste Spiel neu scannen.', again: 'Neuen Code zeigen', offline: 'Keine Verbindung. Wir versuchen es weiter.', busy: 'Zu viele Versuche. Wir warten kurz.', paused: 'Pause', quiet: 'Der Tisch meldet sich gerade nicht', soon: 'Gleich geht es los', turn: '{name} ist dran', round: 'Runde', latest: 'Zuletzt', hits: 'trifft', out: 'raus', wins: '{name} gewinnt', over: 'Das Spiel ist vorbei',
  full: 'Vollbild', art: 'Bilder', phoneTitle: 'Diesen Code scannst du in der App', phoneText: 'Öffne die App am Tisch, wähle „Auf den Fernseher“ und scanne den Code dort noch einmal.', preview: 'Vorschau mit Beispieldaten', other: 'English',
};
const EN = {
  title: 'On the TV', lead: 'The running game, big for everyone in the room.', s1: 'Open the app at the table', s2: 'Choose “On the TV”', s3: 'Scan this code', valid: 'New code in', wait: 'One moment', number: 'Does your phone show the same number?', numberHint: 'Then confirm there.',
  denied: 'Declined on the phone', ended: 'The game is over', endedHint: 'Scan again for the next game.', again: 'Show a new code', offline: 'No connection. We keep trying.', busy: 'Too many attempts. Waiting a moment.', paused: 'Paused', quiet: 'The table is not responding right now', soon: 'Starting soon', turn: '{name}’s turn', round: 'Round', latest: 'Latest', hits: 'hits', out: 'out', wins: '{name} wins', over: 'The game is over',
  full: 'Full screen', art: 'Art', phoneTitle: 'Scan this code in the app', phoneText: 'Open the app at the table, choose “On the TV” and scan the code there again.', preview: 'Preview with sample data', other: 'Deutsch',
};
const store = (where, key, value) => { try { if (value === undefined) return window[where].getItem(key); if (value === null) window[where].removeItem(key); else window[where].setItem(key, value); } catch (e) { /* gesperrt: dann ohne */ } return null; };
let lang = store('localStorage', 'portal.lang') || ((navigator.language || 'de').indexOf('de') === 0 ? 'de' : 'en');
const t = (key, name) => (lang === 'en' ? EN : DE)[key].replace('{name}', name);
const guest = name => lang === 'en' ? String(name).replace(/^Mitspieler(?= [2-4]$|$)/, 'Player') : String(name);

function h(tag, props, ...children) {
  const el = document.createElement(tag);
  Object.keys(props || {}).forEach(k => { const v = props[k]; if (v === null || v === undefined || v === false) return; if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else if (k === 'vars') Object.keys(v).forEach(n => el.style.setProperty(n, v[n])); else el.setAttribute(k, v); });
  const add = c => { if (Array.isArray(c)) c.forEach(add); else if (c !== null && c !== undefined && c !== false) el.appendChild(c instanceof Node ? c : document.createTextNode(String(c))); };
  children.forEach(add);
  return el;
}
const root = document.getElementById('tv');
const show = (...content) => { root.textContent = ''; content.forEach(c => { if (c) root.appendChild(c); }); };
const wait = ms => new Promise(done => setTimeout(done, ms));

// ── Server ──────────────────────────────────────────────────────────────
function post(data, limit) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), limit || 25000);   // der Server hält bis zu 10 Sekunden offen
  return fetch(CONFIG.api, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: stop.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
    .then(r => r.json().then(body => { clearTimeout(timer); if (!r.ok || body.error) throw new Error(body.error || 'server_error'); return body; })).catch(e => { clearTimeout(timer); throw e; });
}
const base64url = bytes => btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
async function secretPair() {
  const secret = base64url(crypto.getRandomValues(new Uint8Array(32))), sum = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)));
  return { secret, hash: Array.from(sum).map(b => ('0' + b.toString(16)).slice(-2)).join('') };
}
function device() {
  const ua = navigator.userAgent, has = x => ua.indexOf(x) >= 0;
  return { device: has('Tizen') || has('SMART-TV') || has('Web0S') || has('SmartTV') || has('AFT') || has('BRAVIA') ? 'Fernseher' : has('iPad') || has('Macintosh') && navigator.maxTouchPoints > 1 ? 'iPad' : has('Android') ? 'Android' : has('Windows') ? 'Windows' : has('Macintosh') ? 'Mac' : 'Computer',
    browser: has('Edg') ? 'Edge' : has('Firefox/') ? 'Firefox' : has('SamsungBrowser') ? 'Samsung Internet' : has('Chrome/') ? 'Chrome' : has('Safari/') ? 'Safari' : 'Browser' };
}

// ── Koppeln ─────────────────────────────────────────────────────────────
function qr(code) {
  const NS = 'http://www.w3.org/2000/svg', rows = qrModules(CONFIG.address + 'tv/#t=' + code), n = rows.length + 8, svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', '0 0 ' + n + ' ' + n); svg.setAttribute('class', 'qr'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR'); svg.setAttribute('shape-rendering', 'crispEdges');
  path.setAttribute('d', rows.map((row, y) => row.map((dark, x) => dark ? 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z' : '').join('')).join(''));
  svg.appendChild(path);
  return svg;
}
const languageButton = () => h('button', { class: 'quiet', onclick: () => { lang = lang === 'en' ? 'de' : 'en'; store('localStorage', 'portal.lang', lang); redraw(); } }, t('other'));
const fullButton = () => document.documentElement.requestFullscreen && !document.fullscreenElement ? h('button', { class: 'quiet', onclick: () => document.documentElement.requestFullscreen().catch(() => {}) }, t('full')) : null;
const brand = () => h('div', { class: 'brand' }, h('img', { src: '../logo.png', alt: '' }), CONFIG.name);
let redraw = () => {}, clock = null;

function pairView(code, until, note) {
  redraw = () => pairView(code, until, note);
  const left = h('b'), tick = () => { const n = Math.max(0, Math.ceil((until - performance.now()) / 1000)); left.textContent = Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); };
  clearInterval(clock); clock = setInterval(tick, 500); tick();
  show(h('div', { class: 'pair' }, h('div', { class: 'top' }, brand(), h('div', null, fullButton(), languageButton())), h('div', { class: 'how' }, h('h1', null, t('title')), h('p', { class: 'lead' }, t('lead')), h('ol', null, [t('s1'), t('s2'), t('s3')].map((x, i) => h('li', null, h('span', null, i + 1), x)))),
    h('div', { class: 'code' }, qr(code), h('p', null, t('valid') + ' ', left), h('p', { class: 'note' }, note || ''))));
}
const message = (title, text, button) => { clearInterval(clock); redraw = () => message(title, text, button); show(h('div', { class: 'message' }, brand(), h('h1', null, t(title)), text && h('p', { class: 'lead' }, t(text)), button && h('button', { class: 'gold', onclick: () => begin() }, t(button)))); const b = root.querySelector('button'); if (b) b.focus(); };
const numberView = number => { clearInterval(clock); redraw = () => numberView(number); show(h('div', { class: 'message' }, brand(), h('h1', null, t('number')), h('b', { class: 'number' }, number), h('p', { class: 'lead' }, t('numberHint')))); };

const KEY = 'portal.tv', ROUNDS = 40;   // eine Stunde lang neue Codes, ein Fernseher hat oft keine Maus
let run = 0, awake = null;
const visible = () => document.hidden ? new Promise(done => document.addEventListener('visibilitychange', function back() { if (!document.hidden) { document.removeEventListener('visibilitychange', back); done(true); } })) : Promise.resolve(false);

async function begin(saved) {
  const mine = ++run, alive = () => mine === run;
  let fails = 0;
  for (let round = 0; round < ROUNDS; round++) {
    let pair = saved; saved = null;
    if (!pair) {
      if (!round) message('wait');
      try { const own = await secretPair(), from = device(), started = await post({ action: 'tvStart', secretHash: own.hash, device: from.device, browser: from.browser }); pair = { code: started.code, secret: own.secret }; fails = 0; }
      catch (e) { if (!alive()) return; message(e.message === 'rate_limited' ? 'busy' : 'offline'); await wait(fails++ ? 15000 : 5000); if (!alive()) return; round--; continue; }
      if (!alive()) return;
      store('sessionStorage', KEY, JSON.stringify(pair));
      pairView(pair.code, performance.now() + 90000);
    }
    const end = await follow(pair, alive);
    if (!alive()) return;
    store('sessionStorage', KEY, null);
    if (end === 'denied') return message('denied', null, 'again');
    if (end === 'ended') return message('ended', 'endedHint', 'again');
  }
  message('title', 'lead', 'again');
}

/** Fragt den Stand ab, bis die Kopplung endet. Nie zwei Anfragen zugleich, verborgen gar keine. */
async function follow(pair, alive) {
  let seen = null, since = null, fails = 0;
  for (;;) {
    if (await visible()) since = null;
    if (!alive()) return null;
    let now;
    try { const ask = { action: 'tvState', code: pair.code, secret: pair.secret }; if (seen) ask.seen = seen; if (since !== null) ask.since = since; now = await post(ask); fails = 0; trouble(null); }
    catch (e) { if (!alive()) return null; trouble(e.message === 'rate_limited' ? 'busy' : 'offline'); await wait(fails++ ? 15000 : 5000); since = null; continue; }
    if (!alive()) return null;
    if (now.state === 'denied' || now.state === 'ended' || now.state === 'expired') return now.state;
    if (now.state === 'scanned' && seen !== 'scanned') numberView(now.number || '');
    if (now.state === 'on') { if (seen !== 'on') { clearInterval(clock); keepAwake(); } if (now.table !== undefined) table(now.table); quiet(now.quiet === true); since = now.n; }
    seen = now.state;
    await wait(1000);
  }
}
function trouble(key) { let bar = document.getElementById('trouble'); if (!key) { if (bar) bar.remove(); return; } if (!bar) { bar = h('p', { id: 'trouble', role: 'status' }); document.body.appendChild(bar); } bar.textContent = t(key); }
function quiet(on) { const el = root.querySelector('.tv-quiet'); if (el) el.hidden = !on; }
function keepAwake() { if (!navigator.wakeLock || document.hidden) return; navigator.wakeLock.request('screen').then(lock => { awake = lock; }).catch(() => {}); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && awake) keepAwake(); });

// ── Tisch ───────────────────────────────────────────────────────────────
const SEATS = ['#5E1A2B', '#173C70', '#14503A', '#432A73'], BRIGHT = ['#F0607A', '#5C9DF5', '#45C78B', '#AE84F2'], FACES = [[.487, .165], [.508, .135], [.505, .235], [.5, .135]];
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || ''), light = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
let last = null, cells = {};

/** Das Gesicht bleibt auch in schmalen Feldern im Bild; Kartenbilder werden nur beschnitten und schwarz abgedunkelt. */
function artwork(seat, i) {
  const img = h('img', { alt: '' }), own = () => { img.src = '../art/' + (i % 4 + 1) + '.jpg'; img.style.objectPosition = FACES[i % 4][0] * 100 + '% 4%'; box.classList.remove('card'); credit.textContent = ''; }, credit = h('small'), box = h('div', { class: 'pic' }, img, h('i'), credit);
  const picture = seat.image;
  if (picture && /^https:\/\/cards\.scryfall\.io\/art_crop\//.test(picture.url || '') && picture.artist) { img.referrerPolicy = 'no-referrer'; img.onerror = () => { img.onerror = null; own(); }; img.src = picture.url; img.style.objectPosition = '50% 25%'; box.classList.add('card'); credit.textContent = picture.artist + ' · ™ & © Wizards of the Coast'; box.style.setProperty('--dim', String(Math.min(.6, Math.max(0, seat.dim || 0) * .6))); }
  else own();
  return box;
}

function table(data) {
  last = data; redraw = () => { cells = {}; table(last); };
  if (!data || !data.seats || !data.seats.length) { cells = {}; root.textContent = ''; const quietNote = h('p', { class: 'tv-quiet', hidden: '' }, t('quiet')); show(h('div', { class: 'message' }, brand(), h('h1', null, t('soon'))), quietNote); return; }
  const seats = data.seats.slice(0, 4), key = JSON.stringify([lang, seats.map(s => [s.slot, s.name, s.color, s.commander, s.image && s.image.url])]);
  if (cells.key !== key) build(seats, key);
  const by = slot => seats.filter(s => s.slot === slot)[0], turn = data.phase === 'won' ? null : by(data.turn), winner = data.phase === 'won' ? by(data.winner) : null, lead = winner || turn;
  cells.board.className = 'board n' + seats.length + (winner ? ' won' : '') + (data.phase === 'paused' ? ' paused' : '');
  cells.board.style.gridTemplateColumns = seats.map(s => lead && s.slot === lead.slot ? (winner ? '2.2fr' : '1.6fr') : '1fr').join(' ');
  seats.forEach(s => {
    const c = cells[s.slot], life = String(Math.max(-99, Math.min(9999, Math.round(Number(s.life) || 0))));
    c.box.className = 'seat' + (lead && s.slot === lead.slot ? ' lead' : '') + (s.out ? ' gone' : '') + ' d' + life.length;
    if (c.life.textContent !== life) { const before = c.life.textContent; c.life.textContent = life; if (before) { c.life.className = Number(life) < Number(before) ? 'life down' : 'life up'; clearTimeout(c.timer); c.timer = setTimeout(() => { c.life.className = 'life'; }, 900); } }
    c.crown.style.visibility = data.crown === s.slot && !s.out ? 'visible' : 'hidden';
    c.out.hidden = !s.out;
  });
  cells.head.textContent = winner ? t('wins', guest(winner.name)) : data.phase === 'won' ? t('over') : data.phase === 'paused' ? t('paused') : data.phase === 'waiting' ? t('soon') : turn ? t('turn', guest(turn.name)) : '';
  cells.head.style.visibility = cells.head.textContent ? 'visible' : 'hidden';
  cells.round.hidden = !(data.round > 0); cells.roundNumber.textContent = data.round || '';
  const hits = (data.log || []).filter(x => by(x.from) && by(x.to) && x.amount > 0).slice(0, 3), text = JSON.stringify(hits);
  if (cells.log.getAttribute('data-now') !== text) {
    cells.log.setAttribute('data-now', text); cells.log.textContent = '';
    const name = slot => h('b', { vars: { '--c': cells[slot].bright } }, guest(by(slot).name));
    if (hits.length) cells.log.appendChild(h('strong', null, t('latest')));
    hits.forEach(x => cells.log.appendChild(h('span', null, name(x.from), ' ' + t('hits') + ' ', name(x.to), ' ', h('em', null, x.amount))));
  }
}

function build(seats, key) {
  cells = { key };
  const boxes = seats.map((s, i) => {
    const color = isHex(s.color) ? s.color : SEATS[i % 4], ink = light(color) > .3 ? '#1A1405' : '#F8F1DF', c = { life: h('b', { class: 'life' }), crown: crownIcon(), out: h('span', { class: 'out-word', hidden: '' }, t('out')), bright: BRIGHT[i % 4], timer: 0 };
    c.box = h('section', { class: 'seat', vars: { '--field': color, '--ink': ink, '--bright': BRIGHT[i % 4] } }, artwork(s, i), h('div', { class: 'plate' }, c.crown, h('h2', null, guest(s.name)), c.life, c.out));
    cells[s.slot] = c;
    return c.box;
  });
  cells.head = h('h1', { class: 'whose' }); cells.roundNumber = h('b'); cells.round = h('p', { class: 'round' }, t('round') + ' ', cells.roundNumber); cells.log = h('div', { class: 'log' }); cells.board = h('div', { class: 'board' }, boxes);
  show(h('header', null, cells.head, CONFIG.api ? null : h('p', { class: 'sample' }, t('preview')), cells.round), cells.board, cells.log, h('p', { class: 'tv-quiet', hidden: '' }, t('quiet')), h('div', { class: 'tools' }, fullButton(), languageButton()));
}
function crownIcon() { const box = h('img', { class: 'crown', src: '../icons/table_crown_gold.svg', alt: '' }); box.style.visibility = 'hidden'; return box; }
// Knöpfe nur, solange sich die Maus bewegt
let hide = 0; ['mousemove', 'touchstart', 'keydown'].forEach(e => document.addEventListener(e, () => { document.body.className = 'moving'; clearTimeout(hide); hide = setTimeout(() => { document.body.className = ''; }, 3500); }));

// ── Vorschau und Beginn ─────────────────────────────────────────────────
async function sample() {
  const seat = (slot, name, life) => ({ slot, name, life, color: null, out: false, image: null }), now = { phase: 'playing', round: 7, turn: 1, crown: 2, winner: 0, seats: [seat(1, 'Lena', 27), seat(2, 'Max', 34), seat(3, 'Sophie', 18), seat(4, 'Jonas', 31)], log: [{ from: 4, to: 1, amount: 5 }, { from: 1, to: 3, amount: 9 }, { from: 2, to: 4, amount: 4 }] };
  const steps = [[1, 4, 7], [2, 3, 6], [4, 1, 8], [3, 2, 5], [1, 3, 12], [2, 4, 9], [4, 2, 11], [1, 4, 15], [1, 2, 18]];
  table(now);
  for (let i = 0; i < steps.length; i++) {
    await wait(4000); const s = steps[i], hit = now.seats[s[1] - 1], amount = Math.min(hit.life, s[2]);
    hit.life -= amount; hit.out = hit.life <= 0; now.log = [{ from: s[0], to: s[1], amount }].concat(now.log).slice(0, 6); if (i % 3 === 2) now.round++; if (i === 4) now.crown = 1; table(now);
    await wait(1800); const alive = now.seats.filter(x => !x.out); if (alive.length === 1) { now.phase = 'won'; now.winner = alive[0].slot; table(now); return; } do now.turn = now.turn % 4 + 1; while (now.seats[now.turn - 1].out); table(now);
  }
}

document.title = 'TV – ' + CONFIG.name;
document.documentElement.lang = lang;
if (self !== top) document.body.textContent = '';
else if (/^#t=/.test(location.hash)) {   // mit der normalen Kamera gescannt: Der Code gehört in die App, hier nie benutzen
  history.replaceState(null, '', location.pathname);
  message('phoneTitle', 'phoneText');
} else if (!CONFIG.api) sample();
else { let saved = null; try { saved = JSON.parse(store('sessionStorage', KEY)); } catch (e) { /* dann neu */ } begin(saved && saved.code && saved.secret ? saved : null); }
