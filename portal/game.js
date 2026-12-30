// Spielakte: ein Spiel zum Nacherleben. Mit Rundendaten die Lebenskurven aller, sonst ehrlich nur das, was bekannt ist.
import { picture } from './art.js';
import { tones } from './names.js';
import { h, icon, s } from './dom.js';
import { image } from './field.js';
import { credits, headline, NS, smooth, still } from './stage.js';
import { day, lasting, number, person, t } from './text.js';

export function gamePage(ctx, g) {
  // Farben wie am Tisch; ohne Kartenbild hat jeder ein eigenes Bild
  const color = tones(g.players), mine = g.players.findIndex(p => p.me), order = [g.players[mine], ...g.players.filter(p => !p.me)].filter(Boolean);
  const people = new Map(order.map((p, i) => [p.slot, { ...p, name: person(p.name), tone: color.get(p.slot), own: i % 4 }]));
  const me = people.get(g.players[mine]?.slot), winner = [...people.values()].find(p => p.won), at = slot => people.get(slot);
  const played = Math.max(g.rounds, g.curve?.rounds.at(-1)?.round ?? 0);   // die angefangene Schlussrunde zählt hier mit
  const facts = [day(g.startedAt), played > 0 && t(played === 1 ? 'round1' : 'rounds', { n: played }), g.seconds > 0 && lasting(g.seconds)].filter(Boolean).join(' · ');
  const curve = g.curve && g.curve.rounds.length > 1, short = played <= 1 && (!!g.curve || g.seconds < 600);   // eine einzige Runde ergibt keine Kurve
  const stage = h('section', { class: `stage record ${curve ? 'with-curves' : ''}` }, picture({ card: me?.image, own: 0, x: .72, y: .3, kind: 'fade-left' }),
    h('div', { class: 'on-stage' }, h('a', { class: 'back', href: '#games' }, icon('back', 20), t('all')), h('p', { class: 'over' }, facts), h('h1', { tabindex: -1 }, headline({ won: me?.won, headline: g.headline }))));
  const flows = g.damage.length > 0 ? h('section', { class: 'flows' }, h('h2', null, t('whoHit')), streams(g, people)) : null;
  const turn = g.turningPoint && at(g.turningPoint.from) && at(g.turningPoint.to) && turningPoint(g.turningPoint, at);
  const bars = curve ? null : perRound(g, people), pair = (...parts) => { const all = parts.filter(Boolean); return all.length > 0 && h('div', { class: all.length > 1 ? 'record-pair' : 'record-pair one' }, all); };
  return [stage, curve ? replay(g, people, winner) : h('p', { class: 'no-curve' }, t(short ? 'tooShort' : 'noCurve')), curve && pair(turn, flows), banners(g, people), !curve && pair(bars, flows), !flows && !short && h('p', { class: 'no-curve little' }, t('noAttackers')), credits()];
}

