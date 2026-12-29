// Regelset-Werkstatt: bauen, proben, drucken. Regeln, Auslöser, Vorlagen und Symbole kommen aus der App (catalog.js).
import { call, PREVIEW } from './api.js';
import { seat } from './art.js';
import { CATALOG } from './catalog.js';
import { ask, confirm, menu } from './dialog.js';
import { h, s } from './dom.js';
import { image } from './field.js';
import { sortable } from './sort.js';
import { errorText, language, number, person, t } from './text.js';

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
  const d = draft, stale = h('p', { class: 'stale', role: 'status', hidden: !data || !d.id || data.version === d.version }, t('staleHint')); let result = null, timer = null, turn = 0;
  const plates = h('div'), side = h('section', { class: 'trial', 'aria-live': 'polite' }), paper = h('div', { class: 'paper' }), share = h('div', { class: 'share-box' }), save = h('button', { class: 'cta', onclick: () => store() }), undo = round('ui_undo.svg', t('Sets_Undo'), () => { d.now = d.before.pop(); name.value = d.now.name; paint(); });
  const name = h('input', { type: 'text', class: 'set-name', maxlength: 40, value: d.now.name, 'aria-label': t('nameOfSet'), spellcheck: 'false', autocomplete: 'off', oninput: () => { d.now.name = name.value; bar(); drawPaper(); } });
  const icon = h('button', { class: 'set-icon head-icon', 'aria-label': t('Sets_Icon'), title: t('Sets_Icon'), onclick: async () => { const pick = await chooseIcon(d.now.icon); if (pick) step(() => { d.now.icon = pick; }); } });
  /** Jede Änderung ist ein Schritt, der sich zurücknehmen lässt. */
  const step = change => { d.before.push(copy(d.now)); if (d.before.length > 60) d.before.shift(); change(); paint(); };

  const gone = h('button', { class: 'danger', onclick: () => remove() }, t('deleteSet'));
  function bar() {
    gone.hidden = !d.id;
    const empty = !d.now.rules.length && !d.now.custom.length, same = d.id && !changed();
    save.textContent = t(same ? 'noChange' : d.shared ? 'saveSetShared' : 'saveSet'); save.disabled = same || empty; save.title = empty ? t('noRule') : ''; undo.disabled = !d.before.length;
    drawShare();
  }
  function paint() { icon.replaceChildren(iconOf(d.now.icon, 40)); drawPlates(); bar(); drawPaper(); probe(); }

  function drawPlates(focus) {
    const unknown = new Set((result?.unknown ?? []).map(u => u.rule ?? u.custom));
    const row = (r, i, own) => {
      const label = title(r, own), field = h('input', { type: 'number', min: 1, max: 999, value: r.points, inputmode: 'numeric', 'aria-label': t('pointsOf', { name: label }) }), set = v => { const n = clamp(Math.round(Number(v)) || 1, 1, 999); if (n === r.points) { field.value = n; return; } step(() => { d.now[own ? 'custom' : 'rules'][i].points = n; }); };
      field.addEventListener('change', () => set(field.value)); field.addEventListener('focus', () => field.select()); field.style.width = `${String(r.points).length + .25}ch`; field.addEventListener('input', () => { field.style.width = `${Math.max(1, field.value.length) + .25}ch`; });
      const known = !unknown.has(own ? i : r.id);
      return h('li', { class: `plate ${own ? 'own' : ''} ${known ? '' : 'later'}` }, h('button', { class: 'grip', 'aria-label': `${label}: ${t('Profile_MoveCounter')}` }, image('ui_grip.svg', 22)), h('button', { class: 'plate-name', onclick: () => edit(i, own) }, h('b', null, label), h('small', null, known ? detail(r, own) : t('later'))),
        h('span', { class: minus(r, own) ? 'plate-points minus' : 'plate-points' }, h('button', { 'aria-label': t('fewer'), disabled: r.points <= 1, onclick: () => set(r.points - 1) }, '−'), h('span', { class: 'value' }, minus(r, own) && h('i', { 'aria-hidden': 'true' }, '−'), field), h('button', { 'aria-label': t('morePoints'), disabled: r.points >= 999, onclick: () => set(r.points + 1) }, '+')), round('ui_close.svg', t('takeOut', { name: label }), () => step(() => { d.now[own ? 'custom' : 'rules'].splice(i, 1); }), 'bare'));
    };
    const list = (kind, own) => { const ul = h('ul', { class: 'plates' }, d.now[kind].map((r, i) => row(r, i, own))); sortable(ul, (from, to, keep) => { step(() => { const [x] = d.now[kind].splice(from, 1); d.now[kind].splice(to, 0, x); }); if (keep) plates.querySelectorAll(own ? '.own .grip' : '.plate:not(.own) .grip')[to]?.focus(); }); return ul; };
    const both = d.now.rules.length && d.now.custom.length, at = document.activeElement, held = plates.contains(at) && at.type === 'number' ? [...plates.querySelectorAll('input')].indexOf(at) : -1;
    plates.replaceChildren(...[!d.now.rules.length && !d.now.custom.length && h('p', { class: 'on-wood' }, t('Sets_EmptyText')), d.now.rules.length > 0 && list('rules', false), both && h('h2', { class: 'own-title' }, t('Rules_Own')), d.now.custom.length > 0 && list('custom', true)].filter(Boolean));
    if (held >= 0) plates.querySelectorAll('input')[held]?.focus({ preventScroll: true });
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
      try { const r = await call('trial', { rules: d.now.rules, custom: d.now.custom }); if (mine !== turn || !side.isConnected) return; const before = JSON.stringify(result?.unknown); result = r; drawTrial(); if (JSON.stringify(r.unknown) !== before && !plates.querySelector('.held')) drawPlates(); }
      catch (e) { if (mine !== turn || ctx.ended(e)) return; side.replaceChildren(h('p', { class: 'muted' }, t('trialOff'))); }
      finally { if (mine === turn) side.classList.remove('waiting-trial'); }
    }, result ? 500 : 0);
  }
  function drawTrial() {
    side.classList.remove('waiting-trial');
    if (!d.now.rules.length && !d.now.custom.length) return side.replaceChildren(h('h2', { class: 'verdict' }, t('trialEmpty')));
    if (!result) return;
    if (!result.game) return side.replaceChildren(h('h2', { class: 'verdict' }, t('trialNone')), h('p', { class: 'muted' }, t('trialNoneText')));
    const first = result.players.filter(p => p.placeAfter === 1), was = result.players.filter(p => p.placeBefore === 1), tone = toneOf(result.players), names = first.map(p => person(p.name));
    const same = first.length === 1 && was.length === 1 && was[0] === first[0], [before, after] = t(first.length > 1 ? 'trialTie' : same ? 'trialSame' : 'trialWin').split('{name}');
    const verdict = h('h2', { class: 'verdict' }, before, first.map((p, i) => [i > 0 && (i === first.length - 1 ? ` ${t('and')} ` : ', '), h('span', { css: { color: tone.get(p.slot) } }, names[i])]), after);
    const label = u => u.rule ? say(RULES.get(u.rule)?.name) : nameOf(d.now.custom[u.custom] ?? {}), date = new Intl.DateTimeFormat(language(), { day: 'numeric', month: 'long' }).format(new Date(result.game.startedAt)), moving = result.rules.filter(r => r.share > 0), colors = ['#F2C14E', '#8D6FD6', '#5C78C8', '#45C78B', '#E07A5F', '#4CC9D6', '#C5CF5A'];
    side.replaceChildren(...[h('p', { class: 'over' }, t('trialLead', { date })), verdict, slopes(result.players, tone), result.unknown.length > 0 && h('p', { class: 'muted' }, t('unknownRules', { names: result.unknown.map(label).join(', ') })),
      moving.length > 0 && h('div', { class: 'shares' }, h('h3', null, t('shareTitle')), h('div', { class: 'share-bar', role: 'img', 'aria-label': moving.map(r => `${label(r)} ${r.share} %`).join(', ') }, moving.map((r, i) => h('i', { css: { flex: `${r.share} 0 0`, background: colors[i % 7] } }, r.share >= 9 && `${r.share} %`))), h('ul', null, moving.slice(0, 7).map((r, i) => h('li', null, h('i', { css: { background: colors[i % 7] } }), label(r), ' ', h('small', null, `${r.share} %`)))), moving[0].share >= 40 && h('p', { class: 'insight' }, t('mostShare', { name: label(moving[0]) })))].filter(Boolean));
  }

  // ── Zettel, Freigabe, Speichern ──
  const drawPaper = () => paper.replaceChildren(...sheet(d.now).childNodes);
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
  return [h('div', { class: 'bench-page' }, h('section', { class: 'shop bench' }, h('a', { class: 'back', href: '#rulesets' }, image('ui_back.svg', 20), t('rulesetsNav')), h('div', { class: 'set-head' }, icon, h('h1', { tabindex: -1, class: 'hidden' }, d.now.name), name, undo), stale, h('p', { class: 'on-wood' }, t('dragHint')), plates, h('button', { class: 'add-plate', onclick: add }, image('ui_plus.svg', 24), t('Sets_AddRule')), h('div', { class: 'bench-foot' }, save, share, gone)),
    h('div', { class: 'bench-side' }, side, h('section', { class: 'print-side' }, paper, h('button', { class: 'ghost', onclick: () => print(d.now) }, t('cheat')), h('small', { class: 'muted' }, t('cheatHint')))))];
}

