// Beispieldaten für die Vorschau. Alles erfunden, nichts wird gespeichert oder verschickt.
const DAY = 86400000;
const COMMANDERS = ['Ylva, Hüterin der Nebel', 'Brannoc, Glutschmied', 'Die Wandernde Eiche', 'Sefira Sternenlied'];
const TABLES = [['Max', 'Sophie', 'Jonas'], ['Max', 'Sophie'], ['Max', 'Sophie', 'Jonas'], ['Sophie', 'Jonas', 'Mitspieler'], ['Max'], ['Max', 'Jonas', 'Mitspieler'], ['Max', 'Sophie', 'Jonas']];

// Feste Zahlenfolge, damit die Vorschau immer gleich aussieht
let seed = 134623;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const between = (a, b) => a + Math.floor(random() * (b - a + 1));

const LAST = Date.UTC(2026, 11, 27, 19, 30);
let games = Array.from({ length: 62 }, (_, i) => {
  const won = random() < .4, others = TABLES[i % TABLES.length];
  return {
    id: 'g' + i, startedAt: new Date(LAST - i * 5.8 * DAY - between(0, 3) * 3600000).toISOString(), seconds: between(55, 110) * 60, rounds: between(6, 12), players: others.length + 1,
    commander: COMMANDERS[[0, 1, 0, 2, 0, 1, 3, 0, 2, 1][i % 10]], won, others, kills: won ? between(1, others.length) : between(0, 1), dealt: between(won ? 30 : 14, won ? 48 : 38), taken: between(won ? 12 : 28, 40),
  };
});
let pending = [
  { id: 'p1', host: 'Sophie', startedAt: '2026-12-28T18:40:00Z', others: ['Max'] },
  { id: 'p2', host: 'Max', startedAt: '2026-12-22T19:10:00Z', others: ['Jonas', 'Sophie'] },
];
let me = {
  name: 'Lena', commander: COMMANDERS[0], colors: { field: '#5E1A2B', text: '#F2C14E', chip: '#2B0B14', chipText: '#F8F1DF' },
  session: { device: 'Windows', browser: 'Firefox', createdAt: '2026-12-29T18:42:00Z', expiresAt: '2027-01-28T18:42:00Z' },
};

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
    games = [{ id: game.id, startedAt: game.startedAt, seconds: 4980, rounds: 9, players: others.length + 1, commander: COMMANDERS[0], won: false, others, kills: 1, dealt: 27, taken: 40 }, ...games]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }
  return { ok: true };
}

const actions = {
  me: () => me,
  stats,
  games: ({ before, limit = 20 }) => {
    const rest = games.filter(g => !before || g.startedAt < before), page = rest.slice(0, limit);
    return { games: page, next: rest.length > limit ? page.at(-1).startedAt : null };
  },
  pending: () => ({ games: pending }),
  answer,
  saveProfile: ({ name, colors }) => (me = { ...me, name: name ?? me.name, colors: { ...me.colors, ...colors } }),
  logout: () => ({ ok: true }),
};
export const previewCall = async (action, data) => structuredClone(actions[action](data));