// ── Lebenskurven zum Durchfahren ────────────────────────────────────────
function replay(g, people, winner) {
  const points = [{ round: 0, life: g.curve.start, outs: [], crown: null, hit: null }, ...g.curve.rounds], last = points.length - 1, all = [...people.values()].reverse();   // du liegst obenauf
  const life = (slot, i) => points[i].life?.[slot] ?? null, top = Math.max(40, ...points.flatMap(p => Object.values(p.life ?? {}))) * 1.06, x = i => 100 * i / last, y = v => 100 - 100 * Math.max(0, v) / top;
  const outAt = new Map(points.flatMap((p, i) => p.outs.map(o => [o.slot, i])));
  const curves = all.map(p => { const line = []; for (let i = 0; i <= (outAt.get(p.slot) ?? last); i++) { const v = life(p.slot, i); if (v !== null) line.push([x(i), y(v)]); } return { p, line }; }).filter(c => c.line.length > 1);
  const turn = g.turningPoint ? points.findIndex(p => p.round === g.turningPoint.round) : -1;
  // Krone als Band unter der Kurve
  const bands = []; points.forEach((p, i) => { if (!i || !p.crown || !people.has(p.crown)) return; const b = bands.at(-1); if (b && b.slot === p.crown && b.to === i - 1) b.to = i; else bands.push({ slot: p.crown, from: i, to: i }); });
  const chips = new Map([...people.values()].map(p => [p.slot, h('b', { class: 'digits' })])), cursor = h('i', { class: 'cursor' }), said = h('p', { class: 'events', 'aria-live': 'polite' }), label = h('b');
  const slide = h('input', { type: 'range', min: 0, max: last, step: 1, value: last, 'aria-label': t('roundWord') }), button = h('button', { class: 'play' });
  const events = i => { const p = points[i], before = points[i - 1], name = slot => people.get(slot)?.name; if (!i) return [];
    return [p.hit && name(p.hit.from) && name(p.hit.to) && p.hit.amount > 0 && t('e_hit', { from: name(p.hit.from), to: name(p.hit.to), n: p.hit.amount }), p.crown && p.crown !== before.crown && name(p.crown) && t('e_crown', { name: name(p.crown) }),
      ...p.outs.map(o => name(o.slot) && t(name(o.by) ? 'e_outBy' : 'e_out', { name: name(o.slot), by: name(o.by) })), i === last && winner && t('wins1', { name: winner.name })].filter(Boolean); };
  let timer = null;
  const show = i => {
    slide.value = i; slide.style.setProperty('--fill', NS(x(i))); slide.setAttribute('aria-valuetext', i ? t('roundNow', { n: points[i].round }) : t('gameStart')); cursor.style.left = NS(x(i));
    label.textContent = i ? t('roundNow', { n: points[i].round }) : t('gameStart');
    for (const [slot, el] of chips) { const v = life(slot, i), gone = outAt.has(slot) && outAt.get(slot) <= i; el.textContent = v === null ? '–' : Math.max(0, v); el.parentElement?.classList.toggle('gone', gone); }
    const list = events(i); said.textContent = list.length ? list.join('. ') + '.' : i ? t('e_quiet') : '';
  };
  const stop = () => { clearInterval(timer); timer = null; button.replaceChildren(s('svg', { viewBox: '0 0 24 24', width: 24, height: 24, class: 'solid' }, s('path', { d: 'M8 5v14l11-7z' }))); button.setAttribute('aria-label', t('play')); };
  button.onclick = () => { if (timer) return stop(); let i = Number(slide.value) >= last ? 0 : Number(slide.value); show(i); button.replaceChildren(s('svg', { viewBox: '0 0 24 24', width: 24, height: 24, class: 'solid' }, s('path', { d: 'M7 5h4v14H7zM13 5h4v14h-4z' }))); button.setAttribute('aria-label', t('pause')); timer = setInterval(() => { if (!button.isConnected) return clearInterval(timer); show(++i); if (i >= last) stop(); }, still() ? 1600 : 1100); };
  slide.addEventListener('input', () => { stop(); show(Number(slide.value)); });
  const box = h('div', { class: 'curve-box', role: 'img', 'aria-label': t('lifeOf') },
    [0, 20, 40].map(v => h('span', { class: 'grid-line', css: { top: NS(y(v)) }, 'aria-hidden': 'true' }, v)), turn > 0 && h('i', { class: 'spot', css: { left: NS(x(turn)) } }), turn > 0 && h('span', { class: 'spot-text', css: { left: NS(Math.min(88, Math.max(12, x(turn)))) }, 'aria-hidden': 'true' }, t('turningPoint', { round: g.turningPoint.round }).split(',')[0]),
    s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, curves.map(({ p, line }) => { const d = smooth(line); return [p.me && area(`${d}V100H0Z`, p.tone), stroke(d, p.tone, p.me)]; })),
    curves.map(({ p, line }) => outAt.has(p.slot) ? h('i', { class: 'mark out', css: { left: NS(line.at(-1)[0]), top: NS(line.at(-1)[1]), '--c': p.tone } }, '×') : h('i', { class: p.won ? 'mark won' : 'mark', css: { left: NS(line.at(-1)[0]), top: NS(line.at(-1)[1]), '--c': p.tone } })), cursor);
  // Auch direkt in der Kurve ziehen
  const drag = e => { if (e.buttons !== 1 && e.type !== 'pointerdown') return; const r = box.getBoundingClientRect(); stop(); show(Math.min(last, Math.max(0, Math.round((e.clientX - r.left) / r.width * last)))); };
  box.addEventListener('pointerdown', drag); box.addEventListener('pointermove', drag);
  const section = h('section', { class: 'replay' }, h('div', { class: 'who-is' }, [...people.values()].map(p => h('span', { css: { '--c': p.tone } }, h('i'), h('span', null, p.name), chips.get(p.slot)))), box,
    bands.length > 0 && h('div', { class: 'crown-band', 'aria-hidden': 'true' }, bands.map(b => h('span', { css: { left: NS(x(b.from - 1)), width: NS(x(b.to) - x(b.from - 1)), '--c': people.get(b.slot).tone } }, image('table_crown.svg', 22)))),
    h('div', { class: 'controls' }, button, slide), h('div', { class: 'now' }, label, said));
  stop(); show(last);
  return section;
}
const stroke = (d, color, thick) => { const p = s('path', { d, class: thick ? 'curve mine-curve' : 'curve', pathLength: 1 }); p.style.stroke = color; return p; };
const area = (d, color) => { const p = s('path', { d, class: 'curve-area' }); p.style.fill = color; return p; };

