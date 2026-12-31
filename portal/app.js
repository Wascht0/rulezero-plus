import { CONFIG } from './config.js';
import { call, dropSession, hasSession, keepSession, PREVIEW, setStays, stays, thisBrowser, thisHandheld } from './api.js';
import { damageLines, legend, monthBars, ring } from './charts.js';
import { isColor, shown, STANDARD } from './colors.js';
import { h, icon } from './dom.js';
import { hereView, loginView, stopLogin } from './login.js';
import { face } from './art.js';
import { cardsPage, colorsDirty, colorsPage, dropColors, lookPage, overview } from './profile.js';
import { gamePage } from './game.js';
import { nightPage, nightsPage } from './night.js';
import { homePage, labPage, rivalsPage, startCredits, yearPage } from './stage.js';
import { clock, day, errorText, language, lasting, number, people, percent, person, setLanguage, t } from './text.js';

// Seite → was der Server dafür können muss, ihr Punkt im Menü, volle Breite
const PAGES = {
  start: {}, games: {}, game: { needs: 'game', under: 'games', wide: true }, stats: { under: 'games' }, rivals: { needs: 'rivals', wide: true }, commanders: { needs: 'commanders', wide: true }, year: { needs: 'year', wide: true },
  rulesets: { needs: 'rulesets', wide: true }, ruleset: { needs: 'rulesets', under: 'rulesets', wide: true }, nights: { needs: 'nights', wide: true }, night: { needs: 'nights', under: 'nights', wide: true }, more: {},
  profile: {}, look: { needs: 'profile', under: 'profile' }, colors: { needs: 'profile', under: 'profile' }, cards: { needs: 'profile', under: 'profile' },
};
const MENU = [['start', 'start'], ['games', 'gamesNav'], ['rivals', 'rivals'], ['commanders', 'commandersNav'], ['year', 'yearNav'], ['rulesets', 'rulesetsNav'], ['nights', 'nightsNav']], LATE = ['rivals', 'commanders', 'year'], RETURN = ['start', 'games', 'rulesets', 'ruleset', 'nights', 'night', 'profile', 'look'], PARTS = ['field', 'text', 'chip', 'chipText'], MAX_NAME = 40;
const app = document.getElementById('app'), toastBox = document.getElementById('toast');
const cache = new Map();                      // Aktion und Auswahl → Antwort
let signedIn = false, view = 'start', args = [], guard = null, turn = 0, main, filter = {}, draft = null, list = null, note = null, foreignCode = false, toastTimer, here = '';
let workshop = null;       // erst geladen, wenn man sie öffnet
let visit = null;          // Einmal-Link aus der App: { link, ask } bis er eingelöst oder verworfen ist
let byCode = false, fresh = false;   // am Handy doch der QR-Code; gerade per Link angemeldet

// ── Rahmen ──────────────────────────────────────────────────────────────
const brand = () => h('a', { class: 'brand', href: '#start' }, h('img', { src: 'logo.png', alt: '', width: 40, height: 40 }), h('img', { class: 'word', src: 'schriftzug.png', alt: CONFIG.name, width: 98, height: 44 }));
const languageButton = () => h('button', { class: 'plain', lang: language() === 'de' ? 'en' : 'de', onclick: () => { setLanguage(language() === 'de' ? 'en' : 'de'); toastBox.className = ''; draw(); } }, language() === 'de' ? 'English' : 'Deutsch');
const footer = () => {
  const german = language() === 'de';
  return h('footer', null, h('a', { href: german ? '../support.html' : '../support-en.html' }, t('help')), h('a', { href: german ? '../datenschutz.html' : '../privacy.html' }, t('privacy')), h('a', { href: '../impressum.html' }, t('imprint')), signedIn && languageButton());
};
const ME = 'me{}';
const can = feature => !feature || !!cache.get(ME)?.features?.includes(feature);
const nav = h('nav'), who = h('a', { class: 'me-link', href: '#profile', 'data-view': 'profile' });
/** Nur, was der Server schon kann. Das Profil steht als eigenes Gesicht daneben. */
function menu() {
  const me = cache.get(ME);
  nav.setAttribute('aria-label', t('nav'));
  nav.replaceChildren(...[...MENU.filter(([v]) => can(PAGES[v].needs)), ...(MENU.every(([v]) => !can(PAGES[v].needs) || !PAGES[v].needs) ? [['stats', 'stats']] : [])]
    .map(([v, text]) => h('a', { href: '#' + v, 'data-view': v, class: LATE.includes(v) && can('rulesets') ? 'late' : null }, icon(v), h('span', null, t(text)))), ...(can('rulesets') ? [h('a', { href: '#more', 'data-view': 'more', class: 'more-link' }, icon('more'), h('span', null, t('moreNav')))] : []));
  who.replaceChildren(...(me ? [face({ name: me.name, look: me.profile?.commander?.name ?? me.name, image: me.profile?.commander?.image }), h('span', { class: 'me-name', title: me.name }, h('span', { class: 'hidden' }, t('account') + ': '), me.name)] : []));
  const at = PAGES[view]?.under ?? view;
  for (const link of [...nav.children, who]) if (link.dataset.view === at || view === 'stats' && link.dataset.view === 'stats') link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  nav.querySelector('.more-link')?.classList.toggle('inside-more', LATE.includes(at));
}

