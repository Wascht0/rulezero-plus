// Bilder: das in der App gewählte Kartenbild (Scryfall), sonst eines unserer eigenen.
// Kartenbilder nur beschneiden und schwarz abdunkeln, nie einfärben, verzerren oder weichzeichnen; der Künstler steht in derselben Ansicht.
import { h } from './dom.js';
import { t } from './text.js';

// Eigene Bilder und wo darin das Gesicht sitzt (Anteil von Breite und Höhe)
const OWN = [[.487, .165], [.508, .135], [.505, .235], [.5, .135]];
const SAMPLE = ['Hüterin der Sterne', 'Der graue Arzt', 'Stimme des Waldes', 'Sonnenwächter'];
const CARD = /^https:\/\/cards\.scryfall\.io\/art_crop\/(front|back)\/[0-9a-f]\/[0-9a-f]\/([0-9a-f-]{36})\.(?:jpg|png|webp)(?:\?\d+)?$/i;

/** Dieselbe Person und derselbe Commander bekommen immer dasselbe Bild. */
export function ownFor(name) {
  const known = SAMPLE.indexOf(name);
  if (known >= 0) return known;
  let sum = 7;
  for (const c of name ?? '') sum = (sum * 31 + c.codePointAt(0)) >>> 0;
  return sum % OWN.length;
}

/**
 * Bildfläche, füllt ihren Kasten.
 * @param card { url, artist, card } vom Server oder null
 * @param own Nummer des eigenen Bilds, sonst richtet es sich nach name
 * @param zoom 1 = ganz, größer = näher am Gesicht
 */
export function picture({ card = null, own = null, name = '', zoom = 1, x = .5, y = .3, kind = '' }) {
  own ??= ownFor(name);
  const box = h('div', { class: `art ${kind}`, 'aria-hidden': 'true' });
  const show = (src, [fx, fy], scryfall) => {
    const img = h('img', { src, alt: '', decoding: 'async', ...(scryfall ? { referrerpolicy: 'no-referrer' } : {}) });
    box.classList.toggle('scryfall', scryfall);
    // Das Gesicht (fx, fy) soll im Kasten bei (x, y) sitzen, ohne dass ein Rand frei wird
    const place = () => {
      const W = box.clientWidth, H = box.clientHeight, w = img.naturalWidth, g = img.naturalHeight;
      if (!W || !H || !w) return;
      const s = Math.max(W / w, H / g) * zoom, clamp = (at, size, face, room) => Math.min(0, Math.max(room - size, at * room - face * size));
      Object.assign(img.style, { width: `${w * s}px`, height: `${g * s}px`, left: `${clamp(x, w * s, fx, W)}px`, top: `${clamp(y, g * s, fy, H)}px` });
    };
    img.addEventListener('load', () => { place(); new ResizeObserver(place).observe(box); img.classList.add('there'); });
    if (scryfall) img.addEventListener('error', () => { box.querySelector('.credit')?.remove(); fallback(); });
    box.replaceChildren(img);
  };
  const fallback = () => show(new URL(`art/${own + 1}.jpg`, import.meta.url).href, OWN[own], false);
  if (typeof card?.url === 'string' && CARD.test(card.url) && card.artist) { show(card.url, [.5, .32], true); credit(card.artist); } else fallback();
  return box;
}

// ── Nennung am Fuß der Seite ────────────────────────────────────────────
const named = new Set();
let place = null;
export function creditLine() { named.clear(); place = h('p', { class: 'credits', hidden: true }); return place; }
function credit(artist) {
  if (!place) return;
  named.add(artist);
  place.textContent = t('credits', { names: [...named].join(', ') });
  place.hidden = false;
}

/** Rundes Gesicht. */
export const face = (who, size = '') => h('span', { class: `head ${size}`, css: who.color ? { '--seat': who.color } : {} }, picture({ card: who.image, own: who.own ?? null, name: who.look ?? who.name, zoom: 1.9, x: .5, y: .42 }));

const SEATS = ['#F0607A', '#5C9DF5', '#45C78B', '#AE84F2', '#F29A4E', '#4CC9D6', '#E57FD0', '#C5CF5A'];
export const seat = i => SEATS[i % SEATS.length];
