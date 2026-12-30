// Die großen Seiten: Start, Jahresrückblick, Commander-Labor, Rivalen. Zahlen und Texte kommen fertig vom Server, hier entsteht nur das Bild.
import { creditLine, face, ownFor, picture, seat } from './art.js';
import { h, icon, s } from './dom.js';
import { nightStrip } from './night.js';
import { clock, day, language, lasting, month, number, people, percent, person, t } from './text.js';

const NS = v => `${v}%`;
const games = n => `${number(n)} ${t(n === 1 ? 'game1' : 'games')}`, wins = n => `${number(n)} ${t(n === 1 ? 'win1' : 'wins')}`;
const smooth = p => p.map(([x, y], i) => i ? `C${(p[i - 1][0] + x) / 2} ${p[i - 1][1]} ${(p[i - 1][0] + x) / 2} ${y} ${x} ${y}` : `M${x} ${y}`).join('');
const longMonth = m => new Intl.DateTimeFormat(language(), { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, m - 1, 1)));
const shortMonth = m => month(`2026-${String(m).padStart(2, '0')}`);
const date = iso => new Intl.DateTimeFormat(language(), { day: 'numeric', month: 'long' }).format(new Date(iso));
export { games, wins, smooth, headline, NS, apart, duelArt, still };
export const credits = () => line;
export const emptyStage = (own, title, text, ...more) => h('section', { class: 'stage empty-stage' }, picture({ own, x: .68, y: .3, kind: 'fade-left' }), h('div', { class: 'on-stage' }, h('h1', { tabindex: -1 }, title), h('p', { class: 'lead' }, text), more));