function turningPoint(p, at) {
  const from = at(p.from), to = at(p.to);
  return h('section', { class: 'turning' }, picture({ card: to.image, own: to.own, x: .7, y: .3, kind: 'fade-left' }), h('div', null, h('p', { class: 'gold-text' }, t('turningPoint', { round: p.round })), h('b', { class: 'digits', css: { color: from.tone } }, number(p.amount)), h('h2', null, t(p.commander ? 'turnHitCommander' : 'turnHit', { from: from.name, to: to.name })), h('p', { class: 'muted' }, p.after > 0 ? t('turnFall', { to: to.name, before: p.before, after: p.after }) : t('turnOut', { to: to.name }))));
}

/** Links wer austeilt, rechts wer einsteckt; die Breite ist der Schaden. */
function streams(g, people) {
  const all = [...people.values()], sum = (slot, side) => g.damage.filter(d => d[side] === slot).reduce((n, d) => n + d.amount, 0), total = g.damage.reduce((n, d) => n + d.amount, 0), H = 330, gap = 30, k = (H - gap * (all.length - 1)) / total;
  const place = (list, side) => { const spot = new Map(); let y = 0; const full = list.map(p => Math.max(4, sum(p.slot, side) * k)), over = Math.max(0, full.reduce((a, b) => a + b, 0) + gap * (list.length - 1) - H), room = gap - over / Math.max(1, list.length - 1); list.forEach((p, i) => { spot.set(p.slot, { y, h: full[i], used: 0 }); y += full[i] + room; }); return spot; };
  const left = [...all].sort((a, b) => sum(b.slot, 'from') - sum(a.slot, 'from')), L = place(left, 'from'), R = place(all, 'to');
  const bands = left.flatMap(a => all.map(b => { const d = g.damage.find(x => x.from === a.slot && x.to === b.slot); if (!d) return null; const w = d.amount * k, p = L.get(a.slot), q = R.get(b.slot), y1 = p.y + p.used + w / 2, y2 = q.y + q.used + w / 2; p.used += w; q.used += w; const path = s('path', { d: `M150 ${y1}C300 ${y1} 340 ${y2} 490 ${y2}`, 'stroke-width': Math.max(1.5, w), class: a.me ? 'mine-flow' : '' }); path.style.stroke = a.tone; return path; }));
  const text = (p, spot, side) => { const n = s('tspan', { class: 'n' }, sum(p.slot, side)), name = s('tspan', { dx: side === 'to' ? 10 : 0 }, p.name.length > 11 ? p.name.slice(0, 10) + '…' : p.name); if (side === 'from') { n.setAttribute('dx', 10); n.style.fill = p.tone; } return s('text', { x: side === 'from' ? 138 : 502, y: Math.min(H - 2, Math.max(16, spot.y + spot.h / 2 + 8)), 'text-anchor': side === 'from' ? 'end' : 'start' }, side === 'from' ? [name, n] : [n, name]); };
  return s('svg', { viewBox: `-60 -4 760 ${H + 8}`, class: 'streams', role: 'img', 'aria-label': g.damage.map(d => t('e_hit', { from: people.get(d.from)?.name, to: people.get(d.to)?.name, n: d.amount })).join('. ') }, bands, left.map(p => text(p, L.get(p.slot), 'from')), all.map(p => text(p, R.get(p.slot), 'to')));
}

