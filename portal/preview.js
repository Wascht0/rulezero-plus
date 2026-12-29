// Beispieldaten für die Vorschau. Alles erfunden, nichts wird gespeichert oder verschickt.
const DAY = 86400000;
const COMMANDERS = ['Hüterin der Sterne', 'Der graue Arzt', 'Stimme des Waldes', 'Sonnenwächter'];
const TABLES = [['Max', 'Sophie', 'Jonas'], ['Max', 'Sophie'], ['Max', 'Sophie', 'Jonas'], ['Sophie', 'Jonas', 'Mitspieler'], ['Max'], ['Max', 'Jonas', 'Mitspieler'], ['Max', 'Sophie', 'Jonas']];

// Feste Zahlenfolge, damit die Vorschau immer gleich aussieht
let seed = 0;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const between = (a, b) => a + Math.floor(random() * (b - a + 1));
const total = list => list.reduce((n, x) => n + x, 0);

/** Ein Spiel Zug um Zug, bis nur einer übrig ist. Alle Zahlen der Vorschau kommen aus diesen Treffern. */
function play(i, last) {
  const others = TABLES[i % TABLES.length], all = ['Lena', ...others], life = Object.fromEntries(all.map(p => [p, 40])), curve = Object.fromEntries(all.map(p => [p, [40]]));
  const commander = COMMANDERS[[0, 1, 0, 2, 0, 1, 3, 0, 2, 1][i % 10]], early = commander === COMMANDERS[1], hits = [], out = [];
  for (let round = 1; all.filter(p => life[p] > 0).length > 1; round++) {
    for (const from of all) {
      const targets = all.filter(p => p !== from && life[p] > 0);
      if (life[from] <= 0 || !targets.length || random() < .3) continue;
      const peak = from === 'Lena' ? (early ? 5 : 8) : 7, power = Math.max(1, 13 - Math.abs(round - peak) * 1.6) + (from === 'Lena' && commander === COMMANDERS[0] ? 3 : 0);
      const to = targets[between(0, targets.length - 1)], amount = Math.min(life[to], between(1, Math.round(power + round / 2)));
      hits.push({ round, from, to, amount });
      life[to] -= amount;
      if (life[to] <= 0) out.push({ name: to, round, by: from });
    }
    if (random() < .3) { const p = all.filter(x => life[x] > 0)[0]; life[p] += 3; }
    for (const p of all) curve[p].push(Math.max(0, life[p]));
  }
  const winner = all.find(p => life[p] > 0), rounds = curve.Lena.length - 1, sum = f => total(hits.filter(f).map(x => x.amount));
  return {
    id: 'g' + i, startedAt: new Date(last - i * 5.8 * DAY - (i % 4) * 3600000).toISOString(), seconds: (18 + rounds * 7 + i % 9) * 60, rounds, players: all.length, commander, won: winner === 'Lena', winner, others,
    kills: out.filter(x => x.by === 'Lena').length, dealt: sum(x => x.from === 'Lena'), taken: sum(x => x.to === 'Lena'), hits, out, curve, minLife: Math.min(...curve.Lena.slice(0, (out.find(x => x.name === 'Lena')?.round ?? rounds) + 1)),
  };
}
const LAST = Date.UTC(2026, 11, 27, 19, 30);
seed = 29308219;
let games = Array.from({ length: 62 }, (_, i) => play(i, LAST));
let pending = [
  { id: 'p1', host: 'Sophie', startedAt: '2026-12-28T18:40:00Z', others: ['Max'] },
  { id: 'p2', host: 'Max', startedAt: '2026-12-22T19:10:00Z', others: ['Jonas', 'Sophie'] },
];
const FEATURES = ['home', 'year', 'commanders', 'rivals', 'profile', 'privacy', 'game', 'tv', 'rulesets', 'nights'];
const COSTS = ['{2}{W}{U}', '{3}{B}{G}', '{1}{G}{W}', '{3}{R}{W}'], card = name => ({ name, mana: COSTS[COMMANDERS.indexOf(name)] ?? '', image: null });
let version = 1, base = Object.fromEntries(['name', 'card', 'picture', 'dim', 'field', 'text', 'chip', 'chipText', 'counters', 'styles', 'privacy'].map(k => [k, 'v1']));
let me = {
  name: 'Lena', commander: COMMANDERS[0], colors: { field: '#5E1A2B', text: '#F2C14E', chip: null, chipText: null }, features: FEATURES,
  privacy: { seat: 'all', online: true, stats: true, remoteEdit: true, groupInvites: true },
  profile: { commander: card(COMMANDERS[0]), partner: null, cardAsBackground: true, dim: .55, counters: ['Poison', 'Energy', 'Experience', 'Tax', 'Treasure', 'Radiation', 'Storm', 'Initiative'],
    styles: [{ id: 's1', name: 'Mitternacht', commander: COMMANDERS[1], partner: null, cardAsBackground: true, dim: .6, image: null, colors: { field: '#12283F', text: '#9FD8E8', chip: '#0A1622', chipText: null } }] },
  session: { device: 'Windows', browser: 'Firefox', createdAt: '2026-12-29T18:42:00Z', expiresAt: '2027-01-28T18:42:00Z' },
};
let cards = COMMANDERS.map((name, i) => ({ ...card(name), favorite: i === 0, partner: null, lastUsed: '2026-12-27T19:30:00Z' }));
const full = () => ({ ...me, base });
const touch = (...keys) => { version++; base = { ...base, ...Object.fromEntries(keys.map(k => [k, 'v' + version])) }; };

