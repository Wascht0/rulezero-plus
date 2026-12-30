// Wer ist wer: Leute ohne Konto heißen am Server alle „Mitspieler“. Hier bekommen sie überall dieselben Nummern (nach Platz) und die Farbe vom Tisch.
const SEATS = ['#5E1A2B', '#173C70', '#14503A', '#432A73'], GUEST = /^Mitspieler(?: \d+)?$/;
export const isGuest = name => GUEST.test(name ?? '');

/** Zwei oder mehr ohne Konto: „Mitspieler 1“, „Mitspieler 2“ … Zwei echte Gleichnamige: der zweite bekommt „ (2)“. */
export function tellApart(list) {
  const guests = list.filter(p => isGuest(p.name)), order = [...list].sort((a, b) => a.slot - b.slot), seen = new Map(), names = new Map();
  let n = 0;
  for (const p of order) {
    if (isGuest(p.name)) { names.set(p, guests.length > 1 ? `Mitspieler ${++n}` : 'Mitspieler'); continue; }
    const again = (seen.get(p.name) ?? 0) + 1; seen.set(p.name, again); names.set(p, again > 1 ? `${p.name} (${again})` : p.name);
  }
  return list.map(p => names.get(p) === p.name ? p : { ...p, name: names.get(p) });
}
/** Jede Antwort läuft hier durch: Überall, wo Leute mit Platz stehen, sind sie unterscheidbar. */
export function sorted(answer) {
  if (Array.isArray(answer)) { const list = answer.map(sorted); return list.length > 1 && list.every(p => p && typeof p === 'object' && typeof p.name === 'string' && Number.isInteger(p.slot)) ? tellApart(list) : list; }
  if (!answer || typeof answer !== 'object') return answer;
  return Object.fromEntries(Object.entries(answer).map(([k, v]) => [k, v && typeof v === 'object' ? sorted(v) : v]));
}

/** Leuchtende Fassung einer Tischfarbe: gleicher Farbton, auf dem dunklen Grund gut zu lesen. */
function glow(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), hi = Math.max(...c), lo = Math.min(...c), d = hi - lo, l = (hi + lo) / 2;
  if (d < .06) return { hue: null, css: '#dfe4f0' };
  const h = (hi === c[0] ? (c[1] - c[2]) / d : hi === c[1] ? 2 + (c[2] - c[0]) / d : 4 + (c[0] - c[1]) / d) * 60, hue = (h + 360) % 360;
  return { hue, css: `hsl(${Math.round(hue)} ${Math.round(Math.max(62, Math.min(90, 100 * d / (1 - Math.abs(2 * l - 1)))))}% ${hue > 200 && hue < 290 ? 74 : 66}%)` };
}
/** Platz → Farbe wie am Tisch. Zwei fast gleiche Farben: der Spätere nimmt eine freie Platzfarbe. */
export function tones(players) {
  const map = new Map(), used = [], near = hue => used.some(u => hue === null ? u === null : u !== null && Math.min(Math.abs(u - hue), 360 - Math.abs(u - hue)) < 24);
  for (const p of [...players].sort((a, b) => a.slot - b.slot)) {
    const own = SEATS[(p.slot - 1) % 4], wish = [/^#[0-9a-f]{6}$/i.test(p.color ?? '') ? p.color : own, own, ...SEATS].map(glow);
    const pick = wish.find(g => !near(g.hue)) ?? wish[0];
    used.push(pick.hue); map.set(p.slot, pick.css);
  }
  return map;
}
