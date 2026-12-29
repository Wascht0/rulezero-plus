// Kartensuche direkt bei Scryfall, wie ScryfallService der App: beliebte zuerst, dann nach Namensnähe, höchstens 20.
const SEARCH = 'https://api.scryfall.com/cards/search';

function score(name, q) {
  const n = name.toLowerCase(), wanted = q.toLowerCase();
  if (n === wanted) return 0;
  if (n.startsWith(wanted)) return 1;
  return n.split(/[ ,-]+/).some(w => w.startsWith(wanted)) ? 2 : 3;
}
export const rank = (cards, q) => cards.map((card, i) => ({ card, i, s: score(card.name, q) })).sort((a, b) => a.s - b.s || a.i - b.i).map(x => x.card);

const https = (url, host) => typeof url === 'string' && url.startsWith(`https://${host}/`) ? url : null;
function read(card) {
  const face = card.card_faces?.[0] ?? {}, own = card.image_uris ?? face.image_uris ?? {};
  return {
    id: card.id, name: card.name, mana: card.mana_cost || face.mana_cost || '', type: card.type_line ?? face.type_line ?? '', text: card.oracle_text ?? face.oracle_text ?? '',
    strength: (card.power ?? face.power) != null && (card.toughness ?? face.toughness) != null ? `${card.power ?? face.power} / ${card.toughness ?? face.toughness}` : '',
    art: https(own.art_crop, 'cards.scryfall.io'), full: https(own.normal, 'cards.scryfall.io'), artist: card.artist ?? face.artist ?? '',
  };
}

let running = null, last = 0;
/** @returns Karten; [] = nichts gefunden; wirft bei fehlendem Netz. Eine neue Suche bricht die alte ab. */
export async function search(query) {
  running?.abort();
  const mine = running = new AbortController(), wait = last + 120 - Date.now();
  if (wait > 0) await new Promise(done => setTimeout(done, wait));
  mine.signal.throwIfAborted();
  last = Date.now();
  const stop = setTimeout(() => mine.abort(), 12000);
  try {
    const response = await fetch(`${SEARCH}?q=${encodeURIComponent(query)}&order=edhrec&page=1`, { signal: mine.signal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { accept: 'application/json' } });
    if (response.status === 404 || response.status === 400) return [];
    if (!response.ok) throw new Error('scryfall ' + response.status);
    const found = await response.json();
    return rank((found.data ?? []).filter(c => typeof c?.name === 'string'), query).slice(0, 20).map(read);
  } finally { clearTimeout(stop); }
}