const year = g => Number(g.startedAt.slice(0, 4));
function tally(list, key) {
  const found = new Map();
  for (const g of list) for (const k of [key(g)].flat()) {
    const row = found.get(k) ?? { games: 0, wins: 0 };
    row.games++;
    if (g.won) row.wins++;
    found.set(k, row);
  }
  return [...found].map(([k, row]) => ({ key: k, ...row })).sort((a, b) => b.games - a.games);
}
const named = (rows, name) => rows.map(({ key, ...row }) => ({ [name]: key, ...row }));

function stats(f) {
  const list = games.filter(g => (!f.year || year(g) === f.year) && (!f.commander || g.commander === f.commander) && (!f.players || g.players === f.players));
  const sum = k => list.reduce((n, g) => n + g[k], 0);
  let streak = 0, best = 0;
  for (const g of [...list].reverse()) best = Math.max(best, streak = g.won ? streak + 1 : 0);
  return {
    games: list.length, wins: list.filter(g => g.won).length, kills: sum('kills'), rounds: sum('rounds'), seconds: sum('seconds'), damageDealt: sum('dealt'), damageTaken: sum('taken'), bestStreak: best,
    months: named(tally(list, g => g.startedAt.slice(0, 7)), 'month').sort((a, b) => a.month.localeCompare(b.month)).slice(-12),
    commanders: named(tally(list, g => g.commander), 'name'), opponents: named(tally(list, g => g.others.filter(o => o !== 'Mitspieler')), 'name'),
    tables: named(tally(list, g => g.players), 'players').sort((a, b) => a.players - b.players), recent: list.slice(0, 12).reverse().map(g => ({ dealt: g.dealt, taken: g.taken })),
    filters: { years: [...new Set(games.map(year))], commanders: COMMANDERS },
  };
}

function answer({ gameId, accept }) {
  const game = pending.find(p => p.id === gameId);
  pending = pending.filter(p => p !== game);
  if (game && accept) {
    const others = [game.host, ...game.others];
    games = [{ id: game.id, startedAt: game.startedAt, seconds: 4980, rounds: 9, players: others.length + 1, commander: COMMANDERS[0], won: false, winner: game.host, others, kills: 1, dealt: 27, taken: 40, minLife: 0 }, ...games]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }
  return { ok: true };
}

