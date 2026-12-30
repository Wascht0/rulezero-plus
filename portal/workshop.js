// Regelset-Werkstatt: bauen, proben, drucken. Regeln, Auslöser, Vorlagen und Symbole kommen aus der App (catalog.js).
import { call, PREVIEW } from './api.js';
import { CATALOG } from './catalog.js';
import { ask, confirm, menu } from './dialog.js';
import { h, s } from './dom.js';
import { image } from './field.js';
import { tones } from './names.js';
import { sortable } from './sort.js';
import { errorText, language, number, people, person, t } from './text.js';

const RULES = new Map(CATALOG.rules.map(r => [r.id, r])), TRIGGERS = new Map(CATALOG.triggers.map(x => [x.id, x])), ICONS = new Map(CATALOG.icons.map(i => [i.id, i]));
const say = both => both?.[language()] ?? both?.de ?? '', words = (key, ...values) => values.reduce((text, v, i) => text.replace(`{${i}}`, v), t(key));
const iconOf = (id, size) => image((ICONS.get(id) ?? CATALOG.icons[0]).file + '.svg', size), round = (icon, label, onclick, cls = '') => h('button', { class: 'round ' + cls, 'aria-label': label, title: label, onclick }, image(icon, 20));
const count = n => t(n === 1 ? 'ruleCount1' : 'ruleCount', { n }), copy = x => JSON.parse(JSON.stringify(x)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const signed = (n, minus) => (minus ? '−' : '') + number(n), NEEDS = { clock: 'Clock', monarch: 'Monarch', dayNight: 'DayNight', turns: 'Turns' };

/** Namensvorschlag der App: „Kampfschaden ≥ 5“. */
const suggested = c => { const x = TRIGGERS.get(c.trigger); return x?.auto ? say(x.auto).replace('{n}', (x.count ? c.count : c.threshold) ?? '') : say(x?.name); };
const nameOf = c => c.name || suggested(c);
function conditions(c) {
  return [c.fromRound && words('RuleCond_FromRound', c.fromRound), c.maxPerGame && (c.maxPerGame === 1 ? t('RuleCond_OncePerGame') : words('RuleCond_MaxPerGame', c.maxPerGame)), c.maxPerRound && (c.maxPerRound === 1 ? t('RuleCond_OncePerRound') : words('RuleCond_MaxPerRound', c.maxPerRound)), c.onlyFor && t(c.onlyFor === 'last' ? 'RuleCond_OnlyLast' : 'RuleCond_OnlyLeader')].filter(Boolean).join(', ');
}
/** Was auf Platte und Zettel unter dem Namen steht. */
const detail = (r, own) => own ? [nameOf(r) === say(TRIGGERS.get(r.trigger)?.name) ? '' : say(TRIGGERS.get(r.trigger)?.name).replace(/\bN\b/, (TRIGGERS.get(r.trigger)?.count ? r.count : r.threshold) ?? 'N'), conditions(r)].filter(Boolean).join(', ') : r.id === 'max_turn_duration' ? `${Math.floor(r.seconds / 60)}:${String(r.seconds % 60).padStart(2, '0')} · ${say(RULES.get(r.id).short)}` : say(RULES.get(r.id)?.short);
const title = (r, own) => own ? nameOf(r) : say(RULES.get(r.id)?.name) || r.id, minus = (r, own) => own ? r.penalty : !!RULES.get(r.id)?.penalty;

// ── Regal ───────────────────────────────────────────────────────────────
export function setsPage(ctx, all) {
  const plate = (href, icon, name, note, badge, off) => h(off ? 'div' : 'a', { class: off ? 'set-plate off' : 'set-plate', href: off ? null : href }, h('span', { class: 'set-icon' }, iconOf(icon, 34)), h('span', { class: 'texts' }, h('b', null, name), h('small', null, note)), badge && h('span', { class: 'set-badge ' + badge[1] }, badge[0]));
  return [h('div', { class: 'shop shelf' }, h('div', { class: 'shop-in' }, h('h1', { tabindex: -1 }, t('workshopWord')), h('p', { class: 'lead' }, t('shopLead')),
    h('div', { class: 'shelf-row' }, h('h2', null, t('Sets_Mine')), h('a', { class: 'cta small-cta', href: '#ruleset/new' }, t('newSet'))),
    all.sets.length ? h('div', { class: 'set-grid' }, all.sets.map(x => plate('#ruleset/' + x.id, x.icon, x.name, x.readable ? count(x.ruleCount) : t('newerApp'), x.shared ? [x.subscribers ? t('subscribed', { n: x.subscribers }) : t('Follow_SharedBadge'), 'gold-badge'] : [t('privateWord'), ''], !x.readable))) : h('p', { class: 'on-wood' }, t('noSets')),
    !all.synced && h('p', { class: 'on-wood small-note' }, t('phoneOnly')), h('h2', null, t('startFrom')), h('div', { class: 'set-grid' }, CATALOG.presets.map(p => plate('#ruleset/' + p.id, p.icon, say(p.name), say(p.text))))))];
}

// ── Bearbeiten ──────────────────────────────────────────────────────────
let draft = null;   // { key, id, version, shared, subscribers, saved, now, before }
export const dropSet = () => { draft = null; };
const changed = () => !!draft && JSON.stringify(draft.now) !== JSON.stringify(draft.saved);
const content = x => copy({ name: x.name, icon: x.icon ?? null, origin: x.origin ?? null, rules: x.rules ?? [], custom: x.custom ?? [] });

function begin(key) {
  const preset = CATALOG.presets.find(p => p.id === key);
  if (!preset) return content({ name: t('Sets_NewName'), icon: 'flag' });
  const own = preset.rules.filter(r => r.trigger), built = preset.rules.filter(r => !r.trigger);
  return content({ name: words('Sets_AdaptedName', say(preset.name)), icon: preset.icon, origin: preset.id, rules: built.map(r => ({ id: r.id, points: r.points, ...(r.id === 'max_turn_duration' ? { seconds: r.value ?? 300 } : {}) })),
    custom: own.map(r => blank(r.trigger, { name: say(r.name), points: r.points, penalty: r.penalty, ...(r.value ? { [TRIGGERS.get(r.trigger)?.count ? 'count' : 'threshold']: r.value } : {}) })) });
}
function blank(trigger, more = {}) {
  const x = TRIGGERS.get(trigger);
  return { name: '', trigger, points: x?.points ?? 3, penalty: !!x?.penalty, threshold: x?.threshold ? x.threshold.first : null, count: x?.count ? x.count.first : null, fromRound: null, maxPerGame: null, maxPerRound: null, onlyFor: null, ...more };
}

/** Löschen gilt überall. Hat ein anderes Gerät es inzwischen geändert, bleibt es: `changedSince` bekommt den neuen Stand. */
async function discard(ctx, set, changedSince) {
  if (!await confirm(words('Sets_DeleteUnsaved', set.name), t(set.subscribers ? 'deleteSetSubs' : 'deleteSetText', { n: set.subscribers }), t('Sets_Delete'), true)) return;
  try { await call('deleteRuleset', { id: set.id, base: set.version }); }
  catch (e) {
    if (e.code === 'conflict') { if (e.set) ctx.put('ruleset', { id: set.id }, e.set); return changedSince(e.set); }
    if (e.code !== 'not_found') return ctx.error(e);   // schon anderswo gelöscht: auch gut
  }
  ctx.drop('rulesets', 'ruleset'); draft = null; ctx.toast(t('wasDeleted')); location.hash = '#rulesets';
}

export function setPage(ctx, data, key = 'new') {
  if (data && !data.readable && !(draft?.key === key && changed())) { draft = null; return [h('div', { class: 'card empty' }, h('h1', { tabindex: -1 }, data.name), h('p', null, t('newerApp')), h('a', { class: 'button-like', href: '#rulesets' }, t('rulesetsNav')), h('button', { class: 'danger', onclick: () => discard(ctx, data, ctx.redraw) }, t('deleteSet')))]; }
  if (!draft || draft.key !== key || data && !changed()) { const now = data ? content(data) : begin(key); if (data || draft?.key !== key) draft = { key, id: data?.id ?? null, version: data?.version, shared: !!data?.shared, subscribers: data?.subscribers ?? 0, saved: now, now: copy(now), before: [] }; }
  const d = draft, stale = h('p', { class: 'stale', role: 'status', hidden: !data || !d.id || data.version === d.version }, t('staleHint')); let result = null, timer = null, turn = 0, game = null, said = null, naming = false;
  const plates = h('div'), side = h('section', { class: 'trial', id: 'trial' }), state = h('p', { class: 'bench-state', role: 'status' }), paper = h('div', { class: 'paper' }), share = h('div', { class: 'share-box' }), save = h('button', { class: 'cta', onclick: () => store() }), undo = h('button', { class: 'undo', onclick: () => { if (!d.before.length) return; d.now = d.before.pop(); naming = false; said = null; name.value = d.now.name; paint(); } }, image('ui_undo.svg', 20), h('span', null, t('Sets_Undo')));
  const name = h('input', { type: 'text', class: 'set-name', maxlength: 40, value: d.now.name, 'aria-label': t('nameOfSet'), spellcheck: 'false', autocomplete: 'off', onblur: () => { naming = false; }, onkeydown: e => { if (e.key === 'Enter') name.blur(); },
    oninput: () => { if (!naming) { d.before.push(copy(d.now)); naming = true; } d.now.name = name.value; said = null; fitName(); bar(); drawPaper(); } });
  /** Lange Namen kleiner statt abgeschnitten. */
  const fitName = () => { name.style.fontSize = ''; if (!name.isConnected || !name.clientWidth) return; const look = getComputedStyle(name), pad = parseFloat(look.paddingLeft) + parseFloat(look.paddingRight), room = name.clientWidth - pad; let size = parseFloat(look.fontSize); while (name.scrollWidth > name.clientWidth + 1 && size > 14) { size = Math.max(14, Math.min(size - 1, Math.floor(size * room / (name.scrollWidth - pad)))); name.style.fontSize = `${size}px`; } };
  const icon = h('button', { class: 'set-icon head-icon', 'aria-label': t('Sets_Icon'), title: t('Sets_Icon'), onclick: async () => { const pick = await chooseIcon(d.now.icon); if (pick) step(() => { d.now.icon = pick; }); } });
  /** Jede Änderung ist ein Schritt, der sich zurücknehmen lässt. */
  const step = (change, note = null) => { naming = false; d.before.push(copy(d.now)); if (d.before.length > 60) d.before.shift(); change(); said = note; paint(); };

  const gone = h('button', { class: 'danger', onclick: () => remove() }, t('deleteSet'));
  function bar() {
    gone.hidden = !d.id;
    const empty = !d.now.rules.length && !d.now.custom.length, same = d.id && !changed();
    save.textContent = t(d.shared ? 'saveSetShared' : 'saveSet'); save.disabled = same || empty; undo.disabled = !d.before.length;
    state.textContent = said ?? (empty ? t('noRule') : same ? t('allSaved') : t('unsaved')); state.className = same && !said ? 'bench-state' : 'bench-state open';
    drawShare();
  }
  function paint() { icon.replaceChildren(iconOf(d.now.icon, 40)); fitName(); drawPlates(); bar(); drawPaper(); probe(); }

  function drawPlates() {
    const row = (r, i, own) => {
      const label = title(r, own), field = h('input', { type: 'number', min: 1, max: 999, value: r.points, inputmode: 'numeric', 'aria-label': t('pointsOf', { name: label }) }), set = v => { const n = clamp(Math.round(Number(v)) || 1, 1, 999); if (n === r.points) { field.value = n; return; } step(() => { d.now[own ? 'custom' : 'rules'][i].points = n; }); };
      field.addEventListener('change', () => set(field.value)); let entered = false; field.addEventListener('focus', () => { entered = true; field.select(); }); field.addEventListener('click', () => { if (entered) setTimeout(() => field.select()); entered = false; });   // Safari hebt die Auswahl beim Loslassen auf
      field.addEventListener('keydown', e => { if (e.key === 'Enter') field.blur(); }); field.style.width = `${String(r.points).length + .25}ch`; field.addEventListener('input', () => { field.style.width = `${Math.max(1, field.value.length) + .25}ch`; });
      return h('li', { class: own ? 'plate own' : 'plate' }, h('button', { class: 'grip', 'aria-label': `${label}: ${t('Profile_MoveCounter')}` }, image('ui_grip.svg', 22)), h('button', { class: 'plate-name', onclick: () => edit(i, own) }, h('b', null, label), h('small', null, detail(r, own))),
        h('span', { class: minus(r, own) ? 'plate-points minus' : 'plate-points' }, hold('−', 'fewer', -1, r, field, set), h('span', { class: 'value' }, minus(r, own) && h('i', { 'aria-hidden': 'true' }, '−'), field), hold('+', 'morePoints', 1, r, field, set)), round('ui_close.svg', t('takeOut', { name: label }), () => { step(() => { d.now[own ? 'custom' : 'rules'].splice(i, 1); }, t('removed', { name: label })); const left = plates.querySelectorAll('.plate'); (left[Math.min(i + (own ? d.now.rules.length : 0), left.length - 1)]?.querySelector('.bare') ?? undo).focus({ preventScroll: true }); }, 'bare'));
    };
    const list = (kind, own) => { const ul = h('ul', { class: 'plates' }, d.now[kind].map((r, i) => row(r, i, own))); sortable(ul, (from, to, keep) => { step(() => { const [x] = d.now[kind].splice(from, 1); d.now[kind].splice(to, 0, x); }); if (keep) plates.querySelectorAll(own ? '.own .grip' : '.plate:not(.own) .grip')[to]?.focus(); }); return ul; };
    const both = d.now.rules.length && d.now.custom.length, at = document.activeElement, held = plates.contains(at) && at.type === 'number' ? [...plates.querySelectorAll('input')].indexOf(at) : -1;
    plates.replaceChildren(...[!d.now.rules.length && !d.now.custom.length && h('p', { class: 'on-wood' }, t('Sets_EmptyText')), d.now.rules.length > 0 && list('rules', false), both && h('h2', { class: 'own-title' }, t('Rules_Own')), d.now.custom.length > 0 && list('custom', true)].filter(Boolean));
    if (held >= 0) plates.querySelectorAll('input')[held]?.focus({ preventScroll: true });
  }

  /** Tippen ändert um 1, halten zählt weiter, erst langsam, dann in Fünfern. Alles zusammen ist ein Schritt für „Rückgängig“. */
  function hold(sign, label, by, r, field, set) {
    const b = h('button', { 'aria-label': t(label), title: t('holdHint'), disabled: by < 0 ? r.points <= 1 : r.points >= 999 }, sign);
    let clock = 0, n = 0, value = 0;
    const show = () => { field.value = value; field.style.width = `${String(value).length + .25}ch`; };
    const more = () => { n++; value = clamp(n < 9 ? value + by : (by > 0 ? Math.floor(value / 5) + 1 : Math.ceil(value / 5) - 1) * 5, 1, 999); show(); clock = setTimeout(more, n < 9 ? 150 : 110); };
    const stop = () => { clearTimeout(clock); clock = 0; };
    b.addEventListener('pointerdown', e => { if (e.button) return; n = 0; value = r.points; clock = setTimeout(more, 420); });
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(type, () => { const held = n > 0; stop(); if (held) set(value); });
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', () => { if (n > 0) { n = 0; return; } const kind = by < 0 ? 0 : 1, at = [...plates.querySelectorAll('.plate-points')].indexOf(b.closest('.plate-points')); set(r.points + by); plates.querySelectorAll('.plate-points')[at]?.querySelectorAll('button')[kind]?.focus({ preventScroll: true }); });
    return b;
  }

  async function edit(i, own) {
    if (own) { const next = await ownRule(d.now.custom[i]); if (next) step(() => { d.now.custom[i] = next; }); return; }
    const r = d.now.rules[i], rule = RULES.get(r.id), next = await ask(close => { const sec = r.id === 'max_turn_duration' && h('input', { type: 'number', min: 30, max: 3600, step: 10, value: r.seconds, 'aria-label': t('secondsWord') }); return [h('h2', null, say(rule?.name)), h('p', { class: 'muted' }, say(rule?.text)), needs(rule), sec && h('label', { class: 'line-field' }, t('secondsWord'), sec), h('div', { class: 'even' }, h('button', { class: 'gold', onclick: () => close(sec ? clamp(Math.round(Number(sec.value)) || 300, 30, 3600) : true) }, t('done')))]; });
    if (typeof next === 'number' && next !== r.seconds) step(() => { d.now.rules[i].seconds = next; });
  }
  async function add() {
    const used = new Set(d.now.rules.map(r => r.id)), pick = await ask(close => {
      const list = h('ul', { class: 'rule-list' }), find = h('input', { type: 'text', placeholder: t('Sets_SearchRule'), 'aria-label': t('Sets_SearchRule'), autocomplete: 'off', oninput: () => fill() });
      const fill = () => { const q = find.value.trim().toLowerCase(), hits = CATALOG.rules.filter(r => !used.has(r.id) && (!q || (say(r.name) + ' ' + say(r.short)).toLowerCase().includes(q))); list.replaceChildren(...(hits.length ? hits.map(r => h('li', null, h('button', { onclick: () => close(r.id) }, h('span', { class: 'texts' }, h('span', null, say(r.name)), h('small', null, say(r.short))), h('b', { class: r.penalty ? 'digits soft' : 'digits gold-text' }, signed(r.points, r.penalty))))) : [h('li', { class: 'muted' }, t('Sets_NoHits'))])); };
      fill();
      return [h('h2', null, t('Sets_AddRule')), find, h('button', { class: 'own-new', onclick: () => close('own') }, image('ui_plus.svg', 22), t('Rules_New')), list, h('button', { onclick: () => close() }, t('Profile_Cancel'))];
    });
    if (!pick) return;
    if (pick === 'own') { const next = await ownRule(null); if (next) step(() => { d.now.custom.push(next); }); } else step(() => { d.now.rules.push({ id: pick, points: RULES.get(pick).points, ...(pick === 'max_turn_duration' ? { seconds: 300 } : {}) }); });
  }

  // ── Probe ──
  function probe() {
    clearTimeout(timer);
    const mine = ++turn;
    if (!d.now.rules.length && !d.now.custom.length) { result = null; drawTrial(); return; }
    side.classList.add('waiting-trial');
    timer = setTimeout(async () => {
      try { const r = await call('trial', { rules: d.now.rules, custom: d.now.custom, ...(game ? { gameId: game } : {}) }); if (mine !== turn || !side.isConnected) return; result = r; drawTrial(); }
      catch (e) { if (mine !== turn || ctx.ended(e)) return; if (game && e.code === 'not_found') { game = null; return probe(); } side.replaceChildren(h('p', { class: 'muted' }, t('trialOff'))); }
      finally { if (mine === turn) side.classList.remove('waiting-trial'); }
    }, result ? 500 : 0);
  }
  const dateOf = iso => new Intl.DateTimeFormat(language(), { day: 'numeric', month: 'long' }).format(new Date(iso));
  /** Andere Spiele für die Probe, sobald der Server sie nennt. */
  function choice() {
    const list = (result.games ?? []).filter(g => g.known === undefined || g.known > 0 || g.id === result.game?.id);
    if (list.length < (result.game ? 2 : 1)) return null;
    const pick = h('select', { onchange: () => { game = pick.value; probe(); } }, !result.game && h('option', { value: '' }, '–'), list.map(g => { const o = h('option', { value: g.id }, [dateOf(g.startedAt), g.others?.length ? t('against', { names: people(g.others) }) : g.rounds > 0 && t(g.rounds === 1 ? 'round1' : 'rounds', { n: g.rounds }), g.total && t('trialKnown', { n: g.known, all: g.total })].filter(Boolean).join(' · ')); o.selected = g.id === result.game?.id; return o; }));
    return h('label', { class: 'trial-pick' }, t('trialPick'), pick);
  }
  const calm = (title, text) => side.replaceChildren(...[h('div', { class: 'trial-calm' }, image('ui_set_sanduhr.svg', 44), h('div', null, h('h2', { class: 'verdict' }, title), h('p', { class: 'muted' }, text)))].concat(result && choice() || []));
  function drawTrial() {
    side.classList.remove('waiting-trial');
    if (!d.now.rules.length && !d.now.custom.length) return calm(t('trialEmpty'), t('Sets_EmptyText'));
    if (!result) return;
    if (!result.game) return result.reason === 'unfinished' ? calm(t('trialThin'), t('trialUnfinished')) : result.reason === 'nothing_known' ? calm(t('trialThin'), t('trialUnknown')) : calm(t('trialNone'), t('trialNoneText'));
    const label = u => u.rule ? say(RULES.get(u.rule)?.name) : nameOf(d.now.custom[u.custom] ?? {}), date = dateOf(result.game.startedAt), known = result.rules.length, all = known + result.unknown.length;
    // Eine Aussage gibt es nur, wenn das Spiel zu genug Regeln etwas weiß und damit wirklich Punkte entstehen
    if (!known) return calm(t('trialThin'), t('trialNothing', { date }));
    if (known < Math.ceil(all / 3)) return calm(t('trialThin'), known > 3 ? t('trialFew', { date, n: known, all }) : t('trialLittle', { date, names: result.rules.map(r => label(r)).join(', ') }));
    if (result.players.every(p => p.after === 0)) return calm(t('trialZero'), t('trialZeroText', { date }));
    const first = result.players.filter(p => p.placeAfter === 1), was = result.players.filter(p => p.placeBefore === 1), tone = tones(result.players), same = first.length === 1 && was.length === 1 && was[0] === first[0];
    const [before, after] = t(first.length > 1 ? 'trialTie' : same ? 'trialSame' : 'trialWin').split('{name}');
    const verdict = first.length === result.players.length ? h('h2', { class: 'verdict' }, t('trialAll')) : first.length > 2 ? h('h2', { class: 'verdict' }, t('trialMany', { n: first.length }))
      : h('h2', { class: 'verdict' }, before, first.map((p, i) => [i > 0 && ` ${t('and')} `, h('span', { css: { color: tone.get(p.slot) } }, person(p.name))]), after);
    const moving = result.rules.filter(r => r.share > 0), colors = ['#F2C14E', '#8D6FD6', '#5C78C8', '#45C78B', '#E07A5F', '#4CC9D6', '#C5CF5A'], out = result.unknown.length;
    side.replaceChildren(...[h('p', { class: 'over' }, t('trialLead', { date })), verdict, slopes(result.players, tone),
      out > 0 && h('details', { class: 'missing' }, h('summary', null, t(out === 1 ? 'trialMissing1' : 'trialMissing', { n: out })), h('p', null, t('trialMissingText', { names: result.unknown.map(label).join(', ') }))),
      moving.length > 1 && h('div', { class: 'shares' }, h('h3', null, t('shareTitle')), h('div', { class: 'share-bar', role: 'img', 'aria-label': moving.map(r => `${label(r)} ${r.share} %`).join(', ') }, moving.map((r, i) => h('i', { css: { flex: `${r.share} 0 0`, background: colors[i % 7] } }, r.share >= 12 && `${r.share} %`))), h('ul', null, moving.slice(0, 7).map((r, i) => h('li', null, h('i', { css: { background: colors[i % 7] } }), label(r), ' ', h('small', null, `${r.share} %`)))), moving[0].share >= 40 && h('p', { class: 'insight' }, t('mostShare', { name: label(moving[0]) }))),
      choice()].filter(Boolean));
  }

  // ── Zettel, Freigabe, Speichern ──
  const drawPaper = () => { const page = sheet(d.now), all = [...page.querySelectorAll('li')], most = 12; if (all.length > most + 1) { all.slice(most).forEach(li => li.remove()); page.querySelector('ul').append(h('li', { class: 'rest-of' }, t('andMore', { n: all.length - most }))); } paper.replaceChildren(...page.childNodes); };
  function drawShare() {
    if (!d.id) return share.replaceChildren(h('p', { class: 'on-wood' }, t('privateHint')));
    const open = changed(), box = h('input', { type: 'checkbox', role: 'switch', id: 'share-set', disabled: open, onchange: async () => {
      if (!box.checked && d.subscribers > 0 && !await confirm(t('Follow_StopTitle'), words(d.subscribers === 1 ? 'Follow_StopText_One' : 'Follow_StopText', d.subscribers), t('Follow_Stop'), true)) { box.checked = true; return; }
      box.disabled = true;
      await send('shareRuleset', { id: d.id, base: d.version, on: box.checked });
    } });
    box.checked = d.shared;
    share.replaceChildren(h('div', { class: 'stay' }, box, h('div', null, h('label', { for: 'share-set' }, t('Follow_Share')), h('p', { class: 'small' }, t(open ? 'saveFirst' : d.shared ? 'sharedHint' : 'privateHint')))));
  }
  async function send(action, what, fresh) {
    try {
      const now = await call(action, what);
      if (draft !== d) return true;
      take(now);
      if (now.revived) { await isBack(now.name); return 'kept'; }
      return true;
    } catch (e) {
      if (ctx.ended(e)) return false;
      if (action === 'saveRuleset' && d.id && e.code === 'conflict') { const kept = await keepBoth(e.set); if (draft === d) bar(); return kept && 'kept'; }
      if (action === 'saveRuleset' && d.id && !fresh && e.code === 'not_found') { const { id, base, ...all } = what; const saved = await send(action, all, true); if (saved === true) await isBack(all.name); return saved && 'kept'; }
      if (e.code === 'conflict') await refresh(e.set); else ctx.toast(errorText(e.code));
      bar();
      return false;
    }
  }
  /** Holt den Stand vom Server in den Entwurf. */
  function take(now) {
    Object.assign(d, { id: now.id, version: now.version, shared: now.shared, subscribers: now.subscribers, saved: content(now), now: content(now), before: [] });
    ctx.put('ruleset', { id: now.id }, now); ctx.drop('rulesets');
    if (d.key !== now.id) { d.key = now.id; if (location.hash.startsWith('#ruleset/')) history.replaceState(null, '', '#ruleset/' + now.id); ctx.moved(); }
    if (draft === d) { name.value = d.now.name; stale.hidden = true; paint(); }
  }
  /** Zeigt den Stand vom Server. Kommt er aus einer neueren App, ist er hier nicht zu bearbeiten. */
  function show(now) {
    if (now.readable) return take(now);
    ctx.put('ruleset', { id: now.id }, now); ctx.drop('rulesets'); draft = null; ctx.redraw();
  }
  const told = (title, text, more) => ask(close => [h('h2', null, t(title)), h('p', { class: 'muted' }, text), more?.(close), h('button', { class: 'gold', onclick: () => close() }, t('done'))]);
  /** Anderswo geändert: Beide Fassungen bleiben. Zuerst die eigene als „Name (vom Portal)“ sichern, dann die andere zeigen. */
  async function keepBoth(theirs) {
    const mine = copy(d.now), tail = t('fromPortal'), bare = mine.name.endsWith(tail) ? mine.name.slice(0, -tail.length).trimEnd() : mine.name, title = bare.slice(0, 40 - tail.length - 1).trimEnd() + ' ' + tail;
    let own;
    try { own = await call('saveRuleset', { ...mine, name: title }); } catch (e) { ctx.error(e); return false; }   // der Entwurf bleibt offen, nichts geht verloren
    try { show(theirs ?? await call('ruleset', { id: d.id })); } catch { take(own); }
    ctx.drop('rulesets');
    if (await told('Sets_TwiceTitle', t('twiceText', { name: mine.name, copy: title }), close => h('button', { onclick: () => close('own') }, t('openOwn'))) === 'own') location.hash = '#ruleset/' + own.id;
    return true;
  }
  /** Anderswo gelöscht: Die Änderung gewinnt, das Set ist wieder da. */
  const isBack = name => told('goneTitle', t('goneText', { name }));
  /** Freigeben oder Löschen auf veraltetem Stand: nichts tun, den neuen zeigen. */
  async function refresh(theirs) { try { show(theirs ?? await call('ruleset', { id: d.id })); ctx.toast(t('changedElsewhere')); } catch (e) { ctx.error(e); } }
  async function store() {
    d.now.name = d.now.name.trim();
    if (!d.now.name) { ctx.toast(errorText('name_empty')); name.focus(); return false; }
    save.disabled = true;
    const done = await send('saveRuleset', { ...(d.id ? { id: d.id, base: d.version } : {}), ...d.now });
    if (done === true) ctx.toast(t(PREVIEW ? 'savedPreview' : 'Sets_Saved'));
    return !!done;
  }
  const remove = () => discard(ctx, { ...d, name: d.now.name }, refresh);
  ctx.leave(async () => { const what = await menu(t('Sets_LeaveTitle'), [[t('saveSet'), 'keep'], [t('Sets_Discard'), 'drop', true]], t('Sets_KeepEditing')); if (what === 'drop') { draft = null; return true; } return what === 'keep' && await store(); }, changed, hash => hash === '#ruleset/' + d.key);

  queueMicrotask(paint);
  document.fonts?.ready.then(() => fitName());
  const jump = to => () => document.getElementById(to)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  return [h('div', { class: 'bench-page' }, h('section', { class: 'shop bench', id: 'bench' }, h('div', { class: 'bench-in' }, h('a', { class: 'back', href: '#rulesets' }, image('ui_back.svg', 20), t('rulesetsNav')), h('div', { class: 'set-head' }, icon, h('h1', { tabindex: -1, class: 'hidden' }, d.now.name), name), stale,
      h('p', { class: 'on-wood' }, t('dragHint')), plates, h('button', { class: 'add-plate', onclick: add }, image('ui_plus.svg', 24), t('Sets_AddRule')), h('div', { class: 'bench-foot' }, share, gone)),
      h('div', { class: 'bench-bar' }, state, h('div', { class: 'bench-buttons' }, undo, h('button', { class: 'to-trial', onclick: jump('trial') }, t('toTrial')), save))),
    h('div', { class: 'bench-side' }, h('div', { class: 'side-in' }, side, h('section', { class: 'print-side' }, paper, h('div', { class: 'print-words' }, h('button', { class: 'ghost', onclick: () => print(d.now) }, t('cheat')), h('small', { class: 'muted' }, t('cheatHint')))), h('button', { class: 'to-rules', onclick: jump('bench') }, t('toRules')))))];
}

const needs = rule => { const all = (rule?.needs ?? []).filter(n => NEEDS[n]); return all.length > 0 && h('p', { class: 'gold-text small' }, all.map(n => words('Sets_NeedsShort', t('Sets_Need_' + NEEDS[n]))).join(', ')); };

/** Damals links, mit den neuen Regeln rechts. Jede Zeile ist ein Platz, die Linie zeigt, wer auf- oder absteigt; bei Gleichstand kreuzt sich nichts. */
function slopes(players, tone) {
  const ROW = 62, TOP = 44, H = TOP + players.length * ROW, y = i => TOP + (i + .5) * ROW, L = [...players].sort((a, b) => b.before - a.before || b.after - a.after || a.slot - b.slot), R = [...players].sort((a, b) => b.after - a.after || L.indexOf(a) - L.indexOf(b));
  const points = v => number(v).replace('-', '−'), short = name => { const c = Array.from(person(name)); return c.length > 13 ? c.slice(0, 12).join('').trimEnd() + '…' : c.join(''); };
  const side = (p, i, right) => { const lead = right && p.placeAfter === 1, value = s('text', { x: right ? 424 : 216, y: y(i) + 12, 'text-anchor': right ? 'start' : 'end', class: lead ? 'n lead' : 'n' }, points(p[right ? 'after' : 'before'])); value.style.fill = tone.get(p.slot); return [value, s('text', { x: right ? 640 : 0, y: y(i) + 9, 'text-anchor': right ? 'end' : 'start', class: lead ? 'lead' : '' }, short(p.name))]; };
  return s('svg', { viewBox: `0 0 640 ${H}`, class: 'slopes', role: 'img', 'aria-label': players.map(p => `${person(p.name)}: ${p.before} → ${p.after}`).join(', ') }, s('text', { x: 0, y: 20, class: 'side-word' }, t('beforeWord')), s('text', { x: 640, y: 20, 'text-anchor': 'end', class: 'side-word' }, t('afterWord')),
    [...players].sort((a, b) => b.placeAfter - a.placeAfter).map(p => { const a = y(L.indexOf(p)), b = y(R.indexOf(p)), path = s('path', { d: `M236 ${a}C320 ${a} 320 ${b} 404 ${b}`, class: p.placeAfter === 1 ? 'lead' : '' }); path.style.stroke = tone.get(p.slot); return path; }), L.map((p, i) => side(p, i, false)), R.map((p, i) => side(p, i, true)));
}

const chooseIcon = now => ask(close => [h('h2', null, t('Sets_IconTitle')), h('div', { class: 'icon-grid' }, CATALOG.icons.map(i => h('button', { 'aria-label': say(i.name), title: say(i.name), 'aria-pressed': String(i.id === now), onclick: () => close(i.id) }, image(i.file + '.svg', 32)))), h('button', { onclick: () => close() }, t('Profile_Cancel'))]);

/** Eigene Regel anlegen oder ändern. */
const ownRule = start => ask(close => {
  let c = copy(start ?? blank(CATALOG.triggers.find(x => x.id === 'PlayerDefeated')?.id ?? CATALOG.triggers[0].id)), touched = !!start?.name;
  const box = h('form', { class: 'own-form', onsubmit: e => { e.preventDefault(); close({ ...c, name: (c.name.trim() || suggested(c)).slice(0, 60) }); } });
  const num = (label, value, min, max, put, empty) => h('label', { class: 'line-field' }, label, h('input', { type: 'number', min, max, value: value ?? '', placeholder: empty ?? '', inputmode: 'numeric', required: !empty, onchange: e => { const v = e.target.value === '' && empty ? null : clamp(Math.round(Number(e.target.value)) || min, min, max); e.target.value = v ?? ''; put(v); auto(); } }));
  let name; const auto = () => { if (!touched) { c.name = suggested(c).slice(0, 60); name.value = c.name; } };
  function draw() {
    const x = TRIGGERS.get(c.trigger), groups = [...new Set(CATALOG.triggers.map(y => say(y.group)))];
    name = h('input', { type: 'text', maxlength: 60, value: c.name, 'aria-label': t('nameWord'), autocomplete: 'off', oninput: () => { c.name = name.value; touched = !!name.value; } });
    const what = h('select', { 'aria-label': t('whatCounts'), onchange: () => { const keep = { fromRound: c.fromRound, maxPerGame: c.maxPerGame, maxPerRound: c.maxPerRound, onlyFor: c.onlyFor, points: c.points, name: touched ? c.name : '' }; c = { ...blank(what.value), ...keep }; draw(); box.querySelector('select').focus(); } }, groups.map(g => h('optgroup', { label: g }, CATALOG.triggers.filter(y => say(y.group) === g).map(y => { const o = h('option', { value: y.id }, say(y.name)); o.selected = y.id === c.trigger; return o; }))));
    const minusBox = h('input', { type: 'checkbox', role: 'switch', onchange: () => { c.penalty = minusBox.checked; } }); minusBox.checked = c.penalty;
    const who = h('select', { 'aria-label': t('forWhom'), onchange: () => { c.onlyFor = who.value || null; } }, [['', t('everyone')], ['last', t('Cond_Pick_Last')], ['leader', t('Cond_Pick_Leader')]].map(([v, text]) => { const o = h('option', { value: v }, text); o.selected = (c.onlyFor ?? '') === v; return o; }));
    box.replaceChildren(...[h('h2', null, t(start ? 'Rules_Own' : 'Rules_New')), h('label', { class: 'line-field tall' }, t('whatCounts'), what), h('p', { class: 'muted small' }, say(x?.text)), needs(x), x?.threshold && num(say(x.threshold.label), c.threshold, 1, 999, v => { c.threshold = v; }), x?.count && num(say(x.count.label), c.count, 2, 10, v => { c.count = v; }),
      h('label', { class: 'line-field tall' }, t('nameWord'), name), num(t('perOne'), c.points, 1, 999, v => { c.points = v; }), h('label', { class: 'line-field' }, t('penaltyWord'), minusBox), h('h3', null, t('conditions')), num(t('Cond_FromRound'), c.fromRound, 2, 20, v => { c.fromRound = v; }, t('always')), num(t('Cond_MaxPerRound'), c.maxPerRound, 1, 10, v => { c.maxPerRound = v; }, '∞'), num(t('Cond_MaxPerGame'), c.maxPerGame, 1, 20, v => { c.maxPerGame = v; }, '∞'), h('label', { class: 'line-field tall' }, t('forWhom'), who),
      h('div', { class: 'even' }, h('button', { type: 'button', onclick: () => close() }, t('Profile_Cancel')), h('button', { class: 'gold', type: 'submit' }, t(start ? 'done' : 'addWord')))].filter(Boolean));
    auto();
  }
  draw();
  return box;
});

// ── Spickzettel ─────────────────────────────────────────────────────────
function sheet(set) {
  const line = (r, own) => h('li', null, h('span', null, h('b', null, title(r, own)), h('small', null, detail(r, own))), h('strong', { class: 'digits' }, signed(r.points, minus(r, own))));
  return h('div', { class: 'sheet' }, h('h2', null, set.name || t('Sets_NewName')), h('ul', null, set.rules.map(r => line(r, false)), set.custom.map(r => line(r, true))));
}
/** Aufsteller: ein Blatt A4, in der Mitte gefaltet; die obere Hälfte steht auf dem Kopf, so lesen beide Tischseiten mit. */
function print(set) {
  document.querySelector('.print-page')?.remove();
  // Zeilen, die sicher auf ein halbes Blatt passen; lange Namen brauchen in zwei Spalten zwei Zeilen
  const all = set.rules.length + set.custom.length, n = all + (all > 9 ? 2 * set.custom.filter(c => nameOf(c).length > 30).length : 0), size = n <= 7 ? 's' : n <= 9 ? 'm' : n <= 22 ? 'l' : n <= 34 ? 'xl' : 'list', page = h('div', { class: 'print-page ' + size }, size === 'list' ? sheet(set) : [sheet(set), sheet(set)]);
  document.body.append(page);
  addEventListener('afterprint', () => page.remove(), { once: true });
  document.fonts.ready.then(() => window.print());
}
