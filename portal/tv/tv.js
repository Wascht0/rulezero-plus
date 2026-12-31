// Fernseher am Spieltisch: koppeln per QR-Code, danach nur lesen. Eigene, einfache Datei, denn Fernseher haben oft alte Browser:
// kein ?. und ??, keine neuen Funktionen ohne Ersatz. Alles vom Server kommt als Text hinein.
import { CONFIG } from '../config.js';
import { qrModules } from '../qr.js';
import { gameBoard } from './board.js';

const DE = {
  title: 'Auf den Fernseher', lead: 'Das laufende Spiel groß für alle im Raum.', s1: 'App am Tisch öffnen', s2: '„Auf den Fernseher“ wählen', s3: 'Diesen Code scannen', valid: 'Neuer Code in', wait: 'Einen Moment', number: 'Steht am Handy dieselbe Zahl?', numberHint: 'Dann dort bestätigen.',
  denied: 'Am Handy abgelehnt', ended: 'Das Spiel ist vorbei', endedHint: 'Für das nächste Spiel neu scannen.', again: 'Neuen Code zeigen', offline: 'Keine Verbindung. Wir versuchen es weiter.', busy: 'Zu viele Versuche. Wir warten kurz.', paused: 'Pause', quiet: 'Der Tisch meldet sich gerade nicht', soon: 'Gleich geht es los', round: 'Runde', out: 'Ausgeschieden', dead_life: '0 Leben', dead_poison: '{n} Gift', dead_commander: '{n} Commander-Schaden von {by}', wins: '{name} gewinnt', over: 'Das Spiel ist vorbei',
  full: 'Vollbild', asTable: 'Wie am Tisch gedreht', upright: 'Alles aufrecht', left: 'noch {name}', mud: 'Schmutzfink', phoneTitle: 'Diesen Code scannst du in der App', phoneText: 'Öffne die App am Tisch, wähle „Auf den Fernseher“ und scanne den Code dort noch einmal.', preview: 'Vorschau mit Beispieldaten', other: 'English',
};
const EN = {
  title: 'On the TV', lead: 'The running game, big for everyone in the room.', s1: 'Open the app at the table', s2: 'Choose “On the TV”', s3: 'Scan this code', valid: 'New code in', wait: 'One moment', number: 'Does your phone show the same number?', numberHint: 'Then confirm there.',
  denied: 'Declined on the phone', ended: 'The game is over', endedHint: 'Scan again for the next game.', again: 'Show a new code', offline: 'No connection. We keep trying.', busy: 'Too many attempts. Waiting a moment.', paused: 'Paused', quiet: 'The table is not responding right now', soon: 'Starting soon', round: 'Round', out: 'Eliminated', dead_life: '0 life', dead_poison: '{n} poison', dead_commander: '{n} commander damage from {by}', wins: '{name} wins', over: 'The game is over',
  full: 'Full screen', asTable: 'Turned like the table', upright: 'Everything upright', left: '{name} left', mud: 'Filthy Animal', phoneTitle: 'Scan this code in the app', phoneText: 'Open the app at the table, choose “On the TV” and scan the code there again.', preview: 'Preview with sample data', other: 'Deutsch',
};
const store = (where, key, value) => { try { if (value === undefined) return window[where].getItem(key); if (value === null) window[where].removeItem(key); else window[where].setItem(key, value); } catch (e) { /* gesperrt: dann ohne */ } return null; };
let lang = store('localStorage', 'portal.lang') || ((navigator.language || 'de').indexOf('de') === 0 ? 'de' : 'en');
const t = (key, name) => (lang === 'en' ? EN : DE)[key].replace('{name}', () => name);
const guest = name => lang === 'en' ? String(name).replace(/^Mitspieler(?= [1-4]$|$)/, 'Player') : String(name);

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
const brand = () => h('div', { class: 'brand' }, h('img', { src: '../logo.png', alt: '' }), h('img', { class: 'word', src: '../schriftzug.png', alt: CONFIG.name }));
let redraw = () => {}, clock = null;