function draw() {
  document.documentElement.lang = language();
  main = h('main', { id: 'main' });
  app.className = signedIn ? 'inside' : 'outside';
  app.replaceChildren(...[
    PREVIEW && h('p', { class: 'preview' }, t('previewBanner')),
    h('header', null, brand(), signedIn && nav, signedIn ? who : languageButton()),
    main, footer()].filter(Boolean));
  open(false);
}

function toast(text) {
  clearTimeout(toastTimer);
  toastBox.textContent = text;
  toastBox.className = 'on';
  toastTimer = setTimeout(() => { toastBox.className = ''; }, 5000);
}

const title = text => { document.title = `${text} – ${CONFIG.name}`; };
function put(...content) { main.replaceChildren(...content.flat(2).filter(Boolean)); main.classList.remove('busy'); }

// ── Wechseln und Laden ──────────────────────────────────────────────────
const stats = f => ['stats', f];
const NEEDS = {
  start: () => can('home') ? [['home', {}]] : [['me', {}], stats({}), ['pending', {}], ['games', { limit: 5 }]],
  year: ([year]) => [['year', /^2\d{3}$/.test(year ?? '') ? { year: Number(year) } : {}]],
  game: ([id]) => [['game', { id: id ?? '' }]],
  rivals: () => [['rivals', {}]],
  rulesets: () => [['rulesets', {}]], ruleset: ([id]) => /^[0-9a-f-]{36}$/i.test(id ?? '') ? [['ruleset', { id }]] : [],
  nights: () => [['groups', {}]], night: ([id]) => [['group', { id: id ?? '' }], ['groups', {}]], more: () => [],
  commanders: () => [['commanders', {}]],
  look: () => [['me', {}]], colors: () => [['me', {}]], cards: () => [['me', {}], ['cards', {}]],
  games: () => [],
  stats: () => [stats(filter)],
  profile: () => can('profile') ? [['me', {}], stats({})] : [['me', {}]],
};
const key = ([action, data]) => action + JSON.stringify(data);