// ── Große Seiten, gerechnet aus denselben Spielen ───────────────────────
const YEAR = 2026, mine = () => games.filter(g => year(g) === YEAR), won = list => list.filter(g => g.won).length;
const person = name => ({ id: 'v-' + name.toLowerCase(), name, color: { Max: '#17396F', Sophie: '#16503A', Jonas: '#46296B' }[name] ?? null, image: null });
const top = (list, key) => tally(list, key).filter(r => r.key)[0] ?? null;
const against = name => games.filter(g => g.others.includes(name));
const versus = name => { const list = against(name); return { person: person(name), games: list.length, wins: won(list), theirWins: list.filter(g => g.winner === name).length }; };
const FRIENDS = ['Max', 'Sophie', 'Jonas'], hitsOf = (list, from, to) => total(list.flatMap(g => g.hits ?? []).filter(x => x.from === from && x.to === to).map(x => x.amount));
const topRival = () => FRIENDS.map(versus).sort((a, b) => b.games - a.games)[0];

function homeData() {
  const g = games[0], list = mine(), c = top(list, x => x.commander), low = g?.curve ? g.curve.Lena.reduce((m, life, round) => round && life < m.life ? { round, life } : m, { round: 0, life: 99 }) : null;
  return { me: { name: me.name, color: me.colors.field, image: null }, pending: { games: pending }, year: { year: YEAR, games: list.length, wins: won(list) }, rival: topRival(), commander: { name: c.key, games: c.games, wins: c.wins, image: null }, night: nightData(),
    last: { ...slim(g), image: null, curve: g.curve?.Lena ?? null, low, headline: g.won ? (g.minLife <= 10 ? { kind: 'comeback', life: g.minLife } : { kind: 'win' }) : { kind: 'loss' } } };
}
function yearData() {
  const list = mine(), sum = k => list.reduce((n, g) => n + g[k], 0), months = Array.from({ length: 12 }, (_, i) => { const m = list.filter(g => new Date(g.startedAt).getUTCMonth() === i); return { month: i + 1, games: m.length, wins: won(m) }; });
  const c = top(list, g => g.commander), longest = list.reduce((a, b) => b.seconds > a.seconds ? b : a), back = list.filter(g => g.won && g.minLife <= 10).sort((a, b) => a.minLife - b.minLife)[0], n = FRIENDS.map(versus).sort((a, b) => b.theirWins - a.theirWins)[0];
  return { year: YEAR, years: [YEAR], name: me.name, games: list.length, wins: won(list), seconds: sum('seconds'), rounds: sum('rounds'), kills: sum('kills'), damageDealt: sum('dealt'), damageTaken: sum('taken'), bestStreak: stats({ year: YEAR }).bestStreak,
    commander: { name: c.key, games: c.games, wins: c.wins, image: null }, nemesis: n, longest: { id: longest.id, seconds: longest.seconds, startedAt: longest.startedAt }, averageSeconds: Math.round(sum('seconds') / list.length),
    comeback: back ? { id: back.id, life: back.minLife, startedAt: back.startedAt } : null, biggestHit: null, months, bestMonth: [...months].sort((a, b) => b.wins - a.wins || b.games - a.games)[0].month };
}
const commanderList = () => ({ commanders: tally(games, g => g.commander).map(r => ({ name: r.key, games: r.games, wins: r.wins, lastPlayed: games.find(g => g.commander === r.key).startedAt, image: null })) });
function commanderData({ name }) {
  const list = games.filter(g => g.commander === name), longest = Math.max(...list.map(g => g.rounds)), damage = [];
  for (let round = 1; round <= Math.min(20, longest); round++) { const long = list.filter(g => g.rounds >= round); if (long.length < Math.max(2, list.length / 4)) break; damage.push({ round, games: long.length, average: total(long.flatMap(g => g.hits ?? []).filter(x => x.from === 'Lena' && x.round === round).map(x => x.amount)) / long.length }); }
  return { name, games: list.length, wins: won(list), image: null, averageSeconds: Math.round(list.reduce((n, g) => n + g.seconds, 0) / list.length), kills: list.reduce((n, g) => n + g.kills, 0), lastTen: list.slice(0, 10).reverse().map(g => g.won), tables: named(tally(list, g => g.players), 'players'),
    opponents: FRIENDS.map(f => { const l = list.filter(g => g.others.includes(f)); return { person: person(f), games: l.length, wins: won(l) }; }).filter(o => o.games), damage, strongRound: damage.length ? damage.reduce((a, b) => b.average > a.average ? b : a).round : null };
}
function rivalsData() {
  const known = games.filter(g => g.hits);
  return { me: { name: me.name, color: me.colors.field, image: null }, rivals: FRIENDS.map(f => { const list = known.filter(g => g.others.includes(f)), out = (who, by) => list.filter(g => g.out.some(o => o.name === who && o.by === by)).length, best = (a, b) => Math.max(0, ...list.flatMap(g => g.hits).filter(x => x.from === a && x.to === b).map(x => x.amount));
    return { ...versus(f), damageDealt: hitsOf(list, 'Lena', f), damageTaken: hitsOf(list, f, 'Lena'), knockouts: { yours: out(f, 'Lena'), theirs: out('Lena', f), games: list.length }, biggestHit: { yours: best('Lena', f), theirs: best(f, 'Lena') }, lastWinners: list.slice(0, 5).map(g => g.winner) }; }).sort((a, b) => b.games - a.games),
    between: [['Max', 'Sophie'], ['Max', 'Jonas'], ['Sophie', 'Jonas']].map(([a, b]) => { const list = known.filter(g => g.others.includes(a) && g.others.includes(b)); return { a: person(a).id, b: person(b).id, games: list.length, damageAB: hitsOf(list, a, b), damageBA: hitsOf(list, b, a), winsA: list.filter(g => g.winner === a).length, winsB: list.filter(g => g.winner === b).length }; }) };
}

