import { h, s } from './dom.js';
import { month, percent, t } from './text.js';

export const legend = (...items) => h('div', { class: 'legend', 'aria-hidden': 'true' }, items.map(([text, kind]) => h('span', { class: kind }, text)));

export function ring(part, all) {
  const r = 66, length = 2 * Math.PI * r;
  return h('div', { class: 'ring' },
    s('svg', { viewBox: '0 0 150 150', 'aria-hidden': 'true' }, s('circle', { cx: 75, cy: 75, r }), part > 0 && s('circle', { cx: 75, cy: 75, r, class: 'part', 'stroke-dasharray': `${length * part / all} ${length}` })),
    h('span', null, percent(part, all)));
}

/** Monate ohne Spiel bleiben als Lücke stehen, damit die Zeit stimmt. */
function filled(months) {
  if (!months.length) return [];
  const index = key => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1, by = new Map(months.map(m => [index(m.month), m]));
  const last = Math.max(...by.keys()), first = Math.max(Math.min(...by.keys()), last - 11), all = [];
  for (let i = first; i <= last; i++) all.push(by.get(i) ?? { month: `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`, games: 0, wins: 0 });
  return all;
}

export function monthBars(months) {
  const rows = filled(months), top = Math.max(1, ...rows.map(m => m.games));
  const label = m => `${month(m.month)}: ${m.games} ${t(m.games === 1 ? 'game1' : 'games')}, ${m.wins} ${t(m.wins === 1 ? 'win1' : 'wins')}`;
  return h('div', { class: 'months', role: 'list' }, rows.map(m => h('div', { role: 'listitem', 'aria-label': label(m), title: label(m) },
    h('div', { class: 'column' }, h('i', { class: 'lost', css: { height: `${100 * (m.games - m.wins) / top}%` } }), h('i', { class: 'won', css: { height: `${100 * m.wins / top}%` } })), h('span', { 'aria-hidden': 'true' }, month(m.month)))));
}

export function damageLines(recent) {
  const last = recent.length === 1 ? t('last1') : t('lastN', { n: recent.length });
  const W = 560, H = 206, base = 180, top = Math.max(40, Math.ceil(Math.max(...recent.flatMap(r => [r.dealt, r.taken])) / 20) * 20);
  const x = i => recent.length < 2 ? 290 : 34 + i * 512 / (recent.length - 1), y = v => base - v * 160 / top;
  const line = kind => [recent.length > 1 && s('polyline', { class: kind, points: recent.map((r, i) => `${x(i)},${y(r[kind])}`).join(' ') }), recent.map((r, i) => s('circle', { class: kind, cx: x(i), cy: y(r[kind]), r: 4.5 }))];
  return s('svg', { viewBox: `0 0 ${W} ${H + 6}`, class: 'lines', role: 'img', 'aria-label': `${t('damage')}, ${last}` },
    [0, top / 2, top].map(v => [s('path', { d: `M30 ${y(v)}H552` }), s('text', { x: 22, y: y(v) + 5, 'text-anchor': 'end' }, v)]),
    line('taken'), line('dealt'), s('text', { x: 34, y: 203 }, last), recent.length > 1 && s('text', { x: 552, y: 203, 'text-anchor': 'end' }, t('latest')));
}
