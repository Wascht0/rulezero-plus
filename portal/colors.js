// Dieselbe Rechnung wie in der App: Eine gewählte Schrift wird nur so viel heller oder dunkler, bis man sie lesen kann.
export const STANDARD = { field: '#5E1A2B', text: '#F8F1DF', chip: '#3A101B' };
const MIN = 3;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const luminance = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
const ratio = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

export const isColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

function readable(wish, ground) {
  const w = rgb(wish), g = rgb(ground), end = ratio(g, [1, 1, 1]) >= ratio(g, [0, 0, 0]) ? 1 : 0;
  for (let step = 0; step <= 20; step++) {
    const c = w.map(v => v + (end - v) * step / 20);
    if (ratio(c, g) >= MIN) return { color: step ? hex(c) : wish, shift: step ? (end ? 'lighter' : 'darker') : null };
  }
  return { color: end ? '#FFFFFF' : '#000000', shift: end ? 'lighter' : 'darker' };
}

const plain = ground => ratio(rgb(STANDARD.text), rgb(ground)) >= ratio(rgb('#0A0F1E'), rgb(ground)) ? STANDARD.text : '#0A0F1E';

/** Was am Tisch wirklich zu sehen ist. null = Standard. */
export function shown({ field, text, chip, chipText }) {
  const f = isColor(field) ? field : STANDARD.field;
  const c = isColor(chip) ? chip : hex(rgb(f).map(v => v * .55));
  const t = isColor(text) ? readable(text, f) : { color: plain(f), shift: null };
  const wish = isColor(chipText) ? chipText : isColor(text) ? text : null;
  const n = wish ? readable(wish, c) : { color: plain(c), shift: null };
  return { field: f, text: t.color, chip: c, chipText: n.color, textShift: t.shift, chipShift: n.shift };
}