/** Ein Spiel zum Nacherleben. Jedes siebte ist „alt“ und hat keine Kurve, wie im echten Konto. */
function gameData({ id }) {
  const g = games.find(x => x.id === id), index = games.indexOf(g), all = g ? ['Lena', ...g.others] : [], slot = name => all.indexOf(name) + 1, old = !g?.curve || index % 7 === 3;
  if (!g) throw Object.assign(new Error('not_found'), { code: 'not_found' });
  const hits = g.hits ?? [], out = g.out ?? [], pair = (a, b) => total(hits.filter(x => x.from === a && x.to === b).map(x => x.amount)), looks = { Lena: g.commander, Max: 'Der graue Arzt', Sophie: 'Stimme des Waldes', Jonas: 'Sonnenwächter' };
  let crown = null;
  const rounds = old ? [] : Array.from({ length: g.rounds }, (_, i) => {
    const round = i + 1, here = hits.filter(x => x.round === round), hit = here.reduce((a, b) => !a || b.amount > a.amount ? b : a, null), outs = out.filter(o => o.round === round);
    if (round > 3 && round % 3 === 1 && hit) crown = hit.from;
    if (outs.some(o => o.name === crown)) crown = outs.find(o => o.name === crown).by;
    return { round, life: Object.fromEntries(all.map(p => [slot(p), g.curve[p][round]])), crown: crown ? slot(crown) : null, outs: outs.map(o => ({ slot: slot(o.name), by: slot(o.by) })), hit: hit && { from: slot(hit.from), to: slot(hit.to), amount: hit.amount, commander: hit.amount > 9 } };
  });
  const big = hits.filter(x => x.from === g.winner).reduce((a, b) => !a || b.amount > a.amount ? b : a, null), after = big && !old ? Math.max(0, g.curve[big.to][big.round]) : 0;
  return { id, startedAt: g.startedAt, seconds: g.seconds, rounds: g.rounds, headline: g.won ? (g.minLife <= 10 ? { kind: 'comeback', life: g.minLife } : { kind: 'win' }) : out.at(-1)?.name === 'Lena' ? { kind: 'close' } : { kind: 'loss' }, ruleZero: true, preset: 'preset_tafelrunde',
    players: all.map((name, i) => { const o = out.find(x => x.name === name), life = g.curve?.[name]; return { slot: i + 1, name, me: !i, person: !i || name === 'Mitspieler' ? null : person(name), color: null, image: null, commander: name === 'Mitspieler' ? null : looks[name], won: name === g.winner, outRound: old ? null : o?.round ?? null, outBy: old || !o ? null : slot(o.by), outReason: null, finalLife: life ? life.at(-1) : 0, lowestLife: life ? Math.min(...life) : null, kills: out.filter(x => x.by === name).length, points: 6 + 8 * out.filter(x => x.by === name).length + (name === g.winner ? 9 : 0), damageDealt: total(hits.filter(x => x.from === name).map(x => x.amount)), damageTaken: total(hits.filter(x => x.to === name).map(x => x.amount)), longestTurn: null }; }),
    damage: all.flatMap(a => all.filter(b => b !== a && pair(a, b)).map(b => ({ from: slot(a), to: slot(b), amount: pair(a, b) }))), damageByRound: Array.from({ length: g.rounds }, (_, i) => ({ round: i + 1, dealt: Object.fromEntries(all.map(p => [slot(p), total(hits.filter(x => x.round === i + 1 && x.from === p).map(x => x.amount))])) })),
    curve: old ? null : { start: Object.fromEntries(all.map(p => [slot(p), 40])), rounds }, turningPoint: old || !big ? null : { round: big.round, from: slot(big.from), to: slot(big.to), amount: big.amount, commander: big.amount > 9, before: after + big.amount, after } };
}

