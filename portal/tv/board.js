// Das Spielbrett am Fernseher, wie es auf dem Tisch liegt. Maße und Aufteilung aus der App (iPad): PlayerAreaMetrics, CounterBarLayout, GatherLayout,
// CreditSides, MiniTable, TableDiscGeometry und TableDiscDrawable. Gerechnet wird in Punkten, die kürzere Seite hat 820; am Ende wird alles passend vergrößert.
// Für alte Fernseher: kein ?. und ??, kein inset, kein gap in Flexboxen.
const SHORT = 820, EDGE = 5, SEAM = 6, TITLE = .96, TEXT = 1.1, BUTTON = 68, GAP = 10, NAME = 42, SIDE = 108, SINGLE = 64, SINGLE_HIGH = 84, SIGN = 84, NEAR = 14;
const IVORY = '#F8F1DF', INK = '#1A1405', NIGHT = '#0A0F1E', GOLD = '#F2C14E', HIGH = '#263154', FALLEN = '#20263A', MUTED = '#C9CFDF', SOFT_RED = '#FFB0A6', GAIN = '#9BE8A0', HOT = '#FFD9D2', HOT_TEXT = '#7A0F12', TOXIC = '#D9F59A', TOXIC_TEXT = '#26400A', MOON = '#BFD4FF';
const SEATS = ['#5E1A2B', '#173C70', '#14503A', '#432A73'], KINDS = ['Poison', 'Energy', 'Experience', 'Tax', 'Treasure', 'Radiation', 'Storm', 'Initiative'];
const NS = 'http://www.w3.org/2000/svg', sq = v => v * v, clamp = (v, a, b) => Math.min(Math.max(v, a), b), px = v => Math.round(v * 100) / 100 + 'px';
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || ''), channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const light = rgb => { const c = rgb.map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
const inkOn = hex => { const l = light(channels(hex)); return ratio(l, light(channels(IVORY))) >= ratio(l, light(channels(INK))) ? IVORY : INK; };
const rgba = (hex, a) => { const c = channels(hex).map(v => Math.round(v * 255)); return 'rgba(' + c.join(',') + ',' + a + ')'; };
/** Helle Fassung einer Spielerfarbe wie BrightSeat: gleicher Farbton, volle Sättigung. */
const bright = hex => { const c = channels(hex), hi = Math.max.apply(null, c), lo = Math.min.apply(null, c), d = hi - lo, l = (hi + lo) / 2; if (!d || d / (1 - Math.abs(2 * l - 1)) < .12) return IVORY; const h = hi === c[0] ? (c[1] - c[2]) / d : hi === c[1] ? 2 + (c[2] - c[0]) / d : 4 + (c[0] - c[1]) / d; return 'hsl(' + Math.round((h * 60 + 360) % 360) + ', 100%, 80%)'; };
const whole = (v, most) => Math.max(-most, Math.min(most, Math.round(Number(v) || 0)));

/** Grobe Textbreite wie EstimateTextWidth, damit dieselben Namen an denselben Stellen umbrechen. */
function wide(text, size, factor) {
  let em = 0;
  Array.from(String(text || '')).forEach(c => { em += 'ijltfrI.,:\' '.indexOf(c) >= 0 ? .33 : 'mwMW%@'.indexOf(c) >= 0 ? .82 : c !== c.toLowerCase() ? .66 : c.codePointAt(0) > 0x2E80 ? 1 : .52; });
  return em * size * (factor || 1);
}

// ── Plätze ──────────────────────────────────────────────────────────────
/** Lage im Raster (Spalte, Zeile, Breite, Höhe) und Leserichtung am Tisch. */
const place = (slot, players) => players === 2 ? [0, slot === 1 ? 0 : 1, 2, 1] : slot === 1 ? [0, 0, 1, 1] : slot === 2 ? [1, 0, 1, 1] : slot === 3 ? [0, 1, players === 3 ? 2 : 1, 1] : [1, 1, 1, 1];
const facing = (slot, players, long) => players === 2 ? (slot === 1 ? 180 : 0) : players === 3 ? (slot === 1 ? 90 : slot === 2 ? -90 : 0) : long ? (slot <= 2 ? 180 : 0) : slot % 2 ? 90 : -90;
const slotsOf = players => players === 2 ? [1, 4] : players === 3 ? [1, 2, 3] : [1, 2, 3, 4];
const sector = (slot, players) => players === 2 ? (slot === 1 ? [180, 180] : [0, 180]) : slot === 1 ? [180, 90] : slot === 2 ? [270, 90] : slot === 3 ? (players === 3 ? [0, 180] : [90, 90]) : [0, 90];
/** Kleiner Tisch aus Sicht des Spielers: wer sitzt in welcher Ecke. */
function around(viewer, players, turn) {
  if (players === 2) return [];
  return slotsOf(players).map(slot => {
    const p = place(slot, players), x = p[0], y = p[1], w = p[2], d = p[3];
    const s = turn === 90 ? [y, 2 - x - w, d, w] : turn === -90 ? [2 - y - d, x, d, w] : turn === 180 ? [2 - x - w, 2 - y - d, w, d] : p;
    return { slot, x: s[0], y: s[1], w: s[2], h: s[3] };
  });
}

// ── Maße eines Felds ────────────────────────────────────────────────────
function barFor(width, table, singles, depth, reserve, framed) {
  const extra = framed ? 6.2 : 0, plain = width + 2 * extra, sides = Math.min(184, plain * .42) - extra, tableWidth = table ? sides : 0, least = 96 - extra;
  const fit = free => clamp(Math.floor((free + GAP + .01) / (SINGLE + GAP)), 0, 4), left = table ? tableWidth + GAP : 0;
  let room = fit(width - reserve - left - least - GAP);
  const above = room < 3 && depth > plain;
  if (above) room = fit(width);
  const shown = above ? 0 : Math.min(singles, room);
  return { room, above, table: tableWidth, gather: shown ? clamp(width - reserve - left - shown * (SINGLE + GAP), least, sides) : sides, sides };
}
function manaFit(count, room) {
  if (!count || count * 26 + (count - 1) * 2 <= room) return [26, 2];
  const small = 22.75, size = (room - (count - 1)) / count;
  if (size >= small) return [Math.min(26, size), 1];
  const gap = count > 1 ? (room - count * small) / (count - 1) : -1e9;
  return gap >= -.3 * small ? [small, gap] : null;
}
/** So breit darf etwas neben der oben mittigen Scheibe sein. */
function beside(W, reach, pad, top, corner) {
  const r = reach + 3 + 9 + corner, down = top + 3 + corner, half = W / 2 - pad, chord = r > down ? Math.sqrt(sq(r) - sq(down)) : 0;
  return Math.max(0, Math.min(half - chord + corner, half - GAP / 2));
}

/** @param o { W, D, reach, disc: 'corner' | 'top' | 'below' | 'belowMiddle', name, crown, bar, singles, digits, mana, framed } */
function build(o, squeeze) {
  const W = o.W, D = o.D, pad = o.framed ? 26.2 : 20, top = 20, bar = o.bar, corner = o.disc === 'corner', corners = o.disc === 'top', low = squeeze === 'low';
  const button = low ? 50 : BUTTON, buttons = o.crown ? button + 7 : 0, nameWidth = wide(o.name, NAME, TITLE);
  const headerWidth = corner ? W - pad - o.reach - 4 + Math.min(2, pad - 20) : W - 2 * pad, nameRoom = headerWidth - buttons - GAP, sameRoom = nameRoom + (corner ? pad - 20 - Math.min(2, pad - 20) : 2 * (pad - 20));
  const shrink = nameWidth > nameRoom ? Math.max(nameRoom, 0) / nameWidth : 1;
  let below = !corners && (nameWidth > sameRoom && Math.max(sameRoom, 0) / nameWidth < .78 || !manaFit(o.mana, sameRoom)), slim = squeeze === 'slim' && below;
  let mana = below ? [low ? 22 : 26, 2] : manaFit(o.mana, nameRoom) || [22.75, (nameRoom - o.mana * 22.75) / Math.max(1, o.mana - 1)];
  let nameMax = Math.max(40, below && !slim ? headerWidth - buttons : below ? headerWidth : nameRoom), nameLine = !below ? 0 : slim ? 36 : button + GAP;
  // Ohne die Knöpfe der App braucht der Name am Fernseher keine zweite Zeile für sie: Er steht neben der Krone, die Zeile bleibt frei
  if (below && !slim) nameLine = 0;
  let nameFont = below ? (slim ? 30 : low ? 34 : NAME) : NAME * shrink, scoreTop = top + button + nameLine;
  if (below && !slim) nameFont = clamp(NAME * nameMax / nameWidth, Math.min(27, nameFont), nameFont);
  if (corners) {
    nameMax = Math.max(40, beside(W, o.reach, pad, top + button / 4, 0) - buttons);
    nameFont = NAME * clamp(nameMax / Math.max(nameWidth, 1), .7, 1);
    mana = manaFit(o.mana, nameMax) || [22.75, -6.8];
    scoreTop = Math.max(o.reach + 10, top + button);
  }
  const edge = D - top - o.lift, sideTop = edge - SIDE - (bar.above && o.singles ? SINGLE_HIGH + GAP : 0), signWide = .422 * SIGN, air = corners || squeeze || o.disc === 'below' ? 18 : 34;
  const textRoom = W - 2 * (16 + Math.max(signWide, (.614 + 3 * .52) * 30) + NEAR), digits = Math.max(2, o.digits) * .5, between = W - 2 * (pad + 14 + o.inset + Math.max(bar.table, bar.sides));
  const fit = (bottom, width) => {
    const font = Math.min((bottom - scoreTop - air) / .635, textRoom / width), middle = (scoreTop + bottom) / 2;
    if (middle + font * .635 / 2 <= sideTop || font * width <= between) return [font, middle];
    const narrow = between / width, over = Math.min((sideTop - scoreTop - air) / .635, textRoom / width);
    return narrow > over ? [narrow, middle] : [over, (scoreTop + sideTop) / 2];
  };
  const number = (width, singles) => { const a = fit(bar.above ? sideTop : edge - SINGLE_HIGH, width), b = singles ? a : fit(edge, width); return b[0] > a[0] ? [Math.min(b[0], a[0] * 1.25), b[1]] : a; };
  let found = number(digits, o.singles), sign = W / 2 - number(1.5, false)[0] * .75 - NEAR - signWide / 2, signMiddle = (scoreTop + sideTop) / 2;
  if (W >= 1000) sign = Math.min(sign, (W - 560) / 2 - NEAR - signWide / 2);
  if (corner) { const lowest = Math.max(signMiddle, sideTop - .2225 * SIGN - 10); while (signMiddle < lowest && Math.min(Math.sqrt(sq(sign - signWide / 2) + sq(signMiddle)), Math.sqrt(sq(sign) + sq(signMiddle - .2225 * SIGN))) < o.reach + 20) signMiddle = Math.min(lowest, signMiddle + .5); }
  const outer = pad + Math.max(bar.table, bar.sides) + 24, flat = (from, bottom) => [Math.min((bottom - from - 18) / .635, (W - 2 * (outer + signWide + NEAR + 14)) / digits), (from + bottom) / 2];
  if (corners && W > 2 * D) { found = flat(scoreTop, edge - (o.singles ? SINGLE_HIGH : 0)); sign = outer + signWide / 2 + 8; signMiddle = Math.min((scoreTop + edge) / 2, edge - SINGLE_HIGH - .2225 * SIGN - 8); }
  // Nur am Fernseher: oberes Feld aufrecht, die Scheibe liegt dann unten. In der Mitte nutzt die Zahl die Höhe darüber wie das Feld gegenüber die darunter
  if (o.disc === 'belowMiddle') { found = flat(top, D - o.reach - 10); found[0] = Math.min(found[0], (W / 2 - pad - buttons - Math.min(nameWidth, 300) - 40) * 2 / digits); sign = outer + signWide / 2 + 8; signMiddle = (top + button + sideTop) / 2; }
  return { pad, top, button, buttons, nameMax, nameFont, slim, mana, score: Math.max(24, found[0]), middle: found[1], sign, signMiddle, scoreTop, sideTop };
}
function measure(o) {
  const usual = build(o, null), least = o.digits > 2 ? 85 : 120;
  if (o.disc === 'top' || usual.score >= least) return usual;
  const air = build(o, 'air');
  return air.score >= least ? air : build(o, 'slim');
}
/** Künstler und Rechteinhaber auf beide Ränder verteilt, nie abgeschnitten. */
function creditSides(credit, left, right) {
  const words = credit.split(' ').filter(Boolean), rights = words.indexOf('©'), em = s => wide(s, 1, 1.05);
  let best = null, score = -1e9;
  const attempt = (a, b, cost) => { const size = Math.min(12, a ? left / em(a) : 12, b ? right / em(b) : 12); if (size - cost * 12 > score) { best = [a, b, size]; score = size - cost * 12; } };
  words.forEach((w, i) => {
    const cut = w === '·' || w === '/';
    if (i > 0 && !cut && (words[i - 1] === '·' || words[i - 1] === '/' || w === '&' || w === '©' || i === rights + 1)) return;
    const cost = !i ? .04 : cut ? 0 : rights >= 0 && i > rights ? .03 : .06, first = words.slice(0, i).join(' '), rest = words.slice(cut ? i + 1 : i).join(' ');
    attempt(first, rest, cost); attempt(rest, first, cost + .005);
  });
  return best;
}

// ── Bausteine ───────────────────────────────────────────────────────────
function el(cls, css, kids, tag) {
  const e = document.createElement(tag || 'div');
  if (cls) e.className = cls;
  if (css) Object.keys(css).forEach(k => { if (css[k] !== null && css[k] !== undefined) e.style.setProperty(k, css[k]); });
  (Array.isArray(kids) ? kids : kids === undefined || kids === null ? [] : [kids]).forEach(k => { if (k) e.appendChild(k instanceof Node ? k : document.createTextNode(String(k))); else if (k === 0) e.appendChild(document.createTextNode('0')); });
  return e;
}
const box = (x, y, w, d, more) => Object.assign({ left: px(x), top: px(y), width: px(w), height: px(d) }, more);
const cardUrl = image => image && /^https:\/\/cards\.scryfall\.io\/art_crop\//.test(image.url || '') && image.artist ? image.url : null;
const symbols = cost => (String(cost || '').match(/\{[^}]+\}/g) || []).map(m => m.slice(1, -1).toLowerCase().replace(/\//g, '')).filter(s => /^[a-z0-9]{1,4}$/.test(s)).slice(0, 16);
/** Die Commander-Steuer steht am Tisch schon in den Manakosten: 2 mehr je Tod. */
function taxed(cost, deaths) {
  const all = symbols(cost); if (!deaths || !cost) return all;
  const i = all.findIndex(s => /^\d+$/.test(s)), sum = (i < 0 ? 0 : Number(all[i])) + deaths * 2, shown = String(Math.min(20, sum));   // höhere Symbole gibt es nicht
  return i < 0 ? [shown].concat(all) : all.map((s, n) => n === i ? shown : s);
}
const counterFile = (kind, dark) => kind === 'Poison' ? 'poison.png' : (kind === 'Tax' ? 'table_skull' : 'table_ct_' + kind.toLowerCase()) + (dark ? '_dark' : '') + '.svg';

/** Kürzeste eindeutige Namen wie PlayerShortLabels. */
function shorts(seats) {
  const all = seats.map(s => ({ slot: s.slot, name: s.name.trim() })), out = {};
  all.forEach(a => {
    let found = a.name ? null : String(a.slot);
    for (let n = 1; n <= Math.min(3, a.name.length) && !found; n++) { const cut = a.name.slice(0, n); if (all.every(o => o.slot === a.slot || o.name.slice(0, n).toLowerCase() !== cut.toLowerCase())) found = cut; }
    out[a.slot] = found || a.name.slice(0, 1) + a.slot;
  });
  return out;
}

/** Ein Spielerfeld. Bild und Rahmen bleiben stehen, nur was sich ändert, wird neu gesetzt: So flackert nichts. */
class Field {
  constructor(words) {
    this.words = words;
    this.art = el('bd-art'); this.front = el('bd-front'); this.delta = el('bd-delta digits'); this.frame = el('bd-turn');
    this.inner = el('bd-inner', null, [this.art, this.front, this.delta]); this.root = el('bd-field', null, [this.inner, this.frame]);
    this.key = ''; this.pictures = ''; this.failed = {}; this.icons = {}; this.base = null; this.sum = 0; this.timer = 0;
  }
  icon(file, size, css) {   // Symbole wiederverwenden, ein neues Bild wäre einen Moment leer
    const free = this.icons[file] && this.icons[file].length ? this.icons[file].pop() : null, img = free || el('', null, null, 'img');
    if (!free) { img.alt = ''; img.src = '../icons/' + file; }
    img.removeAttribute('style'); img.style.width = img.style.height = px(size);
    if (css) Object.keys(css).forEach(k => img.style.setProperty(k, css[k]));
    this.used.push([file, img]);
    return img;
  }
  /** Liegt ein Kartenbild auf dem Feld? */
  cards(s) { return [s.image, s.partner && s.partner.image].filter(i => cardUrl(i) && !this.failed[i.url]); }

  paint(s, o) {
    const key = JSON.stringify([s, o]);
    if (key === this.key) return;
    this.key = key; this.last = [s, o];
    const turned = o.turn % 180 !== 0, W = turned ? o.rect[3] : o.rect[2], D = turned ? o.rect[2] : o.rect[3], l = o.layout, c = o.colors, framed = o.framed, gone = !!s.out;
    Object.assign(this.root.style, { left: px(o.rect[0]), top: px(o.rect[1]), width: px(o.rect[2]), height: px(o.rect[3]), background: c.field });
    Object.assign(this.inner.style, { left: px((o.rect[2] - W) / 2), top: px((o.rect[3] - D) / 2), width: px(W), height: px(D), transform: 'rotate(' + o.turn + 'deg)', color: c.text });
    this.root.className = 'bd-field' + (o.current ? ' current' : '') + (o.quiet ? ' quiet' : '');
    this.picture(s, c, W, D, framed && !gone, o);
    this.used = [];
    const out = [];
    const poison = o.counters && o.counters.Poison || 0;
    if (!gone) {
      if (poison) this.sea(out, poison, W, D, framed, c.field, s.slot);
      if (s.name) out.push(el('bd-score digits', { top: px(l.middle - o.score * .337), 'font-size': px(o.score), opacity: o.resting ? .4 : null }, (o.life < 0 ? '−' : '') + Math.abs(o.life)));
      this.bar(out, s, o, W, D);
      if (o.framed && c.creditInk) this.credit(out, o, c, D);
    } else { const why = this.why(s, o); out.push(el('bd-dead', { 'padding-top': o.disc === 'top' ? px(o.reach) : null, 'padding-bottom': o.disc === 'belowMiddle' ? px(o.reach) : null }, el('', null, [this.icon('table_skull.svg', o.disc === 'top' || o.disc === 'belowMiddle' ? 110 : 130, { opacity: .85 }), el('', null, this.words('out')), why && el('bd-why', { color: why[1] }, why[0])]))); }
    this.header(out, s, o, gone);
    this.front.textContent = ''; out.forEach(e => this.front.appendChild(e));
    this.icons = {}; this.used.forEach(u => { (this.icons[u[0]] = this.icons[u[0]] || []).push(u[1]); });
    this.change(o, s, W);
  }

  /** Grund in der Reihenfolge der App (DeathReason.From): 0 Leben, dann 21 Schaden eines Commanders, dann Gift. Aufgegeben steht nicht im Stand: dann nichts. */
  why(s, o) {
    if (typeof s.life === 'number' && s.life <= 0) return [this.words('dead_life'), '#FFB08A'];
    const worst = x => Math.max.apply(null, x.damage), hit = o.dealt.reduce((most, x) => worst(x) >= 21 && (!most || worst(x) > worst(most)) ? x : most, null), poison = o.counters && o.counters.Poison || 0;
    return hit ? [this.words('dead_commander').replace('{n}', worst(hit)).replace('{by}', () => hit.name), bright(hit.color)] : poison >= 10 ? [this.words('dead_poison').replace('{n}', poison), '#B6F04A'] : null;
  }

  picture(s, c, W, D, framed, o) {
    const cards = framed ? this.cards(s) : [], key = cards.map(i => i.url).join('|');
    if (key !== this.pictures) {
      this.pictures = key; this.art.textContent = '';
      if (cards.length) {
        this.art.appendChild(el('bd-cards', null, cards.map(i => { const img = el('', null, null, 'img'); img.alt = ''; img.referrerPolicy = 'no-referrer'; img.onerror = () => { this.failed[i.url] = true; this.key = ''; o.again(); }; img.src = i.url; return img; })));
        this.dim = el('bd-dim'); this.edge = el('bd-edge'); this.art.appendChild(this.dim); this.art.appendChild(this.edge);
      }
    }
    if (cards.length) { this.dim.style.opacity = clamp(Number(s.dim) || 0, 0, 1); this.edge.style.boxShadow = '0 0 0 60px ' + c.field; }
  }

  /** Gift wie am Tisch, nur ruhig: Höhe, Farben und Wellenform aus FxGeometry.PoisonLevel und PoisonSeaHandler. Es liegt als eigene Fläche vor dem Kartenbild, das Bild selbst bleibt unverändert. */
  sea(out, poison, W, D, framed, field, slot) {
    const n = Math.min(10, poison), u = clamp(Math.min(W / 386, D / 193), .8, 2.2), tall = (16 + n * 14.8) * D / 193, high = (n <= 3 ? 2 : n <= 6 ? 2.8 : n <= 8 ? 3.7 : 4.7) * u, top = 12 * u, k = Math.max(1, Math.round(W / u * .034 / (2 * Math.PI))), phase = .8 + 1.7 * (slot - 1), points = [];
    for (let i = 0; i <= 96; i++) { const x = i / 96, a = x * 2 * Math.PI; points.push(Math.round(x * W * 10) / 10 + ' ' + Math.round((top + high * (.68 * Math.sin(k * a + phase) + .3 * Math.sin((2 * k + 1) * a - 1.4 * phase) + .16 * Math.sin((3 * k + 2) * a + 2.3 * phase))) * 10) / 10); }
    const line = 'M' + points.join('L'), fill = 'rgba(72,112,20,' + (framed ? .97 : .62 + .03 * n) + ')', glow = n <= 3 ? .1 : n <= 6 ? .18 : n <= 8 ? .3 : .45, picture = svg('svg', { viewBox: '0 0 ' + W + ' ' + (tall + top), width: W, height: tall + top }, [svg('path', { d: line + 'L' + W + ' ' + (tall + top) + 'L0 ' + (tall + top) + 'Z', fill }), svg('path', { d: line, fill: 'none', stroke: '#B6F04A', 'stroke-width': 9 * u, opacity: glow }), svg('path', { d: line, fill: 'none', stroke: '#B6F04A', 'stroke-width': 2.5 * u })]);
    out.push(el('bd-sea', { height: px(tall + top) }, [picture, el('', { top: px(top + 14 * u) })]));
    if (framed) ['left', 'right'].forEach(side => out.push(el('bd-band', { [side]: '0', background: field })));   // darauf bleiben Künstler und Rechteinhaber lesbar
  }

  /** Künstler und Rechteinhaber hochkant im Rand; die Scheibe verdeckt sie nie. */
  credit(out, o, c, D) {
    const names = this.cards(this.last[0]).map(i => i.artist), text = (names.length ? names.join(' / ') + ' · ' : '') + '™ & © Wizards of the Coast', far = Math.sqrt(sq(o.reach) - 16) + 6, corner = o.disc === 'corner' || o.disc === 'below';
    const room = left => { const cut = corner && o.discLeft === left ? Math.max(27, far) : 27; return o.disc === 'below' ? [27, D - 27 - cut] : [cut, D - 27 - cut]; }, a = room(true), b = room(false), fit = creditSides(text, a[1], b[1]);
    [[fit[0], a, ''], [fit[1], b, ' right']].forEach(x => { if (x[0]) out.push(el('bd-credit' + x[2], { top: px(x[1][0]), height: px(x[1][1]), 'font-size': px(fit[2]), color: c.creditInk }, x[0])); });
  }

  /** Krone, Name, Mana und Commander; liegt die Scheibe links oben, steht alles rechtsbündig neben ihr. */
  header(out, s, o, gone) {
    const l = o.layout, c = o.colors, crown = o.crowns && !gone, max = l.nameMax, end = o.disc === 'corner' && o.discLeft;
    const first = o.mana, second = o.mana2, all = first.concat(second), names = [s.commander, s.partner && s.partner.name].filter(Boolean).join(' + '), size = l.mana[0], step = size + l.mana[1], manaWide = all.length ? all.length * step + (first.length && second.length ? size * .5 : 0) : 0;
    const flat = o.disc === 'top' || o.disc === 'belowMiddle', room = Math.min(max - manaWide - 8, flat ? o.W / 2 - o.score * Math.max(2, String(o.life).length) * .26 - l.pad - l.buttons - manaWide - 30 : 1e9), named = !!names && room >= 170 && !gone, info = gone || !all.length && !named ? 0 : all.length ? size : 23;
    const line = l.nameFont * 1.48, cap = l.nameFont * .607, tall = cap + (info ? l.nameFont * .25 + info : 0), y = l.slim ? 4 : (l.button - tall) / 2;
    const block = el('bd-words', null, [
      el('bd-name', { 'max-width': px(max), 'font-size': px(l.nameFont), height: px(line), 'line-height': px(line), 'margin-top': px(y - l.nameFont * .493), color: gone ? IVORY : null }, s.name),
      info ? el('bd-info', { height: px(info), 'margin-top': px(l.nameFont * (.493 + .607 + .25) - line) }, all.map((m, i) => { const img = this.icon('mana_' + m + '.svg', size, { 'margin-right': px(l.mana[1] + (i === first.length - 1 && second.length ? size * .5 : 0)) }); img.onerror = () => { img.style.visibility = 'hidden'; }; return img; }).concat(named ? [el('', { 'max-width': px(room), 'margin-left': all.length ? '6px' : null, color: c.small }, names, 'span')] : [])) : null]);
    const mark = crown ? el('bd-crown', { width: px(l.button), height: px(l.button), 'margin-right': px(l.slim ? 0 : 10), background: o.crown ? GOLD : c.chip, 'border-color': o.crown ? GOLD : rgba(c.chipText, .55), opacity: o.resting ? .4 : null }, this.icon(o.crown || c.dark ? 'table_crown_dark.svg' : 'table_crown.svg', l.button * .676, { opacity: o.crown ? 1 : .75 })) : null;
    out.push(el('bd-header' + (l.slim ? ' slim' : '') + (end ? ' end' : ''), { [end ? 'right' : 'left']: px(l.pad), top: px(l.top) }, [mark, block]));
    if (o.mud >= 3 && !gone) out.push(el('bd-mud', { [o.discLeft ? 'right' : 'left']: px(l.pad), top: px(Math.min(l.scoreTop + 18, l.sideTop - 40)) }, this.words('mud')));
  }

  bar(out, s, o, W, D) {
    const l = o.layout, c = o.colors, b = o.bar, top = D - 20 - SIDE - o.lift, dim = o.resting ? .4 : null, x0 = l.pad + (o.disc === 'below' && o.discLeft ? o.inset : 0), x1 = W - l.pad - (o.disc === 'below' && !o.discLeft ? o.inset : 0);
    if (o.table) out.push(this.table(s, o, box(x0, top, b.table, SIDE, { opacity: dim, 'border-color': rgba(c.chipText, .35) }), b.table));
    if (!o.counters) return;
    const value = k => o.counters[k] || 0, read = k => k === 'Tax' ? (value('PartnerTax') || s.partner ? value('Tax') * 2 + '|' + value('PartnerTax') * 2 : value('Tax') ? '+' + value('Tax') * 2 : '0') : String(value(k));
    const main = o.main, toxic = main === 'Poison' && value('Poison') >= 8, dark = c.dark || toxic;
    const g = 21, margin = (SIDE - 38 - g) * .29, more = o.buttons.length < o.singles.length ? o.singles.length - o.buttons.length : 0, rest = o.order.filter(k => (!o.hidden[k] || value(k) > 0) && k !== main && o.buttons.indexOf(k) < 0).slice(0, Math.max(0, Math.floor((b.gather - 20 - (more ? 40 : 0) + 6) / 27)));
    out.push(el('bd-gather', box(x1 - b.gather, top, b.gather, SIDE, { background: toxic ? TOXIC : c.chip, color: toxic ? TOXIC_TEXT : c.chipText, opacity: dim }), [
      el('bd-main digits', { top: px(rest.length || more ? margin : 35) }, main ? [this.icon(counterFile(main, dark), 38, { 'margin-right': '10px' }), el('', null, read(main), 'b')] : []),
      el('bd-rest', { bottom: px(margin) }, rest.map(k => this.icon(counterFile(k, dark), g, { margin: '0 3px', opacity: .55 })).concat(more ? [el('bd-more', null, '+' + more, 'b')] : []))]));
    const right = b.above ? W - l.pad : x1 - b.gather - GAP, y = b.above ? top - GAP - SINGLE_HIGH : D - 20 - SINGLE_HIGH - o.lift;
    o.buttons.forEach((k, i) => { const text = k === 'Initiative' ? '' : read(k); out.push(el('bd-single digits', box(right - (o.buttons.length - i) * (SINGLE + GAP) + GAP, y, SINGLE, SINGLE_HIGH, { background: c.chip, color: c.chipText, 'font-size': px(text.length < 3 ? 36 : text.length < 5 ? 28 : 22) }), [this.icon(counterFile(k, c.dark), text ? 28 : 44), text ? el('', null, text, 'b') : null])); });
  }

  /** Kleiner Tisch mit dem Commander-Schaden; jede Ecke liegt, wo der Gegner sitzt. */
  table(s, o, css, width) {
    const w = width - 3, d = SIDE - 3, half = (w - 3) / 2, tall = (d - 3) / 2, others = o.others, worst = x => Math.max.apply(null, x.damage), danger = others.filter(x => !x.out).map(worst).reduce((a, v) => Math.max(a, v), 0);
    const cell = (at, x) => {
      const hot = x && !x.out && worst(x) >= 16, back = hot ? HOT : x.out ? FALLEN : x.color, ink = hot ? HOT_TEXT : inkOn(back), alone = !at, text = x.damage.join('|');
      let name = alone ? 24.5 : x.short.length > 1 ? 17.5 : 22.75, value = 1.75 * (alone ? 32 : x.damage.length > 1 ? (text.length > 4 ? 13 : 15) : text.length > 2 ? 20 : 25);
      const area = alone ? [0, 0, w, d] : [at.x * (half + 3), at.y * (tall + 3), at.w * half + (at.w - 1) * 3, at.h * tall + (at.h - 1) * 3];
      if (!alone) { const need = wide(x.short, name, TEXT) + name * .31 + Array.from(text).reduce((a, ch) => a + (ch === '|' ? .27 : .52), 0) * value, k = clamp((area[2] - 3) / need, .5, 1); name *= k; value *= k; }
      return el('bd-corner' + (alone ? ' alone' : ''), box(area[0], area[1], area[2], area[3], { background: back, color: ink }), [el('', { 'font-size': px(name), 'margin-right': alone ? null : px(7), opacity: x.out ? .6 : null }, alone ? x.name : x.short, 'span'), x.out ? this.icon('table_skull.svg', 33) : el('digits', { 'font-size': px(value), opacity: worst(x) ? null : .55 }, text, 'b')]);
    };
    if (o.players === 2) return el('bd-table', css, others.slice(0, 1).map(x => cell(null, x)));
    return el('bd-table', css, around(s.slot, o.players, o.turn).map(at => {
      const x = others.filter(v => v.slot === at.slot)[0];
      if (x) return cell(at, x);
      return at.slot !== s.slot ? null : el('bd-corner', box(at.x * (half + 3), at.y * (tall + 3), at.w * half + (at.w - 1) * 3, at.h * tall + (at.h - 1) * 3, { background: NIGHT, color: danger >= 16 ? SOFT_RED : rgba(MUTED, .55), 'font-size': '20px' }), danger >= 16 ? this.words('left', Math.max(0, 21 - danger)) : '•');
    }));
  }

  /** Kleine Einblendung neben der Zahl: Summe der letzten Änderungen, links verloren, rechts gewonnen. */
  change(o, s, W) {
    const before = this.life, l = o.layout; this.life = o.life;
    if (before === undefined || before === o.life || s.out || o.game !== this.game) { if (o.game !== this.game || s.out) { this.sum = 0; this.delta.className = 'bd-delta digits'; } this.game = o.game; return; }
    const step = o.life - before;
    this.sum = this.sum && (this.sum > 0) === (step > 0) ? this.sum + step : step;
    const text = (this.sum > 0 ? '+' : '−') + Math.abs(this.sum), em = .614 + (text.length - 1) * .52, right = W / 2 - o.score * Math.max(2, String(o.life).length) * .25 - NEAR, font = Math.max(24, Math.min(62, (right - 16) / em)), center = clamp(l.sign, 16 + font * em / 2, Math.max(16 + font * em / 2, right - font * em / 2));
    this.delta.textContent = text;
    Object.assign(this.delta.style, { color: this.sum > 0 ? GAIN : SOFT_RED, fontSize: px(font), top: px(l.signMiddle - .353 * font), width: px(font * em), left: px((this.sum > 0 ? W - center : center) - font * em / 2) });
    this.delta.className = 'bd-delta digits on';
    clearTimeout(this.timer); this.timer = setTimeout(() => { this.sum = 0; this.delta.className = 'bd-delta digits'; }, 1800);
  }
}

// ── Scheibe ─────────────────────────────────────────────────────────────
function svg(tag, props, kids) { const e = document.createElementNS(NS, tag); Object.keys(props || {}).forEach(k => { if (props[k] !== null && props[k] !== undefined) e.setAttribute(k, props[k]); }); (kids || []).forEach(k => { if (k) e.appendChild(k); }); return e; }
const at = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)].map(v => Math.round(v * 100) / 100).join(' ');
const words = (text, size, y, title, fill) => { const e = svg('text', { x: 0, y: y + size * (title ? .302 : .352), 'font-size': size, 'class': title ? 't' : 'b', fill }); e.textContent = text; return e; };
const clock = n => { const m = Math.floor(n / 60), two = v => ('0' + v).slice(-2); return m > 99 ? Math.floor(m / 60) + ':' + two(m % 60) + ':' + two(n % 60) : two(m) + ':' + two(n % 60); };

