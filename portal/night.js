// Spieleabend: der Tisch wartet. Termin mit Zusagen, Abstimmung, Rangliste der Gruppe.
import { call } from './api.js';
import { face, seat } from './art.js';
import { h, icon } from './dom.js';
import { image } from './field.js';
import { emptyStage } from './stage.js';
import { errorText, inDays, longDay, number, t, time } from './text.js';

/** Band auf der Startseite. */
export function nightStrip(n) {
  return h('a', { class: 'night-strip', href: '#night/' + encodeURIComponent(n.groupId) }, h('b', { class: 'digits' }, time(n.at)), h('span', { class: 'texts' }, h('b', null, longDay(n.at)), h('span', null, `${n.group}, ${inDays(n.at)}`)), h('span', { class: 'coming', 'aria-hidden': 'true' }, n.coming.slice(0, 5).map((p, i) => face({ ...p, own: (i + 1) % 4 }))), h('span', { class: 'night-state' }, n.answer ? n.open ? t(n.open === 1 ? 'oneOpen' : 'someOpen', { n: n.open }) : t('allIn') : t('yourAnswer')), icon('next', 24));
}

export function nightsPage(ctx, all) {
  if (!all.groups.length) return [emptyStage(3, t('nightNone'), t('nightNoneText'))];
  if (all.groups.length === 1) { queueMicrotask(() => { if (location.hash === '#nights') location.replace('#night/' + encodeURIComponent(all.groups[0].id)); }); return [h('h1', { tabindex: -1, class: 'hidden' }, t('nightsNav'))]; }
  return [h('div', { class: 'night-list' }, h('h1', { tabindex: -1 }, t('nightsNav')), all.groups.map(g => h('a', { class: 'night-strip', href: '#night/' + encodeURIComponent(g.id) }, g.next && h('b', { class: 'digits' }, time(g.next.at)), h('span', { class: 'texts' }, h('b', null, g.name), h('span', null, g.next ? `${longDay(g.next.at)}, ${inDays(g.next.at)}` : `${t('membersN', { n: g.members })}, ${t('noNext')}`)), g.next && h('span', { class: 'night-state' }, t(g.next.answer === 'yes' ? 'iCome' : g.next.answer === 'no' ? 'iCant' : 'yourAnswer')), icon('next', 24))))];
}

export function nightPage(ctx, group, all) {
  // Du hast immer dieselbe Farbe; ohne Kartenbild bekommt jeder ein eigenes Bild
  const me = ctx.me(), ordered = [...group.members].sort((a, b) => b.me - a.me), people = new Map(ordered.map((m, i) => [m.key, { ...m, name: m.name === 'Mitglied' && !m.person ? t('member') : m.name, tone: seat(i), own: i % 4, image: m.me ? me.profile?.commander?.image : m.person?.image }]));
  const look = (p, cls) => face({ name: p.name, image: p.image, own: p.own, color: p.tone }, cls);
  const act = async (action, data, box) => { for (const b of box.querySelectorAll('button')) b.disabled = true; try { ctx.put('group', { id: group.id }, await call(action, data)); ctx.drop('home'); if (ctx.at('night')) ctx.redraw(); } catch (e) { if (ctx.ended(e)) return; ctx.toast(errorText(e.code)); for (const b of box.querySelectorAll('button')) b.disabled = false; if (e.code === 'not_found') ctx.again(); } };
  const answers = event => { const now = event.answers.me ?? null, box = h('div', { class: 'answers' }), one = (value, text, cls) => h('button', { class: now === value ? cls + ' chosen' : cls, 'aria-pressed': String(now === value), title: now === value ? t('takeBack') : null, onclick: () => act('rsvp', { eventId: event.id, answer: now === value ? null : value }, box) }, now === value && icon('check', 20), text); box.append(one('yes', t('iCome'), 'yes'), one('no', t('iCant'), 'no')); return box; };
  const other = all.groups.length > 1 && h('select', { 'aria-label': t('chooseGroup'), onchange: e => { location.hash = '#night/' + encodeURIComponent(e.target.value); } }, all.groups.map(g => { const o = h('option', { value: g.id }, g.name); o.selected = g.id === group.id; return o; }));
  return [h('div', { class: 'night' }, h('section', { class: 'night-left' }, h('div', { class: 'night-head' }, h('h1', { tabindex: -1 }, group.name), other), group.next ? round(group.next, [...people.values()], look, answers(group.next)) : h('div', { class: 'round-table empty-table' }, h('div', { class: 'wood' }, h('h2', null, t('noDate')), h('p', null, t('noDateText'))))),
    h('section', { class: 'night-right' }, group.poll && poll(group.poll, people, look, act), group.later.length > 0 && h('div', { class: 'later' }, h('h2', null, t('andThen')), group.later.map(e => h('div', { class: 'later-row' }, h('span', { class: 'texts' }, h('b', null, longDay(e.at)), h('span', null, `${time(e.at)}, ${inDays(e.at)}`)), answers(e)))), ranking(group.ranking, people, look)))];
}

