// Spielerfeld wie am Tisch: Maße und Aufteilung aus PlayerAreaMetrics, CounterBarLayout, GatherLayout, CreditSides und PlayerPreview der App.
import { h } from './dom.js';
import { best, hex, INK, IVORY, joinTones, rgb, SEATS, seen, toneOf } from './look.js';

export const COUNTERS = ['Poison', 'Energy', 'Experience', 'Tax', 'Treasure', 'Radiation', 'Storm', 'Initiative'];
export const counterIcon = (kind, dark = false) => kind === 'Poison' ? 'poison.png' : (kind === 'Tax' ? 'table_skull' : 'table_ct_' + kind.toLowerCase()) + (dark ? '_dark' : '') + '.svg';
export const image = (file, size, alt = '') => h('img', { src: 'icons/' + file, alt, width: size, height: size, class: 'sym' });
export const manaSymbols = cost => [...(cost ?? '').matchAll(/\{([^}]+)\}/g)].map(m => m[1].toLowerCase().replaceAll('/', '')).filter(s => /^[a-z0-9]{1,4}$/.test(s));
export const mana = (cost, size = 22) => { const all = manaSymbols(cost); return all.length ? h('span', { class: 'mana', role: 'img', 'aria-label': cost }, all.map(s => image(`mana_${s}.svg`, size))) : null; };

/** Reihenfolge und Auswahl wie CounterCatalog.Read. */
export function readCounters(stored) {
  const order = [], hidden = new Set();
  for (const entry of stored ?? []) { const kind = entry.replace(/^-+/, ''); if (!COUNTERS.includes(kind) || order.includes(kind)) continue; order.push(kind); if (entry[0] === '-') hidden.add(kind); }
  return { order: [...order, ...COUNTERS.filter(k => !order.includes(k))], hidden };
}
export const writeCounters = (order, hidden) => order.map(k => hidden.has(k) ? '-' + k : k);

export const CARD = /^https:\/\/cards\.scryfall\.io\/art_crop\//;
export const credit = artists => { const names = artists.filter(Boolean); return `${names.length ? names.join(' / ') + ' · ' : ''}™ & © Wizards of the Coast`; };

// ── Bildpunkte ──────────────────────────────────────────────────────────
const known = new Map();
/** Kartenbild stark verkleinert auslesen (40 × 29), wie CardPixels. Bleibt im Browser. null = nicht lesbar. */
export function pixelsOf(url) {
  if (!url) return Promise.resolve(null);
  if (!known.has(url)) known.set(url, new Promise(done => {
    const img = new Image();
    img.crossOrigin = 'anonymous'; img.referrerPolicy = 'no-referrer';
    img.onerror = () => { known.delete(url); done(null); };
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas'), pen = Object.assign(canvas, { width: 40, height: 29 }).getContext('2d', { willReadFrequently: true });
        pen.imageSmoothingQuality = 'high';
        pen.drawImage(img, 0, 0, 40, 29);
        const data = pen.getImageData(0, 0, 40, 29).data;
        done(Array.from({ length: 40 * 29 }, (_, i) => [data[4 * i] / 255, data[4 * i + 1] / 255, data[4 * i + 2] / 255]));
      } catch { done(null); }
    };
    img.src = url;
  }));
  return known.get(url);
}
/** @returns Helligkeit der gezeigten Bilder oder null */
export async function toneFor(urls) {
  const all = (await Promise.all(urls.filter(Boolean).map(pixelsOf))).filter(Boolean);
  return all.length ? all.map(toneOf).reduce(joinTones) : null;
}

// ── Maße ────────────────────────────────────────────────────────────────
const TITLE = .96, TEXT = 1.1;
export function textWidth(text, size, factor = 1) {
  let em = 0;
  for (const c of text ?? '') em += 'ijltfrI.,:\' '.includes(c) ? .33 : 'mwMW%@'.includes(c) ? .82 : c !== c.toLowerCase() ? .66 : c.codePointAt(0) > 0x2E80 ? 1 : .52;
  return em * size * factor;
}
function manaFit(count, room, full) {
  if (count * full + (count - 1) * 2 <= room || !count) return [full, 2];
  const small = full * .875, size = (room - (count - 1)) / count;
  if (size >= small) return [Math.min(full, size), 1];
  const gap = count > 1 ? (room - count * small) / (count - 1) : -Infinity;
  return gap >= -.3 * small ? [small, gap] : null;
}
const pads = (T, framed, small) => framed ? { pad: T ? 26.2 : 16.4, top: T ? 20 : 11 } : { pad: T ? 20 : small ? 8 : 11, top: T ? 20 : small ? 8 : 11 };