class Disc {
  constructor(words) {
    this.words = words; this.ring = svg('g'); this.beak = svg('g', { 'class': 'beak' }); this.coin = svg('g'); this.gap = svg('g', { 'class': 'beak' }); this.face = svg('g', { 'class': 'face' }); this.root = svg('svg', { 'class': 'bd-disc' }, [this.ring, this.beak, this.coin, this.gap, this.face]); this.angle = null; this.key = '';
  }
  paint(o) {
    const d = o.size, r = d / 2, k = d / 176, full = r + 11, key = JSON.stringify(o);
    if (key === this.key) return;
    this.key = key;
    this.root.setAttribute('viewBox', [-full, -full, 2 * full, 2 * full].join(' '));
    Object.assign(this.root.style, { left: px(o.x - full), top: px(o.y - full), width: px(2 * full), height: px(2 * full) });
    const inner = r * .46, outer = r - 1, coin = inner - 3.5, paused = o.phase === 'paused';
    this.ring.textContent = ''; this.ring.appendChild(svg('circle', { r: full, fill: NIGHT }));
    o.seats.forEach(s => {
      const span = sector(s.slot, o.players), a = span[0] + 1.6, b = span[0] + span[1] - 1.6, mid = span[0] + span[1] / 2, big = b - a > 180 ? 1 : 0, active = s.slot === o.turn && !s.out && !paused, fill = active ? GOLD : s.out ? FALLEN : s.color;
      this.ring.appendChild(svg('path', { fill, d: 'M' + at(outer, a) + 'A' + outer + ' ' + outer + ' 0 ' + big + ' 1 ' + at(outer, b) + 'L' + at(inner, b) + 'A' + inner + ' ' + inner + ' 0 ' + big + ' 0 ' + at(inner, a) + 'Z' }));
      const ink = inkOn(fill), points = s.points === null ? null : (s.points < 0 ? '−' : '') + Math.abs(s.points), chars = Array.from(s.name), short = chars.length > 10 ? chars.slice(0, 9).join('') + '…' : s.name, turn = o.turned ? facing(s.slot, o.players, o.long) : 0;
      this.ring.appendChild(svg('g', { transform: 'translate(' + at((inner + outer) / 2, mid) + ') rotate(' + turn + ')', opacity: s.out ? .7 : null }, points === null ? [words((chars[0] || '').toUpperCase(), d * .155, 0, true, ink)] : [words(short, d * .055, -d * .035, false, ink), words(points, d * .125 * (points.length > 3 ? .8 : 1), d * .055, true, ink)]));
    });
    if (o.storm > 0) { const size = Math.max(44, d * .2), far = (r + inner) / 2, side = o.players === 2 || o.long, text = String(o.storm), img = svg('image', { href: '../icons/table_ct_storm.svg', x: -size * .165, y: -size * .36, width: size * .33, height: size * .33 }); img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', '../icons/table_ct_storm.svg'); const turn = o.turned && o.turn ? facing(o.turn, o.players, o.long) : 0; this.ring.appendChild(svg('g', { transform: 'translate(' + (side ? far : 0) + ' ' + (side ? 0 : -far) + ') rotate(' + turn + ')' }, [svg('circle', { r: size / 2, fill: NIGHT, stroke: '#9CD0FF', 'stroke-width': 2 }), img, words(text, size * (text.length > 2 ? .36 : .46), size * .2, true, IVORY)])); }

    // Münze: Die Spitze zeigt auf den, der dran ist, und dreht sich im Uhrzeigersinn weiter
    const some = o.turn && !paused && o.seats.some(s => s.slot === o.turn), span = some ? sector(o.turn, o.players) : null, fill = paused ? GOLD : NIGHT, ink = paused ? INK : IVORY, tip = coin + 10.5 * k;
    const nose = (back, half, end, stroke) => svg('path', { d: 'M' + (coin - back * k) + ' ' + -half * k + 'L' + end + ' 0L' + (coin - back * k) + ' ' + half * k + 'Z', fill, stroke: stroke ? GOLD : null, 'stroke-width': stroke ? 3 : null, 'stroke-linejoin': 'round' });
    // Spitze und Öffnung im Rand sind zwei Teile: beide drehen gemeinsam, beim ersten Zeichnen, nach einer Pause und in neuer Größe ohne Übergang
    if (some) {
      const goal = span[0] + span[1] / 2, parts = [this.beak, this.gap], still = this.angle === null || !this.pointing || this.layout !== [d, o.players, o.turned].join();
      this.angle = still ? goal : this.angle + ((goal - this.angle) % 360 + 360) % 360;
      if (still) parts.forEach(e => { e.style.transition = 'none'; });
      parts.forEach(e => { e.style.transform = 'rotate(' + this.angle + 'deg)'; });
      if (still) { this.root.getBoundingClientRect(); getComputedStyle(this.beak).transform; getComputedStyle(this.gap).transform; parts.forEach(e => { e.style.transition = ''; }); }
    }
    this.pointing = !!some; this.layout = [d, o.players, o.turned].join();
    this.beak.textContent = ''; if (some) this.beak.appendChild(nose(4, 9.5, tip, true));
    this.coin.textContent = ''; this.coin.appendChild(svg('circle', { r: coin, fill, stroke: GOLD, 'stroke-width': 3 }));
    this.gap.textContent = ''; if (some) this.gap.appendChild(nose(5, 7.2, tip - 2.4, false));
    this.face.textContent = ''; this.time = null;
    const g = svg('g', { transform: 'rotate(' + (o.turned && some ? facing(o.turn, o.players, o.long) : 0) + ') scale(' + k + ')' }), round = o.round > 0, timed = o.clock !== null, low = round ? (timed ? 21.5 : 25.5) : 14;
    if (round && timed) { g.appendChild(words(this.words('round') + ' ' + o.round, 11.8, -19.5, false, ink)); this.time = words('', 22, 1.8, false, ink); g.appendChild(this.time); }
    else if (round) { g.appendChild(words(this.words('round'), 11.8, -20.5, false, ink)); g.appendChild(words(String(o.round), o.round > 99 ? 30 : 40, 3, true, ink)); }
    else if (timed) { this.time = words('', 22, 0, false, ink); g.appendChild(this.time); }
    if (paused) g.appendChild(svg('g', { transform: 'translate(0 ' + low + ')', fill: ink }, [svg('rect', { x: -5, y: -5, width: 3.4, height: 10, rx: 1 }), svg('rect', { x: 1.6, y: -5, width: 3.4, height: 10, rx: 1 })]));
    else if (o.day !== null) g.appendChild(svg('g', { transform: 'translate(0 ' + (round || timed ? low : 0) + ')' }, o.day ? [svg('circle', { r: 4, fill: GOLD })].concat([0, 45, 90, 135, 180, 225, 270, 315].map(a => svg('path', { d: 'M' + at(6, a) + 'L' + at(8, a), stroke: GOLD, 'stroke-width': 1.7, 'stroke-linecap': 'round' }))) : [svg('circle', { r: 6.2, fill: MOON }), svg('circle', { cx: 3.1, cy: -1.9, r: 5.3, fill })]));
    if (!round && !timed && o.day === null && !paused) [-1, 0, 1].forEach(i => g.appendChild(svg('circle', { cx: i * 16.6, r: 4.9, fill: GOLD })));
    this.face.appendChild(g);
  }
  tick(seconds) { if (!this.time) return; const text = clock(seconds); if (this.time.textContent !== text) { this.time.textContent = text; const size = text.length > 5 ? 17 : 22; this.time.setAttribute('font-size', size); this.time.setAttribute('y', 1.8 + size * .352); } }
}

// ── Brett ───────────────────────────────────────────────────────────────
/** @param say(key, value) Texte; @param guest(name) Name ohne Konto in der Sprache der Seite. */
export function gameBoard(say, guest) {
  const table = el('bd-table-top'), root = el('bd', null, table), disc = new Disc(say), banner = el('bd-win'), fields = {};
  let data = null, turned = false, started = 0, ticking = 0;
  table.appendChild(disc.root); table.appendChild(banner);
  const seconds = () => Math.max(0, Math.floor(Number(data.clock.seconds) || 0) + (data.clock.running && data.phase === 'playing' ? Math.floor((performance.now() - started) / 1000) : 0));

  function draw() {
    const w = root.clientWidth, d = root.clientHeight;
    if (!data || !w || !d) return;
    const k = Math.min(w, d) / SHORT, W = w / k, D = d / k, info = data.board || {}, seated = data.seats.slice(0, 4);
    let players = clamp(whole(info.players, 4) || seated.length, 2, 4);
    if (seated.some(s => slotsOf(players).indexOf(s.slot) < 0)) players = 4;
    const first = seated.filter(s => s.angle === 180 || s.angle === 90 || s.angle === 270 || s.angle === 0)[0], long = players === 4 && (first ? first.angle % 180 === 0 : info.tablet !== false && info.wide !== false), size = clamp(SHORT * .32, 220, 340), reach = size / 2 + 11 - SEAM / 2, won = data.phase === 'won', resting = data.phase === 'waiting', half = [(W - 2 * EDGE - SEAM) / 2, (D - 2 * EDGE - SEAM) / 2];
    Object.assign(table.style, { width: px(W), height: px(D), transform: 'scale(' + k + ')' });
    const names = shorts(seated.map(s => ({ slot: s.slot, name: guest(s.name) }))), shade = s => s.colors && isHex(s.colors.field) ? s.colors.field : null, color = s => isHex(s.color) ? s.color : shade(s) || SEATS[slotsOf(players).indexOf(s.slot) % 4], list = [];
    slotsOf(players).forEach(slot => {
      const s = seated.filter(x => x.slot === slot)[0], f = fields[slot] || (fields[slot] = new Field(say)), p = place(slot, players), rect = [EDGE + p[0] * (half[0] + SEAM), EDGE + p[1] * (half[1] + SEAM), p[2] * half[0] + (p[2] - 1) * SEAM, half[1]];
      if (f.root.parentNode !== table) table.insertBefore(f.root, disc.root);
      f.root.style.display = '';
      if (!s) { f.key = ''; f.pictures = ''; f.life = undefined; f.art.textContent = f.front.textContent = ''; Object.assign(f.root.style, { left: px(rect[0]), top: px(rect[1]), width: px(rect[2]), height: px(rect[3]), background: '#151C31' }); f.root.className = 'bd-field'; return; }
      const turn = turned ? facing(slot, players, long) : 0, full = p[2] === 2, high = slot <= 2 && p[1] === 0, sideways = turn % 180 !== 0, readW = sideways ? rect[3] : rect[2], depth = sideways ? rect[2] : rect[3];
      const place4 = full ? (turn === 0 && high ? 'belowMiddle' : 'top') : turn === 0 && high ? 'below' : 'corner', leftHalf = slot % 2 === 1, discLeft = full ? false : turn === 90 ? !high : turn === -90 ? high : turn === 180 ? leftHalf : !leftHalf;
      const field = shade(s) || color(s), given = s.colors || {}, own = isHex(given.chip), chipText = isHex(given.chipText) ? given.chipText : IVORY;
      const cards = f.cards(s), framed = cards.length > 0, chipHex = own ? given.chip : framed ? field : '#050812', alpha = !own ? (framed ? .86 : .42) : typeof given.alpha === 'number' ? clamp(given.alpha, 0, 1) : 1, text = isHex(given.text) ? given.text : framed ? IVORY : inkOn(field), under = framed ? [.2, .2, .2] : channels(field), seen = light(channels(chipHex).map((v, i) => v * alpha + under[i] * (1 - alpha)));
      const colors = { field, text, small: isHex(given.small) ? given.small : text, chip: rgba(chipHex, alpha), chipText, dark: ratio(seen, 0) > ratio(seen, 1), creditInk: inkOn(field) };
      const hasCounters = !!s.counters || Array.isArray(s.order) && s.order.length > 0, counters = {}, order = [], hidden = {};
      KINDS.concat('PartnerTax').forEach(kind => { const n = s.counters ? Math.max(0, whole(s.counters[kind], 9999)) : 0; if (n) counters[kind] = n; });
      if (data.storm > 0) counters.Storm = whole(data.storm, 9999);
      (Array.isArray(s.order) ? s.order : []).forEach(e => { const kind = String(e).replace(/^-/, ''); if (KINDS.indexOf(kind) < 0 || order.indexOf(kind) >= 0) return; order.push(kind); if (String(e)[0] === '-') hidden[kind] = true; });
      KINDS.forEach(kind => { if (order.indexOf(kind) < 0) order.push(kind); });
      const main = !hidden.Poison || counters.Poison ? 'Poison' : order.filter(kind => !hidden[kind] && kind !== 'Initiative')[0] || null, alone = kind => kind !== 'Poison' && kind !== 'Storm' && kind !== main && (counters[kind] || kind === 'Tax' && counters.PartnerTax);
      const singles = (Array.isArray(s.bar) ? s.bar.filter((kind, i, all) => KINDS.indexOf(kind) >= 0 && all.indexOf(kind) === i) : []).filter(alone); order.forEach(kind => { if (alone(kind) && singles.indexOf(kind) < 0) singles.push(kind); });
      const others = seated.filter(x => x.slot !== slot).map(x => { const dealt = s.damage && s.damage[x.slot]; return { slot: x.slot, name: guest(x.name), short: names[x.slot], color: color(x), out: !!x.out, damage: (Array.isArray(dealt) && dealt.length ? dealt : [0]).slice(0, 2).map(v => Math.max(0, whole(v, 999))) }; });
      const hasTable = !!s.damage && others.length > 0, pad = framed ? 26.2 : 20, away = Math.max(0, reach + 12 - pad), tight = readW - 2 * pad - away < 2 * 184 + GAP, inset = place4 === 'below' && !tight ? away : 0, lift = place4 === 'below' && tight ? reach - 10 : 0, life = whole(s.life, 9999), bar = barFor(readW - 2 * pad, hasTable, hasCounters ? singles.length : 0, depth, inset, framed);
      const mana = taxed(s.mana, counters.Tax), mana2 = taxed(s.partner && s.partner.mana, counters.PartnerTax);
      const layout = measure({ W: readW, D: depth, reach, inset, lift, disc: place4, name: guest(s.name), crown: !!data.crowns || data.crown > 0, bar, singles: singles.length > 0, digits: String(life).length, mana: mana.length + mana2.length, framed });
      const points = s.points === undefined || s.points === null ? null : whole(s.points, 9999);
      list.push({ slot, f, s: Object.assign({}, s, { name: guest(s.name) }), points, color: color(s), o: { W: readW, rect, turn, disc: place4, discLeft, inset, lift, reach, players, layout, bar, colors, framed, life, others, dealt: s.damage ? others : [], table: hasTable, counters: hasCounters ? counters : null, order, hidden, main, mana, mana2, singles, buttons: singles.slice(0, bar.room), crowns: !!data.crowns || data.crown > 0, crown: data.crown === slot, mud: Number(s.mud) || 0, resting, game: data.game || '',
        current: won ? data.winner === slot : data.phase !== 'paused' && data.turn === slot && !s.out, quiet: won && data.winner > 0 && data.winner !== slot, again: draw }, digits: Math.max(2, String(life).length), single: singles.length > 0 && !bar.above });
    });
    // Gleich viele Ziffern sind auf gleich großen Feldern gleich groß, wie am Tisch; dort liegen sich die Felder genau gegenüber
    list.forEach(a => { a.o.score = turned ? a.o.layout.score : list.filter(b => b.digits === a.digits && b.o.rect[2] === a.o.rect[2]).reduce((least, b) => Math.min(least, b.single && !a.single ? 1e9 : b.o.layout.score), a.o.layout.score); });
    list.forEach(a => a.f.paint(a.s, a.o));
    Object.keys(fields).forEach(slot => { if (slotsOf(players).indexOf(Number(slot)) < 0) fields[slot].root.style.display = 'none'; });
    const hasClock = data.clock && data.clock.seconds >= 0;
    disc.paint({ x: W / 2, y: D / 2, size, players, long, turned, phase: data.phase, turn: won ? 0 : whole(data.turn, 4), round: whole(data.round, 999), storm: whole(data.storm, 999), day: typeof data.day === 'boolean' ? data.day : null, clock: hasClock ? 1 : null, seats: list.map(a => ({ slot: a.slot, name: a.s.name, color: a.color, out: !!a.s.out, points: a.points })) });
    if (hasClock) disc.tick(seconds());
    const winner = won ? list.filter(a => a.slot === data.winner)[0] : null, news = won ? (winner ? say('wins', winner.s.name) : say('over')) : resting ? say('soon') : '';
    if (banner.textContent !== news) banner.textContent = news;
    banner.className = 'bd-win' + (news ? ' on' : '') + (resting ? ' calm' : '');
    banner.style.top = px(D / 2);
    root.className = 'bd' + (data.phase === 'paused' ? ' paused' : '');
  }
  const onSize = () => draw();
  window.addEventListener('resize', onSize);
  ticking = setInterval(() => { if (data && data.clock) disc.tick(seconds()); }, 500);
  return { root, show(next, how) { const fresh = !data || JSON.stringify(next.clock) !== JSON.stringify(data.clock); data = next; turned = how; if (fresh) started = performance.now(); draw(); }, stop() { clearInterval(ticking); window.removeEventListener('resize', onSize); } };
}