// ── Profil ──────────────────────────────────────────────────────────────
const pick = p => p === null ? null : card(p.history ?? 'Neue Karte');
function saveProfile({ name, colors, commander, partner, cardAsBackground, dim, counters, privacy }) {
  const p = { ...me.profile };
  if (privacy) { me = { ...me, privacy: { ...me.privacy, ...privacy } }; touch('privacy'); }
  if (commander) { p.commander = pick(commander); p.partner = cards.find(c => c.name === p.commander.name)?.partner ?? null; p.cardAsBackground = true; touch('card', 'picture'); }
  if (partner !== undefined) { p.partner = pick(partner); cards = cards.map(c => c.name === p.commander.name ? { ...c, partner: p.partner } : c); touch('card'); }
  if (cardAsBackground !== undefined) { p.cardAsBackground = cardAsBackground; touch('picture'); }
  if (dim !== undefined) { p.dim = dim; touch('dim'); }
  if (counters) { p.counters = counters; touch('counters'); }
  if (name) touch('name');
  if (colors) touch(...Object.keys(colors));
  me = { ...me, name: name ?? me.name, commander: p.commander?.name ?? null, colors: { ...me.colors, ...colors }, profile: p };
  return full();
}
function saveStyle({ name }) { const p = me.profile; me = { ...me, profile: { ...p, styles: [...p.styles, { id: 's' + ++version, name, commander: p.commander?.name ?? null, partner: p.partner?.name ?? null, cardAsBackground: p.cardAsBackground, dim: p.dim, image: null, colors: me.colors }] } }; touch('styles'); return full(); }
function applyStyle({ id }) { const s = me.profile.styles.find(x => x.id === id); me = { ...me, colors: s.colors, profile: { ...me.profile, commander: s.commander ? card(s.commander) : null, partner: s.partner ? card(s.partner) : me.profile.partner, cardAsBackground: s.cardAsBackground, dim: s.dim } }; touch('card', 'picture', 'dim', 'field', 'text', 'chip', 'chipText'); return full(); }