function build(W, D, T, nameWidth, buttons, bar, manaCount, framed, squeeze) {
  const small = !T && D < 185, { pad, top } = pads(T, framed, small), plain = pads(T, false, small).pad, gap = T ? 10 : 6, button = squeeze === 'low' ? 50 : T ? 68 : 44;
  const headerTop = 5 + (T ? 12 : 6), headerWidth = W - 2 * pad, nameRoom = headerWidth - buttons - gap, sameRoom = nameRoom + 2 * (pad - plain), full = T ? 26 : 16;
  const shrink = nameWidth > nameRoom ? Math.max(nameRoom, 0) / nameWidth : 1;
  const below = nameWidth > sameRoom && Math.max(sameRoom, 0) / nameWidth < .78 || !manaFit(manaCount, sameRoom, full);
  const slim = squeeze === 'slim' && below, low = squeeze === 'low';
  const [manaSize, manaGap] = below ? [low ? 22 : full, 2] : manaFit(manaCount, nameRoom, full) ?? [full * .875, (nameRoom - manaCount * full * .875) / Math.max(1, manaCount - 1)];
  const nameMax = Math.max(40, !below ? nameRoom : T && !slim ? headerWidth - button - gap : headerWidth);
  const nameLine = !below ? 0 : slim ? 36 : T ? button + gap : 22, scoreTop = headerTop + button + nameLine;
  let nameFont = below ? (slim ? 30 : low ? 34 : T ? 42 : 20) : (T ? 42 : 23) * shrink;
  if (below && T && !slim && nameWidth > 0) nameFont = Math.min(nameFont, Math.max(Math.min(27, nameFont), 42 * nameMax / nameWidth));
  const edge = D - top, sideTop = edge - bar.side, signFont = T ? 84 : small ? 38 : 46, signWidth = .422 * signFont, clear = T ? 14 : 8, rim = T ? 16 : 9;
  const air = T ? (squeeze ? 18 : 34) : below ? 4 : 10, textRoom = W - 2 * (rim + Math.max(signWidth, (.614 + 3 * .52) * (T ? 30 : 24)) + clear);
  const between = W - 2 * (pad + (T ? 14 : framed ? 3 : 5) + bar.sides);
  const fit = (bottom, wide) => {
    const font = Math.min((bottom - scoreTop - air) / .635, textRoom / wide), middle = (scoreTop + bottom) / 2;
    if (middle + font * .635 / 2 <= sideTop || font * wide <= between) return [font, middle];
    const narrow = between / wide, above = Math.min((sideTop - scoreTop - air) / .635, textRoom / wide);
    return narrow > above ? [narrow, middle] : [above, (scoreTop + sideTop) / 2];
  };
  const number = wide => { const a = fit(edge - bar.single, wide), b = fit(edge, wide); return b[0] > a[0] ? [Math.min(b[0], a[0] * 1.25), b[1]] : a; };
  let [font, middle] = number(1), sign = W / 2 - number(1.5)[0] * 1.5 / 2 - clear - signWidth / 2;
  if (T && W >= 1000) sign = Math.min(sign, (W - 560) / 2 - clear - signWidth / 2);
  let signMiddle = (scoreTop + sideTop) / 2;
  const outer = pad + bar.sides + 24;
  if (T && !below && font < 110) {   // breites, flaches Feld: Zahl zwischen Name und Knöpfen
    const aside = pad + 24 + Math.max(button + gap + nameWidth, buttons - button), centre = Math.min(W - 2 * aside, W - 2 * (outer + signWidth + clear + 14)), tall = Math.min((edge - headerTop - air / 2) / .635, centre);
    if (tall > font) { font = tall; middle = (headerTop + edge) / 2; sign = outer + signWidth / 2 + 8; signMiddle = scoreTop + Math.min(signFont * .38, (edge - bar.single - scoreTop) / 2); }
  }
  return { pad, top, gap, button, headerTop, headerWidth, below, slim, nameMax, nameFont, nameLine, manaSize, manaGap, score: Math.max(24, font), middle, signFont, sign, signMiddle, scoreTop };
}
/** Bekommt die Lebenszahl zu wenig Platz, geben erst die Abstände nach, dann die Kopfzeile. */
function measure(...args) {
  const [, , T] = args, [W, D, , nameWidth, buttons, bar, manaCount, framed] = args, usual = build(...args, null);
  if (framed && T && usual.below) {
    const known = measure(W, D, T, nameWidth, buttons, bar, manaCount, false).score;
    if (usual.score < known - .01) {
      let given = build(...args, 'air');
      if (given.score < known - .01) given = build(...args, buttons <= given.headerWidth ? 'slim' : 'low');
      if (given.score > usual.score) return given;
    }
  }
  if (!T || usual.score >= 120) return usual;
  const air = build(...args, 'air');
  return air.score >= 120 || !air.below ? air : build(...args, buttons <= air.headerWidth ? 'slim' : 'low');
}
function sides(credit, room, T) {
  const words = credit.split(' ').filter(Boolean), rights = words.indexOf('©'), full = T ? 12 : 8, em = s => textWidth(s, 1, 1.05);
  let top = null, score = -Infinity;
  const attempt = (a, b, cost) => { const size = Math.min(full, a ? room / em(a) : full, b ? room / em(b) : full); if (size - cost * full > score) { top = [a, b, size]; score = size - cost * full; } };
  words.forEach((w, i) => {
    const cut = w === '·' || w === '/';
    if (i > 0 && !cut && (['·', '/'].includes(words[i - 1]) || w === '&' || w === '©' || i === rights + 1)) return;
    const cost = !i ? .04 : cut ? 0 : rights >= 0 && i > rights ? .03 : .06, first = words.slice(0, i).join(' '), rest = words.slice(cut ? i + 1 : i).join(' ');
    attempt(first, rest, cost); attempt(rest, first, cost + .005);
  });
  return top;
}