/** Zeigt sofort, was schon da ist, und zeichnet nur neu, wenn sich etwas geändert hat. */
async function open(focus = true) {
  const mine = ++turn, current = () => mine === turn;
  stopLogin();
  const arrived = window.portalArrived ?? (/^#[co]=/.test(location.hash) ? location.hash : null);   // open.js oder derselbe Tab
  if (arrived) {
    delete window.portalArrived;
    history.replaceState(null, '', location.pathname);
    foreignCode = arrived.startsWith('#c=');   // fremder Code aus der Kamera: nie benutzen
    visit = !foreignCode && !PREVIEW ? { link: arrived.slice(3) } : null;
  } else if (location.hash && focus && !visit?.sent) { foreignCode = false; visit = null; }
  if (visit) return visit.ask ? askSwitch() : enterByLink();
  if (foreignCode) return scanInApp();
  if (!signedIn) return outside(focus);
  if (!cache.has(ME)) {   // zuerst: wer ist das, und was kann der Server
    const late = setTimeout(() => current() && put(h('p', { class: 'loading', role: 'status' }, t('loading'))), 250);
    try { cache.set(ME, await call('me')); } catch (e) { if (current() && !ended(e)) put(trouble(e, () => open(false))); return; } finally { clearTimeout(late); }
    if (!current()) return;
  }
  const [wanted, ...rest] = location.hash.slice(1).split('/');
  view = PAGES[wanted] && can(PAGES[wanted].needs) ? wanted : 'start';
  args = view === wanted ? rest.map(x => { try { return decodeURIComponent(x); } catch { return x; } }) : [];
  if (view !== 'start') fresh = false;
  if (guard && !guard.at(location.hash)) guard = null;
  if (view !== 'colors' && view !== 'look') dropColors();
  if (view === 'rulesets' || view === 'ruleset') {
    // Die Werkstatt kommt erst bei Bedarf; ohne Netz sagt die Seite das, statt stehen zu bleiben
    try { workshop ??= await import('./workshop.js'); } catch { if (current()) put(trouble({ code: 'offline' }, () => location.reload())); return; }
    if (!current()) return;
  }
  here = location.hash;
  title(t({ games: 'all', rulesets: 'rulesetsNav', ruleset: 'workshopWord', nights: 'nightsNav', night: 'nightsNav', more: 'moreNav', game: 'record', commanders: 'lab', year: 'yearNav', profile: 'account', look: 'Profile_LookTitle', colors: 'Profile_Colors', cards: args[0] === 'partner' ? 'Cards_PartnerTitle' : 'Cards_Title' }[view] ?? view));
  main.classList.toggle('wide', !!PAGES[view].wide || view === 'start' && can('home'));
  menu();

  let needs = NEEDS[view](args);
  if (view === 'commanders') {   // die Namen für den Vergleich stehen erst nach der Liste fest
    const all = cache.get('commanders{}');
    try { const list = (all ?? await call('commanders')).commanders; if (!current()) return; cache.set('commanders{}', { commanders: list });
      const names = args.length ? args.slice(0, 2).filter(n => list.some(c => c.name === n)) : list.slice(0, 2).map(c => c.name);
      if (!names.length && list[0]) names.push(list[0].name);
      needs = [...needs, ...names.map(name => ['commander', { name }])]; } catch (e) { if (current() && !ended(e)) put(trouble(e, () => open(false))); return; }
  }
  const have = () => needs.map(n => cache.get(key(n)));
  const paint = () => {
    const chosen = document.activeElement?.closest('.filters') && document.activeElement.getAttribute('aria-label');
    startCredits();
    put(...BUILD[view](...have()));
    if (chosen) main.querySelector(`.filters [aria-label="${CSS.escape(chosen)}"]`)?.focus({ preventScroll: true });
    if (focus) main.querySelector('h1')?.focus({ preventScroll: true }); focus = false;
  };
  if (focus) scrollTo(0, 0);
  let before = null, waiting = null;
  if (have().every(Boolean)) { paint(); before = JSON.stringify(have()); if (view === 'games') { if (!list) moreGames(); return; } }
  else waiting = setTimeout(() => { if (!current()) return; if (main.childElementCount && view === 'stats' && main.querySelector('.filters')) main.classList.add('busy'); else put(h('p', { class: 'loading', role: 'status' }, t('loading'))); }, 250);
  try {
    const fresh = await Promise.all(needs.map(([action, data]) => call(action, data)));
    if (!current()) return;
    needs.forEach((n, i) => cache.set(key(n), fresh[i]));
    if (needs.some(n => n[0] === 'me')) menu();
    if (JSON.stringify(fresh) !== before && !(view === 'profile' && before && !can('profile') && dirty()) && !document.querySelector('dialog[open]')) paint();
  } catch (e) {
    if (!current() || ended(e)) return;
    if (before && view === 'ruleset' && e.code === 'not_found' && !guard?.unsaved()) { ctx.drop('rulesets', 'ruleset'); location.hash = '#rulesets'; }   // am Handy gelöscht
    if (before) toast(errorText(e.code));
    else put(trouble(e, () => open(false)));
  } finally {
    clearTimeout(waiting);
  }
}

const trouble = (e, retry) => h('div', { class: 'card empty' }, e.code === 'offline' && icon('offline', 40), h('h1', { tabindex: -1 }, t(e.code === 'offline' ? 'offlineTitle' : 'failTitle')),
  h('p', null, e.code === 'offline' ? t('offlineText') : errorText(e.code) === t('e_other') ? t('laterText') : errorText(e.code)), h('button', { class: 'gold', onclick: retry }, t('retry')));

/** Anmeldung am Handy beendet oder abgelaufen: zurück zum Anfang, nichts bleibt stehen. */
function ended(e) {
  if (e.code !== 'session_invalid') return false;
  if (signedIn) leave(t('ended'));
  return true;
}

/** Nichts vom vorigen Konto bleibt stehen. */
function forget() { cache.clear(); dropColors(); workshop?.dropSet(); guard = null; filter = {}; draft = null; list = null; fresh = false; byCode = false; }

function leave(why) {
  dropSession();
  signedIn = false;
  forget(); note = why;
  history.replaceState(null, '', location.pathname);
  draw();
}

async function logout() {
  let reached = true;
  try { await call('logout'); } catch (e) { reached = e.code === 'session_invalid'; }
  leave(reached ? null : t('loggedOutOffline'));
  if (reached) toast(t('loggedOut'));
}

// ── Draußen ─────────────────────────────────────────────────────────────
function enter() {
  signedIn = true;
  note = null;
  history.replaceState(null, '', '#start');
  draw();
}

/** Einmal-Link aus der App einlösen. Ist hier ein anderes Konto angemeldet, sagt der Server nur beide Namen; gewechselt wird erst nach der Frage. */
async function enterByLink(change = false) {
  const mine = turn, now = visit;
  title(t('entering'));
  put(h('p', { class: 'loading', role: 'status' }, t('entering')));
  try {
    // Er gilt nur einmal: Wird die Seite währenddessen neu gezeichnet, wartet sie auf dieselbe Antwort
    const answer = await (now.sent ??= call('enter', { link: now.link, ...thisBrowser(), ...(change ? { switch: true } : {}) }));
    if (mine !== turn) return;
    now.sent = null;
    if (answer.state === 'other') { visit.ask = answer; return askSwitch(); }
    visit = null;
    if (answer.state === 'ok') { keepSession(answer.token, false); forget(); fresh = true; }
    enter();
    toast(t('enteredAs', { name: answer.name }));
  } catch (e) {
    if (mine !== turn) return;
    now.sent = null;
    if (e.code === 'offline') return put(trouble(e, () => { if (visit === now) enterByLink(change); }));
    visit = null;
    const why = errorText(e.code === 'bad_request' ? 'link_invalid' : e.code);
    if (signedIn) { open(false); toast(why); } else { note = why; open(); }
  }
}

function askSwitch() {
  const { name, current } = visit.ask;
  title(t('switchTitle'));
  put(h('div', { class: 'welcome' }, icon('profile', 64), h('h1', { tabindex: -1 }, t('switchTitle')), h('p', { class: 'lead' }, t('switchText', { name, current })),
    h('button', { class: 'gold big', onclick: () => { visit.ask = null; enterByLink(true); } }, t('switchYes', { name })), h('button', { onclick: () => { visit = null; open(); } }, t('switchNo', { name: current })), h('p', { class: 'small' }, t('switchHint'))));
  main.querySelector('h1').focus({ preventScroll: true });
}

function outside(focus) {
  if (PREVIEW) {
    title(t('previewTitle'));
    put(h('div', { class: 'welcome' }, h('img', { src: 'logo.png', alt: '', width: 160, height: 160 }), h('h1', { tabindex: -1 }, t('previewTitle')), h('p', { class: 'lead' }, t('previewLead')),
      h('button', { class: 'gold big', onclick: enter }, t('previewButton')), h('p', { class: 'small' }, t('previewNote'))));
  } else {
    const app = thisHandheld() && !byCode;
    title(t(app ? 'hereTitle' : 'loginTitle'));
    put(app ? hereView(note, () => { byCode = true; note = null; open(); }) : loginView(note, enter, () => { byCode = false; open(); }));
  }
  if (focus) main.querySelector('h1').focus({ preventScroll: true });
}

/** Wer den Code mit der Kamera des Handys statt in der App scannt, landet hier. */
function scanInApp() {
  title(t('scanTitle'));
  put(h('div', { class: 'welcome' }, icon('phone', 64), h('h1', { tabindex: -1 }, t('scanTitle')), h('p', { class: 'lead' }, t('scanText')),
    h('button', { onclick: () => { foreignCode = false; draw(); } }, t('toPage'))));
}

// ── Bausteine ───────────────────────────────────────────────────────────
const card = (heading, extra, ...content) => h('section', { class: 'card' }, h('div', { class: 'top' }, h('h2', null, heading), extra), content);
const tile = (value, label, gold) => h('div', { class: 'card tile' }, h('b', { class: gold && 'gold-text' }, value), h('span', null, label));
const rounds = n => n === 1 ? t('round1') : t('rounds', { n });
const nobody = () => h('div', { class: 'card empty' }, h('h2', null, t('noGames')), h('p', null, t('noGamesText')));

/** Nach dem Schließen des Tabs angemeldet bleiben? Aus, bis man es hier einschaltet. */
function stayRow() {
  const hint = h('p', { class: 'small' }), box = h('input', { type: 'checkbox', role: 'switch', id: 'stays', onchange: () => { setStays(box.checked); show(); } });
  const show = () => { box.checked = stays(); hint.textContent = t(box.checked ? 'stayOn' : 'stayOff'); };
  show();
  return h('div', { class: 'stay' }, box, h('div', null, h('label', { for: 'stays' }, t(thisHandheld() ? 'stayHere' : 'stay')), hint));
}

const firstUp = text => text.charAt(0).toUpperCase() + text.slice(1);
const gameRow = g => h('li', { class: can('game') && 'linked' }, h(can('game') ? 'a' : 'div', { class: 'game-row', href: can('game') && '#game/' + g.id },
  h('span', { class: g.won ? 'pill won' : g.decided === false ? 'pill unwon' : 'pill' }, t(g.won ? 'win' : g.decided === false ? 'undecided' : 'loss')),
  // Ohne Commander trägt die Runde die Zeile, sonst stünde überall „Ohne Commander“
  h('div', { class: 'grow' }, h('div', null, g.commander || (g.others.length ? firstUp(t('against', { names: people(g.others) })) : t('noCommander'))), g.commander && g.others.length > 0 && h('p', { class: 'small' }, t('against', { names: people(g.others) }))),
  h('div', { class: 'when' }, h('div', null, day(g.startedAt)), h('p', { class: 'small' }, [g.rounds > 0 && rounds(g.rounds), g.seconds > 0 && lasting(g.seconds)].filter(Boolean).join(' · ')))));
const hasGuests = games => games.some(g => g.others.some(o => o.startsWith('Mitspieler')));

function waitingRow(g) {
  const row = h('li');
  const buttons = (...all) => h('div', { class: 'pair-of' }, all);
  const send = async accept => {
    for (const b of row.querySelectorAll('button')) b.disabled = true;
    try {
      await call('answer', { gameId: g.id, accept });
      toast(t(accept ? 'accepted' : 'declined'));
    } catch (e) {
      if (ended(e)) return;
      toast(errorText(e.code));
      if (e.code !== 'not_found') { for (const b of row.querySelectorAll('button')) b.disabled = false; return; }
    }
    list = null;
    const without = p => ({ games: p.games.filter(x => x.id !== g.id) }), home = cache.get('home{}'), waiting = cache.get('pending{}');
    if (home) cache.set('home{}', { ...home, pending: without(home.pending) });
    if (waiting) cache.set('pending{}', without(waiting));
    for (const k of [...cache.keys()]) if (/^(stats|year|rivals|commander)/.test(k) && k !== key(stats({}))) cache.delete(k);
    if (view === 'start') open(false);
  };
  const ask = () => row.replaceChildren(h('div', { class: 'grow' }, t('sure')), buttons(h('button', { onclick: normal }, t('cancel')), h('button', { class: 'red', onclick: () => send(false) }, t('decline'))));
  const normal = () => row.replaceChildren(h('span', { class: 'face', 'aria-hidden': 'true' }, [...g.host][0]), h('div', { class: 'grow' }, h('div', null, `${g.host}, ${day(g.startedAt)}`), g.others.length > 0 && h('p', { class: 'small' }, t('with', { names: people(g.others) }))),
    buttons(h('button', { onclick: ask }, t('decline')), h('button', { class: 'gold', onclick: () => send(true) }, t('accept'))));
  normal();
  return row;
}

const table = (heads, rows) => h('table', null, heads && h('thead', null, h('tr', null, heads.map((x, i) => h('th', { scope: 'col' }, i ? x : h('span', { class: 'hidden' }, x))))),
  h('tbody', null, rows.map(row => h('tr', null, row.map((x, i) => i ? h('td', null, x) : h('th', { scope: 'row' }, x))))));

// ── Ansichten ───────────────────────────────────────────────────────────
/** Was die Seiten in eigenen Dateien vom Rahmen brauchen. */
const ctx = {
  can, icon, toast, ended, logout, at: v => view === v, me: () => cache.get(ME), waiting: g => waitingRow(g),
  get fresh() { return fresh ? h('div', { class: 'card fresh' }, stayRow()) : null; },
  /** Antwort nach dem Speichern: gilt überall, Start und Listen holen sich den neuen Stand. */
  took: me => { cache.set(ME, me); for (const k of ['home{}', 'cards{}', 'rivals{}']) cache.delete(k); menu(); },
  reload: async () => { try { ctx.took(await call('me')); } catch (e) { ended(e); } },
  redraw: () => { const y = scrollY; startCredits(); put(...BUILD[view](...NEEDS[view](args).map(n => cache.get(key(n))))); scrollTo(0, y); },
  /** Ungespeichertes: `ask` fragt und sagt, ob man gehen darf; `at` = Adressen, die noch dazugehören. */
  leave: (ask, unsaved, at) => { guard = { ask, unsaved, at }; },
  put: (action, data, value) => cache.set(key([action, data]), value), drop: (...names) => { for (const k of [...cache.keys()]) if (names.some(n => k.startsWith(n + '{'))) cache.delete(k); },
  error: e => { if (!ended(e)) toast(errorText(e.code)); }, moved: () => { here = location.hash; args = here.slice(1).split('/').slice(1); }, again: () => { cache.clear(); open(false); },
  session: me => h('div', { class: 'ui-card' }, me.session && [h('p', null, `${me.session.browser}, ${me.session.device}`), h('p', { class: 'small' }, t('since', { date: day(me.session.createdAt) })), h('p', { class: 'small' }, t('remote'))], !PREVIEW && stayRow()),
};

const BUILD = {
  year: y => yearPage(ctx, y),
  game: g => gamePage(ctx, g),
  rivals: r => rivalsPage(ctx, r, args[0]),
  commanders: (all, ...pair) => labPage(ctx, all, pair),
  rulesets: all => workshop.setsPage(ctx, all), ruleset: set => workshop.setPage(ctx, set, args[0]),
  nights: all => nightsPage(ctx, all), night: (group, all) => nightPage(ctx, group, all),
  more: () => [h('h1', { tabindex: -1 }, t('moreNav')), h('div', { class: 'more-list' }, [...LATE.map(v => MENU.find(m => m[0] === v)), ['stats', 'stats'], ['profile', 'account']].filter(([v]) => can(PAGES[v].needs)).map(([v, text]) => h('a', { class: 'ui-card link-row', href: '#' + v }, icon(v), h('span', { class: 'grow' }, t(text)), icon('next', 20))))],
  look: me => lookPage(ctx, me),
  colors: me => colorsPage(ctx, me),
  cards: (me, all) => cardsPage(ctx, me, all, args[0] === 'partner'),

  start: (me, all, pending, recent) => can('home') ? homePage(ctx, me) : [
    h('h1', { tabindex: -1 }, t('hello', { name: me.name })),
    fresh && h('div', { class: 'card fresh' }, stayRow()),
    all.games > 0 && h('div', { class: 'tiles' }, tile(number(all.games), t(all.games === 1 ? 'game1' : 'games')), tile(number(all.wins), t(all.wins === 1 ? 'win1' : 'wins'), true), tile(percent(all.wins, all.games), t('rate'), true), tile(number(all.kills), t('kills')), tile(lasting(all.seconds / all.games), t('average'))),
    h('div', { class: all.games || pending.games.length ? 'columns' : 'columns single' },
      pending.games.length ? h('div', { class: 'stack first' }, card(pending.games.length === 1 ? t('waiting1') : t('waitingN', { n: pending.games.length }), null, h('p', { class: 'small' }, t('waitingHint')), h('ul', { class: 'rows' }, pending.games.map(waitingRow))),
        all.games > 0 && card(t('months'), legend([t('wins'), 'won'], [t('notWon'), 'lost']), monthBars(all.months)))
        : all.games > 0 && h('div', { class: 'stack' }, card(t('months'), legend([t('wins'), 'won'], [t('notWon'), 'lost']), monthBars(all.months)), h('p', { class: 'small quiet' }, t('nothingWaits'))),
      recent.games.length ? card(t('recent'), h('a', { href: '#games' }, t('all')), h('ul', { class: 'rows' }, recent.games.map(gameRow)), hasGuests(recent.games) && h('p', { class: 'small foot' }, t('guests'))) : nobody()),
  ].filter(Boolean),

  games: () => {
    const rows = h('ul', { class: 'rows' }, list?.games.map(gameRow));
    return [h('div', { class: 'top' }, h('h1', { tabindex: -1 }, t('all')), h('a', { class: 'button-like', href: '#stats' }, icon('stats', 20), t('stats'))),
      list && !list.games.length ? nobody() : h('section', { class: 'card' }, rows, list?.next && h('button', { class: 'more', onclick: e => { e.target.disabled = true; moreGames(); } }, t('more')), !list && h('p', { class: 'small' }, t('loading')), list && hasGuests(list.games) && h('p', { class: 'small foot' }, t('guests')))];
  },

  stats: all => {
    const choose = (name, label, none, options) => h('select', { 'aria-label': label, value: null, onchange: e => { const v = e.target.value; filter = { ...filter }; if (v) filter[name] = name === 'commander' ? v : Number(v); else delete filter[name]; open(false); } },
      h('option', { value: '' }, none), options.map(([value, text]) => { const o = h('option', { value }, text); o.selected = filter[name] === value; return o; }));
    const size = n => n >= 2 && n <= 4 ? t('table' + n) : t('tableN', { n });
    const filtered = Object.keys(filter).length > 0;
    const head = h('div', { class: 'top' }, h('h1', { tabindex: -1 }, t('statsTitle')), (all.games > 0 || filtered) && h('div', { class: 'filters' },
      choose('year', t('filterYear'), t('allYears'), all.filters.years.map(y => [y, y])), choose('commander', t('filterCommander'), t('allCommanders'), all.filters.commanders.map(c => [c, c])), choose('players', t('filterTable'), t('allTables'), [2, 3, 4].map(n => [n, size(n)]))));
    if (!all.games) return [head, h('div', { class: 'grid' }, filtered ? h('div', { class: 'card empty' }, h('h2', null, t('noMatch')), h('button', { onclick: () => { filter = {}; open(false); } }, t('reset'))) : nobody())];
    const quota = row => percent(row.wins, row.games), hurt = all.recent.some(r => r.dealt || r.taken);
    return [head,
      h('div', { class: 'grid narrow-wide' },
        h('section', { class: 'card rate' }, ring(all.wins, all.games), h('div', null, h('p', null, h('b', { class: 'gold-text' }, number(all.wins)), ' ', t(all.wins === 1 ? 'win1' : 'wins')), h('p', null, t(all.games === 1 ? 'inGames1' : 'inGames', { n: number(all.games) })),
          all.bestStreak > 0 && h('p', { class: 'small' }, all.bestStreak === 1 ? t('streak1') : t('streakN', { n: all.bestStreak })))),
        all.months.length > 1 && card(t('months'), legend([t('wins'), 'won'], [t('notWon'), 'lost']), monthBars(all.months))),
      h('div', { class: 'grid two' },
        all.recent.length > 1 && hurt && card(t('damage'), legend([t('dealt'), 'won'], [t('taken'), 'taken']), damageLines(all.recent)),
        all.commanders.length > 0 && card(t('commanders'), null, h('ul', { class: 'bars' }, all.commanders.slice(0, 6).map(c => h('li', null, h('div', { class: 'line' }, h('span', null, c.name || t('noCommander')), h('span', null, h('small', null, t('wonOf', c)), ' ', h('b', { class: 'gold-text' }, quota(c)))), h('div', { class: 'bar' }, h('i', { css: { width: `${100 * c.wins / c.games}%` } }))))))),
      h('div', { class: 'grid three' },
        all.opponents.length > 0 && card(t('opponents'), null, table([t('name'), t('games'), t('wins'), t('quota')], all.opponents.map(o => [person(o.name), number(o.games), number(o.wins), quota(o)]))),
        card(t('tables'), null, table([t('filterTable'), t('games'), t('quota')], all.tables.map(x => [size(x.players), number(x.games), quota(x)]))),
        card(t('sums'), null, table(null, [[t('dealt'), number(all.damageDealt)], [t('taken'), number(all.damageTaken)], [t('kills'), number(all.kills)], [t('roundsPlayed'), number(all.rounds)], [t('playtime'), lasting(all.seconds)]].filter(([, v]) => v !== '0'))))];
  },

  profile: (me, all) => {
    if (can('profile')) return overview(ctx, me, all);
    draft ??= { name: me.name, colors: Object.fromEntries(PARTS.map(p => [p, me.colors[p]?.toUpperCase() ?? null])) };
    const problem = h('p', { class: 'problem', id: 'problem', role: 'alert' });
    const name = h('input', { id: 'name', type: 'text', maxlength: MAX_NAME, autocomplete: 'off', spellcheck: 'false', value: draft.name, 'aria-describedby': 'problem', oninput: e => { draft.name = e.target.value; problem.textContent = ''; refresh(); } });
    const field = h('div', { class: 'field', 'aria-hidden': 'true' }, h('div', { class: 'who' }), h('div', { class: 'life' }, h('span', null, '−'), h('b', { class: 'digits' }, '40'), h('span', null, '+')), h('div', { class: 'chips' }, [0, 21, 3].map(n => h('span', { class: 'digits' }, n))));
    const reading = h('p', { class: 'reading' });
    const colors = PARTS.map(part => {
      const pick = h('input', { type: 'color', id: 'c-' + part, oninput: e => { draft.colors[part] = e.target.value.toUpperCase(); refresh(); } });
      const code = h('span', { class: 'small code' }), reset = h('button', { class: 'plain', 'aria-label': t('toStandard', { part: t(part) }), onclick: () => { draft.colors[part] = null; refresh(); pick.focus(); } }, t('standard'));
      return { part, pick, code, reset, row: h('li', null, pick, h('label', { class: 'grow', for: 'c-' + part }, t(part)), code, reset) };
    });
    const state = h('span', { class: 'small', 'aria-live': 'polite' }), discard = h('button', { onclick: () => { draft = null; open(false); } }, t('discard')), save = h('button', { class: 'gold', onclick: store }, t('save'));

    function refresh() {
      const look = shown(draft.colors), own = dirty();
      field.style.setProperty('--field', look.field); field.style.setProperty('--text', look.text); field.style.setProperty('--chip', look.chip); field.style.setProperty('--chip-text', look.chipText);
      field.firstChild.textContent = draft.name.trim() || '\u00a0';
      for (const { part, pick, code, reset } of colors) {
        const set = isColor(draft.colors[part]);
        pick.value = (set ? draft.colors[part] : look[part] ?? STANDARD[part]).toLowerCase();
        code.textContent = set ? draft.colors[part] : t('standard');
        reset.hidden = !set;
      }
      const shift = look.textShift ?? look.chipShift;
      reading.replaceChildren(...(shift ? [t(shift)] : [icon('check', 22), t('goodRead')]));
      reading.className = shift ? 'reading' : 'reading good';
      state.textContent = own ? t('unsaved') : '';
      save.disabled = discard.disabled = !own;
    }

    async function store() {
      const change = changes();
      if (change.name === '') { problem.textContent = errorText('name_empty'); name.focus(); return; }
      save.disabled = discard.disabled = true;
      try {
        const now = await call('saveProfile', change);
        for (const k of [...cache.keys()]) if (k.startsWith('me')) cache.set(k, now);
        draft = null;
        toast(t(PREVIEW ? 'savedPreview' : 'saved'));
        if (view === 'profile') open(false);
      } catch (e) {
        if (ended(e)) return;
        if (e.code.startsWith('name_')) { problem.textContent = errorText(e.code); name.focus(); } else toast(errorText(e.code));
        save.disabled = discard.disabled = false;
      }
    }

    refresh();
    const own = me.session;
    return [h('div', { class: 'top savebar' }, h('h1', { tabindex: -1 }, t('profile')), h('div', { class: 'actions' }, state, discard, save)),
      h('div', { class: 'grid two profile' },
        h('div', { class: 'stack' }, h('section', { class: 'card' }, h('label', { class: 'h2', for: 'name' }, t('name')), name, problem), card(t('colors'), null, h('ul', { class: 'rows' }, colors.map(c => c.row)))),
        h('div', { class: 'stack' }, card(t('look'), null, field, reading, h('p', { class: 'small' }, t('lookCard'))),
          h('p', { class: 'small quiet' }, t('everywhere')), own && card(t('session'), null, h('p', null, `${own.browser}, ${own.device}`), h('p', { class: 'small' }, t('since', { date: day(own.createdAt) })), h('p', { class: 'small' }, t('remote')), !PREVIEW && stayRow()), h('button', { onclick: logout }, t('logout'))))];
  },
};

// ── Änderungen am Profil ────────────────────────────────────────────────
function changes() {
  const me = cache.get(ME), out = {};
  if (!draft || !me) return out;
  if (draft.name.trim() !== me.name) out.name = draft.name.trim();
  const colors = Object.fromEntries(PARTS.filter(p => (draft.colors[p] ?? null) !== (me.colors[p]?.toUpperCase() ?? null)).map(p => [p, draft.colors[p] ?? null]));
  if (Object.keys(colors).length) out.colors = colors;
  return out;
}
const dirty = () => Object.keys(changes()).length > 0;

async function moreGames() {
  const mine = turn;
  try {
    const page = await call('games', { limit: 20, ...(list?.next ? { before: list.next } : {}) });
    list = { games: [...(list?.games ?? []), ...page.games], next: page.next };
    if (mine === turn) put(...BUILD.games());
  } catch (e) {
    if (mine !== turn || ended(e)) return;
    if (list) { toast(errorText(e.code)); put(...BUILD.games()); } else put(trouble(e, () => open(false)));
  }
}

// ── Los ─────────────────────────────────────────────────────────────────
if (self !== top) document.body.replaceChildren();   // nicht in fremde Seiten einbetten lassen
else {
  signedIn = !PREVIEW && hasSession();
  addEventListener('hashchange', async () => {
    if (guard && !guard.at(location.hash) && guard.unsaved()) {   // Ungespeichertes: erst fragen
      const { ask } = guard, to = location.hash;
      history.replaceState(null, '', here);
      if (document.querySelector('dialog[open]') || !await ask()) return;
      guard = null;
      if (location.hash !== to) { location.hash = to; return; }
    }
    open();
  });
  // Zurück auf der Seite: Am Handy kann sich inzwischen etwas geändert haben. Nur neu zeichnen, wenn es so ist; Ungespeichertes bleibt
  let left = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { left = Date.now(); return; }
    if (signedIn && !PREVIEW && RETURN.includes(view) && Date.now() - left > 3000 && !document.querySelector('dialog[open]')) open(false);
  });
  addEventListener('beforeunload', e => { if (signedIn && (dirty() || colorsDirty() || guard?.unsaved())) e.preventDefault(); });
  // In einem anderen Tab abgemeldet
  addEventListener('storage', e => { if (e.key === 'portal.session' && !e.newValue && signedIn) leave(t('loggedOut')); });
  draw();
}