// ── Regelsets ───────────────────────────────────────────────────────────
let shelf = [{ id: '11111111-1111-4111-8111-111111111111', name: 'Nebelrunde', icon: 'ghost', origin: 'preset_tafelrunde', shared: false, subscribers: 0, version: 'v1', updatedAt: '2026-12-28T20:00:00Z', readable: true,
  rules: [{ id: 'damage_threshold_10', points: 8 }, { id: 'commander_killed', points: 4 }, { id: 'player_defeated', points: 3 }, { id: 'win', points: 2 }, { id: 'schmutz', points: 5 }], custom: [{ name: 'Krone erobert', trigger: 'MonarchGained', points: 5, penalty: false, threshold: null, count: null, fromRound: 3, maxPerGame: null, maxPerRound: 1, onlyFor: null }] },
{ id: '22222222-2222-4222-8222-222222222222', name: 'Sonntagsrunde', icon: 'goblet', origin: null, shared: true, subscribers: 2, version: 'v1', updatedAt: '2026-12-20T20:00:00Z', readable: true, rules: [{ id: 'win', points: 10 }, { id: 'second_place', points: 4 }, { id: 'player_defeated', points: 5 }], custom: [] }];
const fail = code => { throw Object.assign(new Error(code), { code }); }, found = id => shelf.find(s => s.id === id) ?? fail('not_found');
/** Zählt nur, was das Beispielspiel hergibt; alles andere ist „unbekannt“, wie beim echten Server. */
function trial({ rules, custom }) {
  const g = games.find(x => x.hits), all = ['Lena', ...g.others], hit = (p, f) => g.hits.filter(x => x.from === p && f(x));
  const count = { win: p => p === g.winner ? 1 : 0, second_place: p => p === g.out.at(-1).name ? 1 : 0, player_defeated: p => g.out.filter(o => o.by === p).length, commander_killed: p => hit(p, x => x.amount > 9).length, damage_threshold_10: p => hit(p, x => x.amount >= 10).length, damage_threshold_5: p => hit(p, x => x.amount >= 5).length, combat_damage: p => total(hit(p, () => true).map(x => x.amount)), first_kill: p => p === g.out[0].by ? 1 : 0, schmutz: p => p === g.others[0] ? 1 : 0 };
  const known = rules.filter(r => count[r.id]), sum = new Map(all.map(p => [p, 0])), rows = known.map(r => { let times = 0; for (const p of all) { const n = count[r.id](p); times += n; sum.set(p, sum.get(p) + n * r.points * (r.id === 'schmutz' ? -1 : 1)); } return { rule: r.id, times, total: times * r.points * (r.id === 'schmutz' ? -1 : 1) }; });
  const moved = total(rows.map(r => Math.abs(r.total))), before = gameData({ id: g.id }).players.map(p => p.points), place = list => list.map(v => 1 + list.filter(x => x > v).length), after = all.map(p => sum.get(p)), [a, b] = [place(before), place(after)];
  return { game: { id: g.id, startedAt: g.startedAt, rounds: g.rounds, preset: 'preset_tafelrunde' }, players: all.map((name, i) => ({ slot: i + 1, name, me: !i, color: null, before: before[i], after: after[i], placeBefore: a[i], placeAfter: b[i] })),
    rules: rows.map(r => ({ ...r, share: moved ? Math.round(100 * Math.abs(r.total) / moved) : 0 })).sort((x, y) => y.share - x.share), unknown: [...rules.filter(r => !count[r.id]).map(r => ({ rule: r.id })), ...custom.map((_, i) => ({ custom: i }))] };
}
const sets = {
  rulesets: () => ({ synced: '2026-12-29T20:00:00Z', sets: shelf.map(({ rules, custom, ...s }) => ({ ...s, ruleCount: rules.length + custom.length })) }), ruleset: ({ id }) => found(id), trial,
  saveRuleset: ({ id, base: known, ...set }) => { const old = id && found(id); if (old && old.version !== known) fail('conflict'); const s = { shared: false, subscribers: 0, readable: true, ...old, ...set, id: id ?? crypto.randomUUID(), version: 'v' + ++version, updatedAt: new Date().toISOString() }; shelf = [s, ...shelf.filter(x => x !== old)]; return s; },
  shareRuleset: ({ id, on }) => { const s = { ...found(id), shared: on, subscribers: 0, version: 'v' + ++version }; shelf = shelf.map(x => x.id === id ? s : x); return s; }, deleteRuleset: ({ id, base: known }) => { if (known && found(id).version !== known) fail('conflict'); shelf = shelf.filter(x => x.id !== id); return { ok: true }; },
};