/** Bewegung beim ersten Zeigen; wer „Bewegung reduzieren“ eingestellt hat, sieht gleich das Ende. */
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(el, value) {
  el.textContent = number(value);
  if (still() || document.hidden || value < 3) return el;
  const from = performance.now();
  const step = now => { const k = Math.min(1, (now - from) / 900); el.textContent = number(Math.round(value * (1 - (1 - k) ** 3))); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
  el.textContent = '0';
  requestAnimationFrame(step);
  return el;
}

// ── Start ───────────────────────────────────────────────────────────────
function headline(last) {
  const kind = last.headline?.kind;
  if (kind === 'comeback') return t(last.headline.life === 1 ? 'h_comeback1' : 'h_comeback', { n: last.headline.life });
  return t('h_' + (['untouched', 'win', 'close', 'loss', 'none'].includes(kind) ? kind : last.won ? 'win' : 'loss'));
}
function lifeLine(curve, low) {
  const top = Math.max(40, ...curve), W = 1000, H = 300, x = i => i * W / (curve.length - 1), y = v => 24 + (1 - Math.max(0, v) / top) * (H - 60), points = curve.map((v, i) => [x(i), y(v)]), d = smooth(points);
  const at = low ? points[low.round] : null;
  return h('div', { class: 'life-line', role: 'img', 'aria-label': low ? t('lowPoint', { round: low.round, life: low.life }) : t('yourLife') },
    s('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, s('path', { class: 'area', d: `${d}V${H}H0Z` }), s('path', { class: 'line', d, pathLength: 1 })),
    at && [h('i', { class: 'low', css: { left: NS(at[0] / W * 100), top: NS(at[1] / H * 100) } }), h('span', { class: at[1] / H > .62 ? 'low-text above' : 'low-text', css: { left: NS(Math.min(80, Math.max(16, at[0] / W * 100))), top: NS(at[1] / H * 100) }, 'aria-hidden': 'true' }, t(low.life === 1 ? 'lowPoint1' : 'lowPoint', { round: low.round, life: low.life }))]);
}
/** @param ctx { fresh, waiting(game) } */
export function homePage(ctx, home) {
  const { me, last, pending, year, rival, commander } = home, can = f => ctx.can(f);
  const waiting = pending.games.length > 0 && h('section', { class: 'waiting', 'aria-label': t(pending.games.length === 1 ? 'waiting1' : 'waitingN', { n: pending.games.length }) }, h('ul', null, pending.games.map(ctx.waiting)));
  // Abgebrochen, ohne Sieger: keine große Überschrift über eine Niederlage, die es nicht gab
  const open = last && last.decided === false;
  const hero = last ? h('section', { class: `stage hero ${last.curve ? 'with-curve' : ''}` },
    picture({ card: last.image, name: last.commander ?? me.name, x: .7, y: .27, kind: 'fade-left' }),
    last.curve?.length > 1 && lifeLine(last.curve, last.low),
    h('div', { class: 'on-stage' }, h('p', { class: 'over' }, `${open ? t('lastTime', { date: day(last.startedAt) }) : day(last.startedAt)}${last.others.length ? ', ' + t('against', { names: people(last.others) }) : ''}`), h('h1', { tabindex: -1 }, open ? t('hello', { name: me.name }) : headline(last)),
      h('p', { class: 'facts' }, [open && t('undecided'), last.commander, last.rounds > 0 && t(last.rounds === 1 ? 'round1' : 'rounds', { n: last.rounds }), last.seconds > 0 && lasting(last.seconds)].filter(Boolean).join(' · ')),
      h('a', { class: 'cta', href: can('game') ? '#game/' + last.id : '#games' }, t(!can('game') ? 'all' : last.curve ? 'relive' : 'viewGame'))))
    : emptyStage(0, t('hello', { name: me.name }), t('noGamesText'));
  const door = (href, cls, ...content) => h('a', { class: 'door ' + cls, href, target: href.startsWith('#') ? null : '_blank', rel: href.startsWith('#') ? null : 'noopener' }, content), label = (title, text) => h('span', { class: 'door-text' }, h('b', null, title), text && h('span', null, text));
  const doors = [
    can('year') && year?.games > 0 && door('#year', 'd-year wide', picture({ name: 'Sonnenwächter', x: .72, y: .34, kind: 'fade-left' }), h('span', { class: 'door-text' }, h('b', { class: 'digits huge' }, year.year), h('b', null, t('yourYear')))),
    can('rivals') && rival && door('#rivals/' + rival.person.id, 'd-duel wide', duelArt(...apart(me, rival.person)), h('span', { class: 'duel-title' }, t('youAgainst', { name: rival.person.name })), h('b', { class: 'digits left' }, rival.wins), h('b', { class: 'digits right' }, rival.theirWins)),
    can('commanders') && commander && door('#commanders', '', picture({ card: commander.image, name: commander.name, x: .5, y: .3, zoom: 1.15 }), label(t('yourCommanders'), t('strongest'))),
    can('rulesets') && door('#rulesets', 'd-shop', h('span', { class: 'mini-plates', 'aria-hidden': 'true' }, [8, 4, 3].map((n, i) => h('i', { class: i === 1 ? 'held' : '' }, h('b', { class: 'digits' }, n)))), label(t('workshopWord'), t('workshopHint'))),
    last && !can('rulesets') && door('#games', '', picture({ name: 'Stimme des Waldes', x: .5, y: .3, zoom: 1.15 }), label(t('all'), games(year?.games ?? 0) + (year ? ` ${t('inYear', { year: year.year })}` : ''))),
    can('tv') && door('tv/', 'd-tv', h('span', { class: 'mini-tv', 'aria-hidden': 'true' }, [1, 2, 3, 4].map(i => h('i', null, picture({ own: i - 1, x: .5, y: .36, zoom: 1.2 })))), label(t('toTv'), t('toTvHint'))),
    last && door('#stats', 'plain-door', h('span', { class: 'mini-bars', 'aria-hidden': 'true' }, [38, 62, 45, 80, 56, 92, 70].map(v => h('i', { css: { height: NS(v) } }))), label(t('stats'), t('statsHint'))),
  ].filter(Boolean);
  return [hero, ctx.fresh, waiting, can('nights') && home.night && nightStrip(home.night), doors.length > 0 && h('div', { class: 'doors' }, arrange(doors)), creditLineLater()];
}
/** Kacheln so verteilen, dass jede Reihe voll ist: große zu zweit, kleine zu dritt oder viert; am Tablet immer zwei, eine übrige nimmt die ganze Breite. */
function arrange(doors) {
  const big = doors.filter(d => d.classList.contains('wide')), small = doors.filter(d => !d.classList.contains('wide')), span = (d, wide, mid) => { d.style.setProperty('--wide', wide); d.style.setProperty('--mid', mid); };
  const rows = []; let rest = [...small];
  if (big.length === 1) rows.push([big[0], ...rest.splice(0, rest.length === 2 || rest.length === 5 ? 2 : 1)]); else if (big.length) rows.push(big);
  while (rest.length) rows.push(rest.splice(0, rest.length === 5 ? 3 : rest.length % 4 === 1 && rest.length > 4 ? 3 : 4));
  for (const row of rows) { const one = row.length > 1 && row[0].classList.contains('wide') && !row[1].classList.contains('wide'); row.forEach((d, i) => span(d, one ? (i ? 6 / (row.length - 1) : 6) : 12 / row.length, 6)); }
  const all = rows.flat(); if (all.length % 2) span(all[0], all[0].style.getPropertyValue('--wide'), 12);
  return all;
}
// Die Nennung muss vor den Bildern angemeldet sein, steht aber am Ende
let line = null;
export const startCredits = () => { line = creditLine(); };
const creditLineLater = () => line;

/** Zwei Leute ohne Kartenbild bekommen nie dasselbe Bild. */
const apart = (me, other) => [{ ...me, own: 0 }, { ...other, own: other.own ?? 1 }];
const duelArt = (a, b) => h('span', { class: 'duel-art', 'aria-hidden': 'true' }, h('span', { class: 'side a' }, picture({ card: a.image, own: a.own, name: a.name, x: .46, y: .3, zoom: 1.1 })), h('span', { class: 'side b' }, picture({ card: b.image, own: b.own, name: b.name, x: .56, y: .3, zoom: 1.1 })), h('span', { class: 'cut' }));

// ── Jahresrückblick ─────────────────────────────────────────────────────
export function yearPage(ctx, y) {
  const pick = y.years.length > 1 && h('select', { 'aria-label': t('filterYear'), onchange: e => { location.hash = '#year/' + e.target.value; } }, y.years.map(v => { const o = h('option', { value: v }, v); o.selected = v === y.year; return o; }));
  if (!y.games) return [emptyStage(3, t('yearEmpty', { year: y.year }), t('noGamesText'), pick), line];
  const panels = [];
  const panel = (cls, ...content) => { const p = h('section', { class: 'panel ' + cls }, content); panels.push(p); return p; };
  const big = h('b', { class: 'digits big-number' });
  const hero = panel('p-games', h('i', { class: 'beam one' }), h('i', { class: 'beam two' }), picture({ card: y.commander?.image, name: y.commander?.name ?? y.name, x: .56, y: .25, kind: 'fade-left' }),
    h('div', { class: 'on-stage' }, h('h1', { tabindex: -1 }, t('yearTitle', { name: y.name, year: y.year })), countUp(big, y.games), h('p', { class: 'after' }, y.wins ? t(y.games === 1 ? 'yearGames1' : 'yearGames', { wins: number(y.wins) }) : t(y.games === 1 ? 'game1' : 'games'))),
    y.commander && h('div', { class: 'favourite' }, h('span', null, t('favourite')), h('b', null, y.commander.name), h('span', null, `${games(y.commander.games)}, ${wins(y.commander.wins)}`)));
  const n = y.nemesis, ahead = n && n.theirWins >= n.wins;
  if (n) panel('p-nemesis', picture({ card: n.person.image, own: (y.commander?.image ? 0 : ownFor(y.commander?.name ?? y.name)) === 1 ? 3 : 1, name: n.person.name, x: .68, y: .32, kind: 'fade-left' }), h('div', { class: 'low-text-block' }, h('span', null, t(ahead ? 'nemesis' : 'toughest')), h('h2', null, n.person.name), h('p', { class: 'score' }, h('b', { class: 'digits theirs' }, n.theirWins), h('span', null, t('to')), h('b', { class: 'digits mine' }, n.wins)), h('p', null, t(n.games === 1 ? 'sharedGames1' : 'sharedGames', { n: number(n.games) }))));
  if (y.longest) {
    const compare = y.games > 1 && y.averageSeconds > 0 && y.longest.seconds > y.averageSeconds;
    panel('p-longest', h('span', null, t('longest')), h('b', { class: 'digits' }, y.longest.seconds < 3600 ? number(Math.min(59, Math.max(1, Math.round(y.longest.seconds / 60)))) : clock(y.longest.seconds)), h('p', null, t(y.longest.seconds < 90 ? 'minuteOn' : y.longest.seconds < 3600 ? 'minutesOn' : 'hoursOn', { date: date(y.longest.startedAt) })), compare && h('div', { class: 'compare' }, h('i'), h('i', { css: { width: NS(100 * y.averageSeconds / y.longest.seconds) } }), h('small', null, t('usually', { time: lasting(y.averageSeconds) }))));
  }
  const second = y.comeback ? ['comeback', y.comeback.life, t('comebackText', { date: date(y.comeback.startedAt) })] : y.bestStreak > 1 ? ['streak', y.bestStreak, t('streakText')] : y.biggestHit ? ['hit', y.biggestHit.amount, t('hitText', { date: date(y.biggestHit.startedAt) })] : null;
  if (second) panel('p-moment', h('span', null, t('m_' + second[0])), h('b', { class: 'digits' }, number(second[1])), h('p', null, second[2]));
  if (y.bestMonth && y.months.filter(m => m.games).length > 1) {   // ein einziger Monat ist kein Vergleich
    const best = y.months.find(m => m.month === y.bestMonth), top = Math.max(...y.months.map(m => m.games));
    panel('p-month', h('div', null, h('span', null, t('bestMonth')), h('h2', null, longMonth(best.month)), h('p', null, `${games(best.games)}, ${wins(best.wins)}`)),
      h('ol', { class: 'moons' }, y.months.map(m => h('li', { class: m === best ? 'best' : '', 'aria-label': `${longMonth(m.month)}: ${games(m.games)}, ${wins(m.wins)}` }, h('i', { css: { '--size': (m.games ? .42 + .58 * m.games / top : .16), '--won': NS(m.games ? 100 * m.wins / m.games : 0) } }), h('span', { 'aria-hidden': 'true' }, shortMonth(m.month))))));
  }
  const canvas = h('canvas', { width: 1080, height: 1350, class: 'share-card', role: 'img', 'aria-label': `${t('yearOf', { name: y.name, year: y.year })}: ${games(y.games)}, ${wins(y.wins)}` });
  const share = panel('p-share', canvas, h('button', { class: 'gold', onclick: e => sharePicture(canvas, y, ctx, e.target) }, t('sharePicture')), h('small', null, t('shareNote')));
  drawShare(canvas, y);

  // Am Handy eine Folge zum Weitertippen, sonst alles auf einer Bühne
  let at = 0;
  const bars = h('div', { class: 'story-bars', 'aria-hidden': 'true' }, panels.map(() => h('i'))), next = h('button', { class: 'gold story-next' }, t('next')), back = h('button', { class: 'story-back', 'aria-label': t('back') }, icon('back', 22));
  const go = to => { at = Math.max(0, Math.min(panels.length - 1, to)); panels.forEach((p, i) => p.classList.toggle('on', i === at)); [...bars.children].forEach((b, i) => b.classList.toggle('done', i <= at)); back.hidden = at === 0; next.hidden = at === panels.length - 1; };
  next.onclick = () => { go(at + 1); scrollTo(0, 0); };
  back.onclick = () => { go(at - 1); scrollTo(0, 0); };
  go(0);
  return [h('div', { class: 'year' }, pick && h('div', { class: 'year-pick' }, pick), bars, hero, h('div', { class: 'year-grid' }, panels.filter(p => p !== hero)), h('div', { class: 'story-foot' }, back, next)), line];
}

const load = src => new Promise((done, fail) => { const img = new Image(); img.onload = () => done(img); img.onerror = fail; img.src = src; });
/** Nur eigene Zahlen, keine Namen anderer, unser eigenes Bild. */
async function drawShare(canvas, y) {
  const c = canvas.getContext('2d'), W = 1080, H = 1350, ivory = '#F8F1DF', gold = '#F2C14E';
  c.fillStyle = '#0A0C1C'; c.fillRect(0, 0, W, H);
  await Promise.all(['100px Title', '400px Digits', '40px Text'].map(f => document.fonts.load(f, 'A1'))).catch(() => {});
  try { const img = await load(`art/${ownFor(y.commander?.name ?? y.name) + 1}.jpg`), k = 1.02 * H / img.height * .86, w = img.width * k; c.drawImage(img, W / 2 - w * .5, 0, w, img.height * k); } catch { /* dann ohne Bild */ }
  const dark = c.createLinearGradient(0, H * .2, 0, H * .8); dark.addColorStop(0, 'rgba(10,12,28,0)'); dark.addColorStop(.55, 'rgba(10,12,28,.72)'); dark.addColorStop(1, '#0A0C1C');
  c.fillStyle = dark; c.fillRect(0, 0, W, H);
  c.textAlign = 'center';
  const text = (words, font, size, top, color = ivory) => { c.fillStyle = color; c.font = `${size}px ${font}`; while (c.measureText(words).width > W - 120 && size > 24) c.font = `${size -= 2}px ${font}`; c.fillText(words, W / 2, top); };
  text(t('yearOf', { name: y.name, year: y.year }), 'Title', 78, 640, gold);
  text(number(y.games), 'Digits, Title', 380, 920);
  text(`${t(y.games === 1 ? 'game1' : 'games')}${y.wins ? ', ' + wins(y.wins) : ''}`, 'Title', 76, 1030);
  text([y.commander?.name, y.bestMonth && t('monthShort', { month: longMonth(y.bestMonth) }), y.longest && t('longestShort', { time: lasting(y.longest.seconds) })].filter(Boolean).join('  ·  '), 'Text', 36, 1125, '#DDE2EE');
  try { c.save(); c.beginPath(); c.roundRect(W / 2 - 44, 1195, 88, 88, 20); c.clip(); c.drawImage(await load('logo.png'), W / 2 - 44, 1195, 88, 88); c.restore(); } catch { c.restore(); }
  c.strokeStyle = ivory; c.lineWidth = 18; c.strokeRect(9, 9, W - 18, H - 18);
}
async function sharePicture(canvas, y, ctx, button) {
  button.disabled = true;
  try {
    const blob = await new Promise(done => canvas.toBlob(done, 'image/png')), file = new File([blob], `${y.year}.png`, { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') throw e; }); return; }
    const url = URL.createObjectURL(blob), a = h('a', { href: url, download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    ctx.toast(t('pictureSaved'));
  } catch { ctx.toast(t('e_other')); } finally { button.disabled = false; }
}

// ── Commander-Labor ─────────────────────────────────────────────────────
const SHADES = ['a', 'b'];
export function labPage(ctx, all, pair) {
  const list = all.commanders;
  if (!list.length) { const mine = ctx.me()?.profile?.commander?.name; return [emptyStage(2, t('labEmpty'), mine ? t('labEmptyMine', { name: mine }) : t('labEmptyText'), !mine && ctx.can('profile') && h('a', { class: 'cta', href: '#cards' }, t('Profile_ChooseCard'))), line]; }
  const link = names => '#commanders/' + names.filter(Boolean).map(encodeURIComponent).join('/'), names = pair.map(c => c?.name);
  const choose = i => h('select', { 'aria-label': t(i ? 'compareWith' : 'Profile_Commander'), onchange: e => { const next = [...names]; next[i] = e.target.value; if (next[0] === next[1]) next[1 - i] = names[i]; location.hash = link(next); } },
    i === 1 && h('option', { value: '' }, t('noCompare')), list.map(c => { const o = h('option', { value: c.name }, c.name); o.selected = c.name === names[i]; return o; }));
  const heroes = pair.map((c, i) => c && h('div', { class: `lab-side ${SHADES[i]}` }, picture({ card: c.image, name: c.name, x: pair[1] ? .5 : .66, y: .27 }), h('div', { class: 'lab-text' }, h('b', { class: 'digits' }, c.games ? Math.round(100 * c.wins / c.games) : 0, h('small', null, '\u00a0%')), h('h2', null, c.name), h('p', null, t(c.games === 1 ? 'winsIn1' : 'winsIn', { wins: wins(c.wins), n: number(c.games) })),
    c.lastTen.length > 0 && h('div', { class: 'ten', role: 'img', 'aria-label': `${t('lastN', { n: c.lastTen.length })}: ${wins(c.lastTen.filter(Boolean).length)}` }, c.lastTen.map(w => h('i', { class: w ? 'won' : '' }))), c.lastTen.length > 0 && h('small', null, c.lastTen.length === 1 ? t('last1') : t('lastN', { n: c.lastTen.length })))));
  const one = !pair[1], rate = r => r && r.games ? 100 * r.wins / r.games : null;
  const versus = (title, rows) => rows.length > 0 && h('section', { class: 'versus' }, h('h2', null, title), rows.map(([name, a, b]) => { const [p, q] = [rate(a), rate(b)]; const bar = (v, side, r) => h('span', { class: 'vs-side ' + side, title: r ? t('wonOf', r) : '' }, v === null ? h('small', null, one ? '' : t('neverPlayed')) : [h('b', null, `${Math.round(v)}\u00a0%`), h('i', { css: { '--w': v / 100 } })]);
    return h('div', { class: one ? 'vs one' : 'vs' }, bar(p, 'a', a), h('span', { class: 'vs-name' }, name), !one && bar(q, 'b', b)); }));
  const sizes = [2, 3, 4].map(n => [t('table' + n), ...pair.map(c => c?.tables.find(x => x.players === n))]).filter(r => r[1] || r[2]);
  const foes = new Map(); pair.forEach((c, i) => c?.opponents.forEach(o => { const row = foes.get(o.person.id) ?? [o.person.name, null, null]; row[i + 1] = o; foes.set(o.person.id, row); }));
  return [h('section', { class: `lab-hero ${one ? 'single' : ''}` }, heroes, !one && h('i', { class: 'lab-cut', 'aria-hidden': 'true' })),
    h('div', { class: 'lab-body' }, h('div', { class: 'lab-pick' }, h('h1', { tabindex: -1 }, t('lab')), h('div', { class: 'filters' }, choose(0), list.length > 1 && choose(1))),
      h('div', { class: 'versus-pair' }, versus(t('tables'), sizes), versus(t('opponents'), [...foes.values()].slice(0, 6)))), mountains(pair), line];
}
function mountains(pair) {
  const known = pair.map(c => c?.damage?.length > 1 ? c.damage : null);
  if (!known.some(Boolean)) return null;
  const last = Math.max(...known.filter(Boolean).flat().map(d => d.round)), top = Math.max(1, ...known.filter(Boolean).flat().map(d => d.average)), W = 1300, H = 250, x = r => (r - 1) * W / Math.max(1, last - 1), y = v => H - v / top * (H - 44);
  return h('section', { class: 'mountains' }, h('h2', null, t('damagePerRound')), h('div', { class: 'mount-box', role: 'img', 'aria-label': pair.map((c, i) => known[i] && c.strongRound && `${c.name}: ${t('strongIn', { round: c.strongRound })}`).filter(Boolean).join('. ') },
    s('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, known.map((d, i) => d && (() => { const line = smooth(d.map(p => [x(p.round), y(p.average)])); return s('g', { class: SHADES[i] }, s('path', { class: 'fill', d: `${line}V${H}H${x(d[0].round)}Z` }), s('path', { class: 'edge', d: line })); })())),
    pair.map((c, i) => { const peak = known[i]?.find(d => d.round === c.strongRound); return peak && h('span', { class: `peak ${SHADES[i]}`, css: { left: NS(Math.min(88, Math.max(12, x(peak.round) / W * 100))), top: NS(y(peak.average) / H * 100) } }, t('strongIn', { round: peak.round })); }),
    h('div', { class: 'mount-axis', 'aria-hidden': 'true' }, Array.from({ length: last }, (_, i) => h('span', { css: { left: NS(last > 1 ? i / (last - 1) * 100 : 0) } }, i + 1)))));
}

// ── Rivalen ─────────────────────────────────────────────────────────────
const SPOTS = { 1: [[72, 34]], 2: [[76, 26], [62, 80]], 3: [[80, 24], [22, 84], [79, 78]] };
export function rivalsPage(ctx, data, chosen) {
  const list = data.rivals;
  if (!list.length) return [emptyStage(1, t('rivalsEmpty'), t('rivalsEmptyText')), line];
  const me = { ...data.me, color: seat(0), own: 0 }, duel = list.find(r => r.person.id === chosen) ?? list[0], n = list.length;
  // Du links in der Mitte, die anderen ringsum; ab vier sitzt du im Zentrum
  const middle = n > 3 ? [50, 50] : [32, 46], spots = SPOTS[n] ?? list.map((_, i) => { const a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / n; return [50 + 39 * Math.cos(a), 50 + 38 * Math.sin(a)]; });
  const people = list.map((r, i) => ({ ...r, color: seat(i + 1), at: spots[i], size: n > 5 ? .56 : n > 3 ? .7 : [.8, .66, .6][i] })), by = new Map(people.map(p => [p.person.id, p]));
  const lines = [...people.map(p => ({ a: middle, b: p.at, sum: (p.damageDealt ?? 0) + (p.damageTaken ?? 0), color: (p.damageDealt ?? 0) >= (p.damageTaken ?? 0) ? me.color : p.color, on: p.person.id === duel.person.id })),
    ...data.between.map(b => ({ x: by.get(b.a), y: by.get(b.b), b })).filter(l => l.x && l.y).map(({ x, y, b }) => ({ a: x.at, b: y.at, sum: b.damageAB + b.damageBA, color: b.damageAB >= b.damageBA ? x.color : y.color }))].filter(l => l.sum > 0);
  const most = Math.max(1, ...lines.map(l => l.sum));
  const net = h('div', { class: 'net' }, s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, lines.sort((a, b) => (a.on ? 1 : 0) - (b.on ? 1 : 0)).map(l => { const mx = (l.a[0] + l.b[0]) / 2 + (l.b[1] - l.a[1]) * .1, my = (l.a[1] + l.b[1]) / 2 - (l.b[0] - l.a[0]) * .1; const p = s('path', { d: `M${l.a[0]} ${l.a[1]}Q${mx} ${my} ${l.b[0]} ${l.b[1]}`, class: l.on ? 'on' : '' }); p.style.setProperty('stroke', l.color); p.style.setProperty('stroke-width', `${3 + 25 * l.sum / most}px`); return p; })),
    h('span', { class: 'node me', css: { left: NS(middle[0]), top: NS(middle[1]), '--k': n > 3 ? .85 : 1 } }, face(me), h('b', null, me.name)),
    people.map(p => h('a', { class: 'node', title: p.person.name, href: '#rivals/' + p.person.id, 'aria-current': p.person.id === duel.person.id ? 'true' : null, css: { left: NS(p.at[0]), top: NS(p.at[1]), '--k': p.size } }, face({ ...p.person, color: p.color, own: 1 + people.indexOf(p) % 3 }), h('b', null, p.person.name), h('span', { class: 'hidden' }, `${t(p.games === 1 ? 'sharedGames1' : 'sharedGames', { n: p.games })}, ${p.wins} ${t('to')} ${p.theirWins}`))));
  const row = (title, a, b) => Number.isFinite(a) && Number.isFinite(b) && a + b > 0 && h('div', { class: 'duel-row' }, h('b', { class: a >= b ? 'digits lead-side' : 'digits' }, number(a)), h('span', null, title), h('b', { class: b >= a ? 'digits lead-side' : 'digits' }, number(b)), h('i', { css: { '--a': a / (a + b), '--mine': me.color, '--theirs': by.get(duel.person.id).color } }));
  return [h('div', { class: 'rivals' }, h('section', { class: 'net-side' }, h('h1', { tabindex: -1 }, t('rivals')), h('p', { class: 'muted' }, t(lines.length ? 'rivalsHint' : 'rivalsNoDamage')), net),
    h('section', { class: 'duel', 'aria-label': t('youAgainst', { name: duel.person.name }), 'aria-live': 'polite' }, h('div', { class: 'duel-top' }, duelArt(me, { ...duel.person, own: 1 + list.indexOf(duel) % 3 }), h('b', { class: 'digits left' }, duel.wins), h('b', { class: 'digits right' }, duel.theirWins)),
      h('div', { class: 'duel-names' }, h('b', null, me.name), h('span', null, t(duel.games === 1 ? 'sharedGames1' : 'sharedGames', { n: number(duel.games) })), h('b', null, duel.person.name)),
      h('div', { class: 'duel-rows' }, row(t('damageWord'), duel.damageDealt, duel.damageTaken), duel.knockouts && row(t('knockouts'), duel.knockouts.yours, duel.knockouts.theirs), duel.biggestHit && row(t('biggestHit'), duel.biggestHit.yours, duel.biggestHit.theirs),
        duel.lastWinners?.some(Boolean) && h('p', null, h('span', { class: 'gold-text' }, t('lastWon') + ' '), duel.lastWinners.filter(Boolean).map(person).join(', '))))), line];
}
