// Farben eines Spielerfelds, genau wie in der App gerechnet (ColorContrast, OkColor, PlayerColors, CardPalette, ColorDraft).
// Wer hier etwas ändert, ändert es zuerst dort. Farben sind [r, g, b] von 0 bis 1, null = Standard.
export const PARTS = ['field', 'text', 'chip', 'chipText'];
export const hex = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
export const rgb = text => typeof text === 'string' && /^#[0-9a-f]{6}$/i.test(text) ? [1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16) / 255) : null;
export const IVORY = rgb('#F8F1DF'), INK = rgb('#1A1405'), BLACK = [0, 0, 0], WHITE = [1, 1, 1];
export const SEATS = ['#5E1A2B', '#173C70', '#14503A', '#432A73'].map(rgb);
const WIDGET = { color: rgb('#050812'), alpha: 0x6B / 255 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ── Kontrast ────────────────────────────────────────────────────────────
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export const luminance = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
export function ratio(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
export const mix = (under, over, alpha) => under.map((u, i) => u + (over[i] - u) * clamp(alpha, 0, 1));
export const best = (ground, light, dark) => ratio(ground, light) >= ratio(ground, dark) ? light : dark;

// ── Farbe nach Helligkeit, Buntheit und Farbton (OKLCH) ─────────────────
export function ok(c) {
  const [r, g, b] = c.map(lin);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const x = 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, y = .0259040371 * l + .7827717662 * m - .8086757660 * s, h = Math.atan2(y, x) * 180 / Math.PI;
  return { L: .2104542553 * l + .7936177850 * m - .0040720468 * s, C: Math.sqrt(x * x + y * y), H: h < 0 ? h + 360 : h };
}
function raw({ L, H }, chroma) {
  const x = chroma * Math.cos(H * Math.PI / 180), y = chroma * Math.sin(H * Math.PI / 180);
  const l = (L + .3963377774 * x + .2158037573 * y) ** 3, m = (L - .1055613458 * x - .0638541728 * y) ** 3, s = (L - .0894841775 * x - 1.2914855480 * y) ** 3;
  const out = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s];
  if (out.some(v => v < -.0005 || v > 1.0005)) return null;
  return out.map(v => { v = clamp(v, 0, 1); return v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055; });
}
/** Was der Bildschirm so bunt nicht kann, wird bei gleicher Helligkeit und gleichem Farbton blasser. */
export function toRgb(o) {
  const exact = raw(o, o.C);
  if (exact) return exact;
  let low = 0, high = o.C;
  for (let i = 0; i < 18; i++) { const mid = (low + high) / 2; if (raw(o, mid)) low = mid; else high = mid; }
  return raw(o, low) ?? Array(3).fill(clamp(o.L, 0, 1));
}
export function distance(a, b) {
  const p = ok(a), q = ok(b), at = (o, f) => o.C * f(o.H * Math.PI / 180);
  return Math.sqrt((p.L - q.L) ** 2 + (at(p, Math.cos) - at(q, Math.cos)) ** 2 + (at(p, Math.sin) - at(q, Math.sin)) ** 2);
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

// ── Was am Tisch wirklich zu sehen ist ──────────────────────────────────
export const TRUE_COLOR = .12;
const ON_CARD = 3.5, ON_FIELD = 3, SMALL = 4.5, MIN_CARD = 4.5, EXTRA_DIM = .22;

/** Dunkelste und hellste Stellen eines Bilds, ohne Ausreißer. */
export function toneOf(pixels) {
  if (!pixels.length) return { dark: BLACK, light: WHITE };
  const sorted = pixels.map((p, i) => ({ p, i, l: luminance(p) })).sort((a, b) => a.l - b.l || a.i - b.i);
  return { dark: sorted[Math.trunc(sorted.length * .02)].p, light: sorted[Math.min(sorted.length - 1, Math.trunc(sorted.length * .98))].p };
}
export const joinTones = (a, b) => ({ dark: luminance(a.dark) <= luminance(b.dark) ? a.dark : b.dark, light: luminance(a.light) >= luminance(b.light) ? a.light : b.light });
export const under = (tone, dim) => [mix(tone.dark, BLACK, dim), mix(tone.light, BLACK, dim)];
const worst = (color, grounds) => Math.min(...grounds.map(g => ratio(color, g)));
const faded = (wish, shown) => wish.C > .03 && ok(shown).C < Math.min(.11, wish.C * .6);

function strongest(grounds, before) {
  const ink = [.045, .06, .1], color = worst(WHITE, grounds) >= worst(ink, grounds) ? WHITE : ink;
  return { color, shift: ok(color).L >= before ? 'Lighter' : 'Darker' };
}
/** Dieselbe Farbe, nur so viel heller oder dunkler, bis sie auf allen Untergründen lesbar ist. */
export function readable(wish, grounds, contrast) {
  if (worst(wish, grounds) >= contrast) return { color: wish, shift: null };
  contrast += .4;
  const start = ok(wish);
  if (start.C < .035) return strongest(grounds, start.L);
  let up = null, down = null;
  for (let step = 1; step <= 100 && (!up || !down); step++) {
    const change = step / 100;
    if (!up && start.L + change <= 1) { const c = toRgb({ ...start, L: start.L + change }); if (worst(c, grounds) >= contrast) up = { color: c, change }; }
    if (!down && start.L - change >= 0) { const c = toRgb({ ...start, L: start.L - change }); if (worst(c, grounds) >= contrast) down = { color: c, change }; }
  }
  const lighter = up && { color: up.color, shift: 'Lighter' }, darker = down && { color: down.color, shift: 'Darker' };
  if (up && down) {
    const pale = faded(start, up.color), dull = faded(start, down.color);
    return pale !== dull ? (pale ? darker : lighter) : up.change <= down.change ? lighter : darker;
  }
  return lighter ?? darker ?? strongest(grounds, start.L);
}
function plainFloor(tone) {
  for (let percent = 0; percent < 100; percent++) if (ratio(mix(tone.light, BLACK, percent / 100), IVORY) >= MIN_CARD) return percent / 100;
  return 1;
}
function floorFor(wish, tone, floor) {
  const start = ok(wish);
  if (start.C >= .035) for (let step = 0; step <= 6; step++) { const dim = Math.min(1, floor + step * TRUE_COLOR / 6); if (worst(wish, under(tone, dim)) >= ON_CARD) return dim; }
  for (let dim = floor; dim <= Math.min(.9, floor + EXTRA_DIM); dim += .02) if (!faded(start, readable(wish, under(tone, dim), ON_CARD).color)) return dim;
  return Math.min(.9, floor + EXTRA_DIM);
}

/**
 * @param colors { field, text, chip, chipText } als Hex oder null
 * @param dim eingestellte Abdunklung @param tone Helligkeit des gezeigten Kartenbilds, null = keines @param seat Farbe des Platzes
 */
export function seen(colors, dim, tone, seat = SEATS[0], light = IVORY, dark = INK, widget = WIDGET) {
  const field = rgb(colors.field) ?? seat, own = rgb(colors.text);
  const plain = tone ? plainFloor(tone) : 0, floor = tone && own ? floorFor(own, tone, plain) : plain, used = clamp(Number.isFinite(dim) ? dim : 0, floor, 1);
  const grounds = tone ? under(tone, used) : [field];
  const simple = (g, card) => card || worst(light, g) >= worst(dark, g) ? light : dark;
  const text = own ? readable(own, grounds, tone ? ON_CARD : ON_FIELD) : { color: simple(grounds, !!tone), shift: null };
  const small = own ? readable(own, grounds, SMALL).color : text.color;
  const picked = rgb(colors.chip), area = picked ? { color: picked, alpha: 1 } : tone ? { color: field, alpha: .86 } : widget;
  const chipGrounds = grounds.map(g => mix(g, area.color, area.alpha)), chipSeen = mix(chipGrounds[0], chipGrounds.at(-1), .5);
  const wish = rgb(colors.chipText) ?? own;
  const chipText = wish ? readable(wish, chipGrounds, ON_FIELD) : { color: simple(chipGrounds, false), shift: null };
  return { field, text: text.color, small, chip: area, chipSeen, chipText: chipText.color, dim: used, dimFloor: floor, textShift: text.shift, chipTextShift: chipText.shift, needsDim: floor > plain };
}
/** Die vier Farbpunkte, wie sie erscheinen. */
export const shownPart = (s, part) => part === 'chip' ? s.chipSeen : s[part];

// ── Passend zum Commander ───────────────────────────────────────────────
export const TOO_CLOSE = .09;
const CONTRAST = 4.5, BINS = 36;

function readTones(cards) {
  const sum = Array(BINS).fill(0), each = [];
  for (const pixels of cards.filter(p => p.length)) {
    const bins = Array(BINS).fill(0);
    let colored = 0;
    for (const c of pixels.map(ok)) {
      if (c.C < .045 || c.L < .16 || c.L > .96) continue;
      colored++;
      bins[Math.trunc(c.H / 360 * BINS) % BINS] += c.C * c.C;
    }
    if (colored < pixels.length * .06) continue;
    const total = bins.reduce((a, b) => a + b, 0), smooth = bins.map((_, i) => (bins[(i + BINS - 1) % BINS] + 2 * bins[i] + bins[(i + 1) % BINS]) / 4 / total);
    each.push(smooth);
    smooth.forEach((v, i) => { sum[i] += v; });
  }
  if (!each.length) return null;
  const strongestHue = (bins, allowed) => {
    let top = -1;
    for (let i = 0; i < BINS; i++) if (allowed((i + .5) * 360 / BINS) && (top < 0 || bins[i] > bins[top])) top = i;
    return top < 0 || bins[top] <= 0 ? null : { hue: (top + .5) * 360 / BINS, weight: bins[top] };
  };
  const first = strongestHue(sum, () => true).hue, at = Math.trunc(first / 360 * BINS) % BINS, far = h => hueGap(h, first) >= 45;
  const source = each.length > 1 ? each.reduce((a, b) => b[at] < a[at] ? b : a) : sum;
  const second = strongestHue(source, far) ?? strongestHue(sum, far);
  return { first, second: second && second.weight > .02 ? second.hue : (first + 60) % 360, strength: 1 };
}
function manaTones(mana) {
  const hues = [...new Set([...(mana ?? '').toUpperCase()].filter(c => 'WUBRG'.includes(c)))].map(c => ({ W: 88, U: 250, B: 312, R: 28, G: 148 })[c]);
  return !hues.length ? { first: 255, second: 75, strength: .3 } : hues.length === 1 ? { first: hues[0], second: (hues[0] + 60) % 360, strength: .75 } : { first: hues[0], second: hues[1], strength: .75 };
}

/** Drei fertige Vorschläge. @param cards Bildpunkte je Commander */
export function suggest(cards, mana, tone, dim) {
  const t = readTones(cards) ?? manaTones(mana), k = t.strength, c = (L, C, H) => ({ L, C: C * k, H });
  return [
    ['Vivid', c(.42, .135, t.first), c(.87, .12, t.second), c(.25, .065, t.first), c(.90, .075, t.first)],
    ['Calm', c(.37, .045, t.first), c(.93, .030, t.second), c(.52, .055, t.first), c(.97, .012, t.first)],
    ['Dark', c(.21, .050, t.first), c(.81, .130, t.first), c(.35, .085, t.second), c(.92, .060, t.second)],
  ].map(([mood, field, text, chip, chipText]) => {
    const ground = toRgb(field), shown = tone ? seen({ field: hex(ground) }, dim, tone, ground, IVORY, IVORY, { color: BLACK, alpha: 0 }) : null;
    const grounds = tone ? [ground, ...under(tone, Math.min(1, Math.max(shown.dim, shown.dimFloor + TRUE_COLOR)))] : [ground];
    const words = readable(readable(toRgb(text), grounds, tone ? ON_CARD + .05 : CONTRAST).color, [ground], CONTRAST).color;
    let plate = toRgb(chip);
    if (distance(plate, ground) < .1) plate = toRgb({ ...chip, L: ok(ground).L - .16 });
    const exact = { field: ground, text: words, chip: plate, chipText: readable(toRgb(chipText), [plate], CONTRAST).color };   // ungerundet, wie die App weiterrechnet
    return { mood, exact, ...Object.fromEntries(PARTS.map(p => [p, hex(exact[p])])) };
  });
}

/** Farben für einen einzelnen Teil: zuerst passend zum Bild, alle gut zu lesen und klar verschieden. */
export function choices(part, shown, palettes, tone, dim, floor) {
  const hues = [85, 28, 150, 255, 310, 200, 350], wheel = (L, C) => hues.map(H => toRgb({ L, C, H })), one = (L, C, H) => toRgb({ L, C, H }), from = key => palettes.map(p => p.exact[key]);
  const behind = tone ? under(tone, Math.min(1, Math.max(dim, floor + TRUE_COLOR))) : [shown.field];
  let contrast = 4.5;
  const [wanted, fits] = {
    field: [[...from('field'), ...wheel(.42, .11), one(.36, .03, 262)], () => true],
    text: [[...from('text'), WHITE, ...wheel(.86, .10), ...wheel(.925, .08), ...wheel(.32, .09), ...wheel(.22, .07), one(.16, .02, 262)], c => behind.every(b => ratio(c, b) >= (tone ? ON_CARD + .01 : ON_FIELD))],
    chip: [[...from('chip'), ...wheel(.30, .07), one(.95, .02, 90)], c => distance(c, shown.field) >= .08],
    chipText: [[...from('chipText'), WHITE, ...wheel(.88, .09), ...wheel(.32, .09), ...wheel(.22, .07), one(.16, .02, 262)], c => ratio(c, shown.chipSeen) >= contrast],
  }[part];
  const found = [];
  for (const apart of [.07, .05]) {
    for (const c of wanted) {
      if (found.length >= (apart < .07 ? 5 : 7)) break;
      if (fits(c) && found.every(f => distance(f, c) >= apart)) found.push(c);
    }
    contrast = 3.3;
  }
  return found;
}

/** Wort für die Farbe: [Name, Schattierung oder null]. */
export function colorName(c) {
  const o = ok(c);
  if (o.C < .03) return o.L > .93 ? ['White', null] : o.L < .2 ? ['Black', null] : ['Grey', o.L > .72 ? 'Light' : o.L < .4 ? 'Dark' : null];
  const name = o.H < 12 ? 'Pink' : o.H < 42 ? 'Red' : o.H < 75 ? 'Orange' : o.H < 112 ? 'Yellow' : o.H < 165 ? 'Green' : o.H < 222 ? 'Teal' : o.H < 285 ? 'Blue' : o.H < 325 ? 'Violet' : 'Pink';
  return [name, o.L > .78 ? 'Light' : o.L < .4 ? 'Dark' : null];
}

// ── Farbwähler: Farbton, Sättigung, Helligkeit ──────────────────────────
export function hsv([r, g, b]) {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d % 6 + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max ? d / max : 0, v: max };
}
export function fromHsv({ h, s, v }) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5), f(3), f(1)];
}

/** Farben ausprobieren: jeder Schritt lässt sich zurücknehmen, gespeichert wird nur Geändertes. */
export class ColorDraft {
  constructor(saved) { this.saved = saved; this.now = saved; this.before = []; }
  get changes() { return PARTS.filter(p => this.now[p] !== this.saved[p]); }
  set(next) { if (PARTS.every(p => next[p] === this.now[p])) return; this.before.push(this.now); this.now = next; }
  undo() { if (this.before.length) this.now = this.before.pop(); }
  /** Anderswo geändert: Unberührtes folgt, Ausprobiertes bleibt. */
  rebase(stored) {
    const move = set => Object.fromEntries(PARTS.map(p => [p, set[p] === this.saved[p] ? stored[p] : set[p]]));
    this.before = this.before.map(move); this.now = move(this.now); this.saved = stored;
  }
}