// ── Spieleabend: Termine immer kurz nach heute ──────────────────────────
const evening = days => { const d = new Date(); d.setDate(d.getDate() + (4 - d.getDay() + 7) % 7 + (d.getDay() > 1 && d.getDay() < 5 ? 7 : 0) + days); d.setHours(19, 30, 0, 0); return d.toISOString(); };
let group = { id: 'g1', name: 'Donnerstagsrunde', members: [{ key: 'me', me: true, person: null, name: 'Lena' }, ...FRIENDS.map(name => ({ key: person(name).id, me: false, person: person(name), name }))],
  next: { id: 'e1', at: evening(0), required: 4, answers: { me: 'yes', 'v-max': 'yes', 'v-sophie': 'yes' } }, later: [{ id: 'e2', at: evening(28), required: 4, answers: { 'v-max': 'yes' } }],
  poll: { id: 'p1', required: 4, options: [{ id: 'o1', at: evening(7), voters: ['me', 'v-max', 'v-sophie'] }, { id: 'o2', at: evening(9), voters: ['v-jonas'] }, { id: 'o3', at: evening(14), voters: ['v-max', 'v-jonas'] }] },
  ranking: { season: 2, games: 22, hidden: 0, rows: [{ key: 'me', points: 398, games: 20, wins: 9 }, { key: 'v-max', points: 371, games: 21, wins: 7 }, { key: 'v-jonas', points: 312, games: 18, wins: 3 }, { key: 'v-sophie', points: 284, games: 16, wins: 3 }] } };
const nightData = () => ({ groupId: 'g1', group: group.name, eventId: 'e1', at: group.next.at, answer: group.next.answers.me ?? null, coming: FRIENDS.map(person).filter(p => group.next.answers[p.id] === 'yes'), open: group.members.filter(m => !group.next.answers[m.key]).length });
const nights = {
  groups: () => ({ groups: [{ id: 'g1', name: group.name, members: 4, next: { at: group.next.at, answer: group.next.answers.me ?? null } }] }), group: () => group,
  rsvp: ({ eventId, answer: a }) => { const set = e => { if (e.id !== eventId) return e; const answers = { ...e.answers }; if (a) answers.me = a; else delete answers.me; return { ...e, answers }; }; group = { ...group, next: set(group.next), later: group.later.map(set) }; return group; },
  vote: ({ optionId, on }) => { group = { ...group, poll: { ...group.poll, options: group.poll.options.map(o => o.id === optionId ? { ...o, voters: [...o.voters.filter(v => v !== 'me'), ...(on ? ['me'] : [])] } : o) } }; return group; },
};

// Was die Liste zeigt; der Rest bleibt zum Rechnen hier
const slim = ({ id, startedAt, seconds, rounds, players, commander, won: win, others, curve }) => ({ id, startedAt, seconds, rounds, players, commander, won: win, others, curve: !!curve });

const actions = {
  me: full, home: homeData, year: yearData, commanders: commanderList, commander: commanderData, rivals: rivalsData, game: gameData, ...sets, ...nights,
  cards: () => ({ cards }), favorite: ({ name, on }) => { cards = cards.map(c => c.name === name ? { ...c, favorite: on } : c); return { ok: true }; },
  saveProfile, saveStyle, applyStyle, deleteStyle: ({ id }) => { me = { ...me, profile: { ...me.profile, styles: me.profile.styles.filter(s => s.id !== id) } }; touch('styles'); return full(); },
  stats,
  games: ({ before, limit = 20 }) => {
    const rest = games.filter(g => !before || g.startedAt < before), page = rest.slice(0, limit);
    return { games: page.map(slim), next: rest.length > limit ? page.at(-1).startedAt : null };
  },
  pending: () => ({ games: pending }),
  answer,
  logout: () => ({ ok: true }),
};
export const previewCall = async (action, data) => structuredClone(actions[action](data));