function perRound(g, people) {
  const rows = g.damageByRound.map(r => ({ round: r.round, parts: [...people.values()].map(p => ({ p, n: r.dealt?.[p.slot] ?? 0 })) })), top = Math.max(0, ...rows.map(r => r.parts.reduce((n, x) => n + x.n, 0)));
  if (!top) return null;
  return h('section', { class: 'per-round' }, h('h2', null, t('damagePerRound')), h('div', { class: 'round-bars', role: 'list' }, rows.map(r => { const sum = r.parts.reduce((n, x) => n + x.n, 0); return h('div', { role: 'listitem', 'aria-label': `${t('roundNow', { n: r.round })}: ${r.parts.filter(x => x.n).map(x => `${x.p.name} ${x.n}`).join(', ') || 0}` }, h('span', { class: 'pile' }, sum > 0 && h('small', null, sum), r.parts.map(x => x.n > 0 && h('i', { css: { height: NS(82 * x.n / top), background: x.p.tone } }))), h('small', { 'aria-hidden': 'true' }, r.round)); })),
    h('div', { class: 'who-is small-who' }, [...people.values()].map(p => h('span', { css: { '--c': p.tone } }, h('i'), h('span', null, p.name)))));
}

function banners(g, people) {
  const known = [...people.values()].some(p => p.finalLife > 0);   // steht überall 0, wurde das Leben nicht aufgezeichnet
  return h('section', { class: 'table-row' }, h('h2', null, t('atTable')), h('div', { class: 'banners' }, [...people.values()].sort((a, b) => b.won - a.won || (b.outRound ?? 99) - (a.outRound ?? 99)).map(p => h('article', { class: p.won ? 'banner winner' : 'banner', css: { '--c': p.tone } }, h('div', { class: 'banner-art' }, picture({ card: p.image, own: p.own, x: .5, y: .34, zoom: 1.1 })),
    h('div', { class: 'banner-text' }, p.won && h('span', { class: 'crowned' }, t('winnerWord')), h('h3', null, p.name), p.commander && h('small', null, p.commander), known && [h('b', { class: 'digits' }, Math.max(0, p.finalLife ?? 0)), h('small', null, t('lifeEnd'))],
      h('ul', null, [p.outReason === 'Conceded' ? t('f_conceded') : p.outRound && t('f_out', { n: p.outRound }), g.damage.length > 0 && t('f_dealt', { n: number(p.damageDealt) }), p.kills > 0 && t('f_kills', { n: p.kills }), p.won && p.lowestLife !== null && p.lowestLife !== undefined && t('f_low', { n: p.lowestLife }), p.points !== null && p.points !== undefined && (p.points !== 0 || [...people.values()].some(x => x.points)) && t('f_points', { n: number(p.points) })].filter(Boolean).map(x => h('li', null, x))))))));
}