/**
 * Vorschau. Füllt die Breite ihres Kastens; `show(look)` zeichnet neu.
 * look = { name, commander, partner, cardAsBackground, dim, counters, colors }, Bilder als { url, artist }
 */
export function playerField(onSeen = () => {}) {
  const box = h('div', { class: 'preview-field', 'aria-hidden': 'true' });
  let look = null, tone = null, tones = '', last = '';
  const cards = () => look?.cardAsBackground ? [look.commander?.image, look.partner?.image].filter(i => i && CARD.test(i.url)) : [];

  function draw() {
    const w = box.clientWidth, d = box.clientHeight;
    if (!look || !w || !d) return;
    const T = w >= 480, scale = T ? Math.min(1, w / 820) : 1, W = w / scale, D = d / scale, small = !T && D < 185;
    const shownCards = tone ? cards() : [], framed = shownCards.length > 0, s = seen(look.colors, look.dim, framed ? tone : null);
    const { pad } = pads(T, framed, small), extra = framed ? pad - pads(T, false, small).pad : 0, give = Math.max(0, extra - (T ? 0 : 2)), wide = W - 2 * pad + 2 * extra;
    const bar = { side: T ? 108 : 62, single: T ? 84 : 44, sides: (T ? Math.min(184, wide * .42) : wide < 330 ? 94 : 104) - give };
    const symbols = [look.commander, look.partner].filter(Boolean).map(c => manaSymbols(c.mana)), count = symbols.flat().length + (symbols.length > 1 && symbols[0].length && symbols[1].length ? 1 : 0);
    const l = measure(W, D, T, textWidth(look.name, T ? 42 : 23, TITLE), (T ? 68 : 44) + 7, bar, count, framed), px = n => `${n}px`;
    const text = hex(s.text), chip = `rgb(${s.chip.color.map(v => Math.round(v * 255)).join(' ')} / ${s.chip.alpha})`, chipText = hex(s.chipText), dark = best(s.chipSeen, IVORY, INK) === INK;
    const at = (cls, css, ...kids) => h('div', { class: cls, css }, ...kids);
    const radius = T ? 36 : 24, side = T ? 20 : Math.max(4, 24 - pad), line = l.nameFont * 1.48, info = count ? l.manaSize : Math.ceil((T ? 19 : 13) * 1.2);

    // Name, Manakosten und Kartenname als Block mittig neben der Krone, lange Namen in eigener Zeile
    const cap = l.nameFont * .607, names = look.commander ? [look.commander.name, look.partner?.name].filter(Boolean).join(' + ') : '', hasInfo = !!look.commander, beside = !l.below, tabletBelow = l.below && T && !l.slim;
    const left = beside || tabletBelow ? l.pad + l.button + l.gap * (T ? .7 : 1.17) : l.pad, foot = cap + (hasInfo ? l.nameFont * .25 + info : 0);
    const rowTop = beside || tabletBelow ? l.headerTop + (l.button - foot) / 2 : l.headerTop + l.button + 2, manaWidth = count * (l.manaSize + l.manaGap), cardRoom = l.nameMax - manaWidth - 8;
    const manaRow = h('span', { class: 'mana', css: { gap: px(Math.max(0, l.manaGap)) } }, symbols.map((list, i) => [i > 0 && list.length > 0 && symbols[0].length > 0 && h('i', { css: { width: px(l.manaSize * .5) } }), list.map(m => image(`mana_${m}.svg`, l.manaSize))]));

    const table = at('fp-table', { left: px(l.pad), bottom: px(l.top), width: px(bar.sides), height: px(bar.side), 'border-radius': px(side), 'border-color': hex(s.chipText) + '66', gap: px(T ? 3 : 2) },
      [['A', SEATS[1]], ['C', SEATS[3]], null, ['B', SEATS[2]]].map(c => c ? h('span', { css: { background: hex(c[1]), 'font-size': px((T ? 1.75 : 1) * 13) } }, c[0], h('b', { class: 'digits', css: { 'font-size': px((T ? 1.75 : 1) * 25) } }, '0')) : h('span', { class: 'own' }, '•')));

    const { order, hidden } = readCounters(look.counters), open = order.filter(k => !hidden.has(k)), main = !hidden.has('Poison') ? 'Poison' : open.find(k => k !== 'Initiative') ?? null;
    const iconSize = T ? 21 : 12.5, iconGap = T ? 6 : 3, mainSize = T ? 38 : 22, margin = (bar.side - mainSize - iconSize) * .29, rest = open.filter(k => k !== main).slice(0, Math.max(0, Math.trunc((bar.sides - (T ? 20 : 10) + iconGap) / (iconSize + iconGap))));
    const gather = at('fp-gather', { right: px(l.pad), bottom: px(l.top), width: px(bar.sides), height: px(bar.side), 'border-radius': px(side), background: chip, color: chipText },
      h('span', { class: 'fp-main', css: { top: px(rest.length ? margin : (bar.side - mainSize) / 2), height: px(mainSize), gap: px(T ? 10 : 6), 'font-size': px(T ? 46 : 26) } }, image(main ? counterIcon(main, dark) : dark ? 'ui_plus_dark.svg' : 'table_plus.svg', mainSize), main && h('b', { class: 'digits' }, '0')),
      rest.length > 0 && h('span', { class: 'fp-rest', css: { bottom: px(margin), gap: px(iconGap) } }, rest.map(k => image(counterIcon(k, dark), iconSize))));

    const inner = at('fp', { width: px(W), height: px(D), transform: `scale(${scale})`, background: hex(s.field), color: text, 'border-radius': px(radius) });
    if (framed) {
      const thin = T ? 9 : 6, band = T ? 15.2 : 11.4, room = D - 2 * (T ? 27 : 19), [a, b, size] = sides(credit(shownCards.map(c => c.artist)), room, T), ink = hex(best(s.field, IVORY, INK));
      const upright = (words, right) => words && h('span', { class: right ? 'fp-credit right' : 'fp-credit', css: { height: px(room), top: px(T ? 27 : 19), 'font-size': px(size), color: ink, width: px(band + 4) } }, words);
      inner.append(at('fp-cards', { gap: px(T ? 3 : 2) }, shownCards.map(c => h('img', { src: c.url, alt: '', crossorigin: 'anonymous', referrerpolicy: 'no-referrer' }))), at('fp-dim', { opacity: s.dim }),
        at('fp-frame', { inset: `${thin}px ${band}px`, 'border-radius': px(T ? 20 : 13), 'box-shadow': `0 0 0 60px ${hex(s.field)}` }), ...[upright(a, false), upright(b, true)].filter(Boolean));
    }
    inner.append(
      at('fp-crown', { left: px(l.pad), top: px(l.headerTop), width: px(l.button), height: px(l.button), background: chip, 'border-color': hex(s.chipText) + '8C' }, image(dark ? 'table_crown_dark.svg' : 'table_crown.svg', T ? 46 : 28)),
      at('fp-name', { left: px(left), top: px(rowTop - l.nameFont * .493), 'max-width': px(l.nameMax), 'font-size': px(l.nameFont), 'line-height': px(line) }, look.name),
      ...(hasInfo && (count || cardRoom > (T ? 170 : 110)) ? [at('fp-info', { left: px(beside || tabletBelow ? left : l.pad), top: px(rowTop + cap + l.nameFont * .25), height: px(info), 'max-width': px(l.nameMax), 'font-size': px(T ? 19 : 13), color: hex(s.small) }, count > 0 && manaRow, cardRoom >= (T ? 170 : 110) && h('span', null, names))] : []),
      at('fp-score digits', { top: px(l.middle - l.score * .337), 'font-size': px(l.score) }, '40'),
      at('fp-sign digits', { left: px(l.sign - .307 * l.signFont), top: px(l.signMiddle - .39 * l.signFont), 'font-size': px(l.signFont) }, '−'),
      at('fp-sign digits', { right: px(l.sign - .307 * l.signFont), top: px(l.signMiddle - .39 * l.signFont), 'font-size': px(l.signFont) }, '+'), table, gather);
    box.replaceChildren(inner);
    const key = JSON.stringify(s);
    if (key !== last) { last = key; onSeen(s, framed ? tone : null); }
  }
  new ResizeObserver(draw).observe(box);
  return {
    box,
    show(next) {
      look = next;
      const urls = cards().map(c => c.url), key = urls.join('|');
      if (key !== tones) { tones = key; tone = null; if (key) toneFor(urls).then(t => { if (tones === key) { tone = t; last = ''; draw(); } }); }
      draw();
    },
    get look() { return look; },
  };
}