function round(event, people, look, buttons) {
  const n = people.length, shown = n > 10 ? people.slice(0, 9) : people, seats = n > 10 ? 10 : n, yes = people.filter(p => event.answers[p.key] === 'yes').length, left = event.required - yes;
  // Du sitzt unten, die anderen im Uhrzeigersinn
  const spot = i => { const a = Math.PI / 2 + i * 2 * Math.PI / seats; return { left: `${50 + 41 * Math.cos(a)}%`, top: `${50 + 41 * Math.sin(a)}%`, '--k': seats > 8 ? .62 : seats > 6 ? .74 : seats > 4 ? .86 : 1 }; };
  return [h('div', { class: 'round-table' }, h('div', { class: 'wood' }, h('h2', null, longDay(event.at)), h('b', { class: 'digits' }, time(event.at)), h('p', null, inDays(event.at))),
    shown.map((p, i) => { const a = event.answers[p.key]; return h('div', { class: `chair ${a ?? 'open'}`, css: { ...spot(i), '--c': p.tone } }, a ? look(p) : h('span', { class: 'head ask', 'aria-hidden': 'true' }, '?'), h('span', { class: 'chair-name', title: p.name }, h('b', { title: p.name }, p.name), h('small', null, t(a === 'yes' ? 'comes' : a === 'no' ? 'comesNot' : 'openWord')))); }), n > 10 && h('div', { class: 'chair open', css: spot(9) }, h('span', { class: 'head ask' }, `+${n - 9}`))), h('p', { class: left > 0 ? 'need' : 'need ok' }, left > 0 ? t(left === 1 ? 'missing1' : 'missingN', { n: left }) : t('enough')), buttons];
}

function poll(p, people, look, act) {
  const most = Math.max(1, ...p.options.map(o => o.voters.length)), box = h('div', { class: 'poll' }, h('h2', null, t('pollTitle')), h('p', { class: 'muted' }, t('pollHint')));
  box.append(...p.options.map(o => { const mine = o.voters.includes('me'), best = o.voters.length === most, who = o.voters.map(k => people.get(k)).filter(Boolean); return h('button', { class: best ? 'poll-row best' : 'poll-row', 'aria-pressed': String(mine), 'aria-label': `${longDay(o.at)}, ${time(o.at)}, ${t('votesFor', { n: o.voters.length })}`, onclick: () => act('vote', { optionId: o.id, on: !mine }, box) }, h('span', { class: 'tick' }, mine && icon('check', 20)), h('span', { class: 'texts' }, h('b', null, longDay(o.at)), h('small', null, time(o.at))), h('span', { class: 'coming' }, who.slice(0, 5).map(x => look(x, 'tiny'))), h('b', { class: 'digits' }, o.voters.length)); }));
  return box;
}

function ranking(r, people, look) {
  const rows = [...r.rows].filter(x => people.has(x.key)).sort((a, b) => b.points - a.points), head = h('h2', null, t('season', { n: r.season }));
  const hidden = r.hidden > 0 && h('p', { class: 'muted small' }, t(r.hidden === 1 ? 'hiddenOne' : 'hiddenOnes', { n: r.hidden }));
  if (!rows.length) return h('div', { class: 'season' }, head, h('p', { class: 'muted' }, t('noRanking')), hidden);
  const top = Math.max(1, rows[0].points), four = rows.slice(0, 4), order = four.length > 1 ? [four[1], four[0], ...four.slice(2)] : four, name = k => people.get(k).name;
  return h('div', { class: 'season' }, head, h('p', { class: 'muted' }, t(rows[0].points === 1 ? 'seasonLead1' : 'seasonLead', { games: `${number(r.games)} ${t(r.games === 1 ? 'game1' : 'games')}`, name: name(rows[0].key), points: number(rows[0].points) })), hidden,
    h('div', { class: 'podium' }, order.map(x => { const p = people.get(x.key), first = x === rows[0]; return h('div', { css: { '--h': Math.max(0, x.points) / top, '--c': p.tone } }, first && image('table_crown_gold.svg', 46), look(p), h('div', { class: 'column-block' }, h('b', { class: 'digits' }, number(x.points)), h('span', { title: p.name }, p.name), h('small', null, `${number(x.wins)} ${t(x.wins === 1 ? 'win1' : 'wins')}`))); })),
    rows.length > 4 && h('ol', { class: 'rest-rank', start: 5 }, rows.slice(4).map((x, i) => h('li', null, h('span', null, i + 5), look(people.get(x.key), 'tiny'), h('span', { class: 'grow' }, name(x.key)), h('b', { class: 'digits' }, number(x.points))))));
}