const needs = rule => { const all = (rule?.needs ?? []).filter(n => NEEDS[n]); return all.length > 0 && h('p', { class: 'gold-text small' }, all.map(n => words('Sets_NeedsShort', t('Sets_Need_' + NEEDS[n]))).join(', ')); };
const toneOf = players => { const map = new Map(); let i = 1; for (const p of players) map.set(p.slot, p.me ? seat(0) : seat(i++)); return map; };

/** Damals links, mit den neuen Regeln rechts; beide Seiten im selben Maßstab. */
function slopes(players, tone) {
  const all = players.flatMap(p => [p.before, p.after]), low = Math.min(0, ...all), high = Math.max(1, ...all), H = 400, y = v => 66 + (1 - (v - low) / (high - low || 1)) * (H - 96);
  const spread = side => { const list = players.map(p => ({ p, y: y(p[side]) })).sort((a, b) => a.y - b.y || a.p.slot - b.p.slot); for (let i = 1; i < list.length; i++) list[i].y = Math.max(list[i].y, list[i - 1].y + 46); const over = Math.max(0, list.at(-1).y - H + 14); return new Map(list.map(x => [x.p.slot, x.y - over])); };
  const L = spread('before'), R = spread('after'), text = (p, side, top) => { const right = side === 'after', lead = right && p.placeAfter === 1, n = s('tspan', { class: 'n' }, number(p[side]).replace('-', '−')); n.style.fill = tone.get(p.slot); const name = s('tspan', { dx: right ? 12 : 0 }, person(p.name).slice(0, 14)); if (!right) n.setAttribute('dx', 12); return s('text', { x: right ? 412 : 208, y: top + 11, 'text-anchor': right ? 'start' : 'end', class: lead ? 'lead' : '' }, right ? [n, name] : [name, n]); };
  return s('svg', { viewBox: `0 0 640 ${H}`, class: 'slopes', role: 'img', 'aria-label': players.map(p => `${person(p.name)}: ${p.before} → ${p.after}`).join(', ') }, s('text', { x: 208, y: 16, 'text-anchor': 'end', class: 'side-word' }, t('beforeWord')), s('text', { x: 412, y: 16, class: 'side-word' }, t('afterWord')),
    [...players].sort((a, b) => b.placeAfter - a.placeAfter).map(p => { const a = L.get(p.slot), b = R.get(p.slot), path = s('path', { d: `M222 ${a}C310 ${a} 310 ${b} 398 ${b}`, class: p.placeAfter === 1 ? 'lead' : '' }); path.style.stroke = tone.get(p.slot); return path; }), players.map(p => [text(p, 'before', L.get(p.slot)), text(p, 'after', R.get(p.slot))]));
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
