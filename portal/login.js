import { CONFIG } from './config.js';
import { ApiError, call, keepSession, newSecret, thisBrowser, thisHandheld } from './api.js';
import { h, icon, s } from './dom.js';
import { qrModules } from './qr.js';
import { errorText, t } from './text.js';

const EVERY = 2000, VALID = 90000, ROUNDS = 5;   // nach fünf Codes ohne Scan wartet die Seite auf einen Klick
let run = 0, stay = false;

export const stopLogin = () => { run++; };

/** Handy oder Tablet: Hier fängt es in der App an, denn den eigenen Bildschirm kann es nicht scannen. @param scan zeigt den QR-Code. */
export function hereView(note, scan) {
  const where = t(thisHandheld()), apple = ['iPhone', 'iPad'].includes(thisBrowser().device);   // die Android-App hat keine eigene Adresse
  return h('div', { class: 'welcome here' },
    note && h('p', { class: 'note', role: 'status' }, note),
    h('h1', { tabindex: -1 }, t('hereTitle')), h('p', { class: 'lead' }, t('hereLead')),
    apple && h('a', { class: 'button gold big', href: CONFIG.app }, t('openApp')),
    h('ol', { class: 'steps' }, step(1, t('here1'), t('here1b')), step(2, t('here2'), t('here2b')), step(3, t('here3', { where }), t('here3b'))),
    h('p', { class: 'small' }, t('hereMissing')),
    h('button', { class: 'plain', onclick: scan }, t('otherDevice')),
    h('p', { class: 'words' }, icon('shield', 30), h('span', null, t('words'))));
}

function qr(code) {
  const rows = qrModules(`${CONFIG.address}#c=${code}`), n = rows.length + 8;
  const d = rows.map((row, y) => row.map((dark, x) => dark ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('');
  return s('svg', { viewBox: `0 0 ${n} ${n}`, class: 'qr', role: 'img', 'aria-label': t('qrLabel'), 'shape-rendering': 'crispEdges' }, s('path', { d }));
}

const step = (n, title, text) => h('li', null, h('span', { class: 'badge', 'aria-hidden': 'true' }, n), h('div', null, h('b', null, title), h('p', null, text)));

/** @param note Hinweis oben, z. B. nach einer abgelaufenen Anmeldung. @param done wird nach dem Anmelden gerufen. @param back zurück zum Weg über die App. */
export function loginView(note, done, back) {
  const box = h('div', { class: 'card pair', 'aria-live': 'polite' });
  const hint = h('p', { class: 'small' }, t(stay ? 'stayOn' : 'stayOff'));
  const toggle = h('input', { type: 'checkbox', role: 'switch', id: 'stay', onchange: e => { stay = e.target.checked; hint.textContent = t(stay ? 'stayOn' : 'stayOff'); } });
  toggle.checked = stay;
  pair(box, done);
  return h('div', { class: 'login' },
    h('div', null,
      note && h('p', { class: 'note' }, note),
      h('h1', { tabindex: -1 }, t('loginTitle')), h('p', { class: 'lead' }, t('loginLead')),
      h('ol', { class: 'steps' }, step(1, t('step1'), t('step1b')), step(2, t('step2'), t('step2b')), step(3, t('step3'), t('step3b'))),
      h('div', { class: 'stay' }, toggle, h('div', null, h('label', { for: 'stay' }, t(thisHandheld() ? 'stayHere' : 'stay')), hint))),
    h('div', { class: 'side' }, thisHandheld() && h('div', { class: 'note' }, h('p', null, t('otherScreen')), h('button', { class: 'plain', onclick: back }, t('back'))), box, h('p', { class: 'words' }, icon('shield', 30), h('span', null, t('words')))));
}

async function pair(box, done) {
  const mine = ++run, alive = () => mine === run;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const again = () => pair(box, done);
  const message = (title, text, button = t('newCode')) => box.replaceChildren(h('div', { class: 'state' }, h('h2', null, title), text && h('p', null, text), h('button', { class: 'gold', onclick: again }, button)));
  let late = false;

  for (let round = 0; round < ROUNDS; round++) {
    if (!round) box.replaceChildren(h('div', { class: 'state quiet' }, h('p', null, t('codeLoading'))));
    let code, secret, expiresAt, until;
    try {
      const own = await newSecret();
      ({ code, expiresAt } = await call('start', { secretHash: own.secretHash, ...thisBrowser() }));
      secret = own.secret;
      until = performance.now() + VALID;   // die Uhr des Computers kann falsch gehen, deshalb zählt die Dauer
    } catch (e) {
      if (alive()) message(t(e.code === 'offline' ? 'offlineTitle' : 'failTitle'), e.code === 'offline' ? t('offlineText') : errorText(e.code) === t('e_other') ? t('laterText') : errorText(e.code), t('retry'));
      return;
    }
    if (!alive()) return;

    const left = () => Math.max(0, Math.ceil((until - performance.now()) / 1000));
    const time = h('span', { class: 'digits' }), trouble = h('p', { class: 'small', hidden: true }, t('stillTrying'));
    const tick = () => { const n = left(); time.textContent = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
    const rest = () => h('p', { class: 'rest', 'aria-live': 'off' }, icon('clock'), t('validFor'), ' ', time);
    tick();
    const timer = setInterval(() => alive() ? tick() : clearInterval(timer), 250);
    box.replaceChildren(qr(code), rest(), h('p', { class: 'small' }, late ? t('late') : t('thenNew')), trouble);
    late = false;

    let scanned = false;
    try {
      while (left() > 0 || scanned) {
        await wait(EVERY);
        if (!alive()) return;
        let now;
        try {
          now = await call('status', { code, secret });
          trouble.hidden = true;
        } catch (e) {
          if (!alive()) return;
          if (!(e instanceof ApiError) || !['offline', 'server_error', 'rate_limited'].includes(e.code)) break;
          trouble.hidden = false;
          if (left() === 0) break;
          await wait(EVERY);
          continue;
        }
        if (!alive()) return;
        if (now.expiresAt && now.expiresAt !== expiresAt) { until += Date.parse(now.expiresAt) - Date.parse(expiresAt); expiresAt = now.expiresAt; tick(); }
        if (now.state === 'approved' && now.token) { stopLogin(); keepSession(now.token, stay); done(); return; }
        if (now.state === 'denied') { stopLogin(); message(t('deniedTitle'), t('deniedText')); return; }
        if (now.state === 'expired' || now.state === 'approved') { late = scanned; break; }
        if (now.state === 'scanned' && !scanned) {
          scanned = true;
          box.replaceChildren(h('div', { class: 'state' }, h('h2', null, t('scannedTitle')), h('p', null, t('scannedText')), h('div', { class: 'digits number' }, now.number ?? ''), rest(), trouble, h('button', { onclick: again }, t('cancel'))));
        }
        if (scanned && left() === 0) { late = true; break; }
      }
    } finally {
      clearInterval(timer);
    }
    if (late) round = 0;
    if (document.hidden) break;
  }
  if (alive()) message(t('paused'));
}