function pairView(code, until, note) {
  closeBoard(); redraw = () => pairView(code, until, note);
  const left = h('b'), tick = () => { const n = Math.max(0, Math.ceil((until - performance.now()) / 1000)); left.textContent = Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); };
  clearInterval(clock); clock = setInterval(tick, 500); tick();
  show(h('div', { class: 'pair' }, h('div', { class: 'top' }, brand(), h('div', null, fullButton(), languageButton())), h('div', { class: 'how' }, h('h1', null, t('title')), h('p', { class: 'lead' }, t('lead')), h('ol', null, [t('s1'), t('s2'), t('s3')].map((x, i) => h('li', null, h('span', null, i + 1), x)))),
    h('div', { class: 'code' }, qr(code), h('p', null, t('valid') + ' ', left), h('p', { class: 'note' }, note || ''))));
}
const message = (title, text, button) => { closeBoard(); clearInterval(clock); redraw = () => message(title, text, button); show(h('div', { class: 'message' }, brand(), h('h1', null, t(title)), text && h('p', { class: 'lead' }, t(text)), button && h('button', { class: 'gold', onclick: () => begin() }, t(button)))); const b = root.querySelector('button'); if (b) b.focus(); };
const numberView = number => { closeBoard(); clearInterval(clock); redraw = () => numberView(number); show(h('div', { class: 'message' }, brand(), h('h1', null, t('number')), h('b', { class: 'number' }, number), h('p', { class: 'lead' }, t('numberHint')))); };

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
const TURNED = 'portal.tv.turned';
let last = null, board = null, turned = store('sessionStorage', TURNED) === '1';

function table(data) {
  last = data; redraw = () => { closeBoard(); table(last); };
  if (!data || !data.seats || !data.seats.length) { closeBoard(); show(h('div', { class: 'message' }, brand(), h('h1', null, t('soon'))), h('p', { class: 'tv-quiet', hidden: '' }, t('quiet'))); return; }
  if (!board) {
    board = gameBoard(t, guest);
    const turn = h('button', { class: 'quiet', onclick: () => { turned = !turned; store('sessionStorage', TURNED, turned ? '1' : null); turn.textContent = t(turned ? 'upright' : 'asTable'); board.show(numbered(last), turned); } }, t(turned ? 'upright' : 'asTable'));
    show(board.root, CONFIG.api ? null : h('p', { class: 'sample' }, t('preview')), h('p', { class: 'tv-quiet', hidden: '' }, t('quiet')), h('div', { class: 'tools' }, turn, fullButton(), languageButton()));
  }
  board.show(numbered(data), turned);
}
/** Zwei oder mehr ohne Konto heißen wie im übrigen Portal „Mitspieler 1“, „Mitspieler 2“ … nach Platz. */
function numbered(data) {
  const guests = data.seats.filter(s => /^Mitspieler( \d+)?$/.test(s.name)).sort((a, b) => a.slot - b.slot);
  return guests.length < 2 ? data : Object.assign({}, data, { seats: data.seats.map(s => { const n = guests.indexOf(s); return n < 0 ? s : Object.assign({}, s, { name: 'Mitspieler ' + (n + 1) }); }) });
}
/** Alles, was nicht das Brett ist, ersetzt den Bildschirm. */
function closeBoard() { if (board) { board.stop(); board = null; } }

// Knöpfe nur, solange sich die Maus bewegt
let hide = 0; ['mousemove', 'touchstart', 'keydown'].forEach(e => document.addEventListener(e, () => { document.body.className = 'moving'; clearTimeout(hide); hide = setTimeout(() => { document.body.className = ''; }, 3500); }));

// ── Vorschau und Beginn ─────────────────────────────────────────────────
async function sample() {
  const seat = (slot, name, life, commander, mana, counters, points) => { const damage = {}; [1, 2, 3, 4].forEach(x => { if (x !== slot) damage[x] = [0]; }); return { slot, name, life, commander, mana, counters, points, damage, color: null, out: false, image: null, mud: 0 }; };
  const now = { phase: 'playing', round: 7, turn: 1, crown: 2, crowns: true, winner: 0, storm: 0, day: true, clock: { seconds: 2843, running: true }, board: { players: 4, tablet: true, wide: true }, log: [],
    seats: [seat(1, 'Lena', 27, 'Ylva, Sturm der Klippen', '{2}{W}{U}', { Treasure: 3 }, 11), seat(2, 'Max', 34, 'Borin Eisenhand', '{1}{R}{R}', { Tax: 1 }, 18), seat(3, 'Sophie', 18, 'Mirelle, Hüterin des Hains', '{G}{G}{W}', {}, 8), seat(4, 'Jonas', 31, 'Kasimir der Stille', '{2}{B}{B}', { Poison: 2, Experience: 4 }, -10)] };
  now.seats[2].damage[1] = [9]; now.seats[0].damage[4] = [5];
  const steps = [[1, 4, 7], [2, 3, 6], [4, 1, 8], [3, 2, 5], [1, 3, 12], [2, 4, 9], [4, 2, 11], [1, 4, 15], [1, 2, 18]];
  table(now);
  for (let i = 0; i < steps.length; i++) {
    await wait(4000); const s = steps[i], hit = now.seats[s[1] - 1], amount = Math.min(hit.life, s[2]);
    hit.life -= amount; hit.damage[s[0]][0] += amount; now.seats[s[0] - 1].points += 3; hit.out = hit.life <= 0; if (i % 3 === 2) now.round++; if (i === 4) { now.crown = 1; now.day = false; } table(now);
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
