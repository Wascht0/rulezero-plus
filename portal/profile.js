// Profil wie in der App: Übersicht (ProfileTab), „Karte und Farben“ (PlayerProfilePage), „Farben“ (PlayerColorsPage), Kartensuche (CardSearchPage).
// Gleiche Reihenfolge, gleiche Wörter, gleiches Verhalten: Schalter und Karten gelten sofort, Farben erst mit „Übernehmen“.
import { call, PREVIEW } from './api.js';
import { search } from './cards.js';
import { ask, confirm, menu, picture as wholeCard, prompt } from './dialog.js';
import { h } from './dom.js';
import { CARD, counterIcon, credit, image, mana, pixelsOf, playerField, readCounters, toneFor, writeCounters } from './field.js';
import { best, BLACK, choices, ColorDraft, colorName, fromHsv, hex, hsv, INK, IVORY, mix, PARTS, ratio, rgb, SEATS, seen, shownPart, suggest } from './look.js';
import { errorText, number, percent, t } from './text.js';

const part = p => 'Colors_Part_' + { field: 'Field', text: 'Text', chip: 'Chip', chipText: 'ChipText' }[p];
const words = (key, ...values) => values.reduce((text, v, i) => text.replace(`{${i}}`, v), t(key));
const colorsOf = me => Object.fromEntries(PARTS.map(p => [p, me.colors[p]?.toUpperCase() ?? null]));
const nameOf = color => { const [name, shade] = colorName(color), word = t('Color_Name_' + name); return shade ? words('Color_Shade_' + shade, word) : word; };
export const lookOf = me => ({ name: me.name, ...me.profile, colors: colorsOf(me) });

// ── Bausteine wie Ui der App ────────────────────────────────────────────
const section = (text, extra) => h('div', { class: 'ui-section' }, h('h2', null, text), extra);
const round = (icon, label, onclick, cls = '') => h('button', { class: 'round ' + cls, 'aria-label': label, title: label, onclick }, image(icon, 22));
const texts = (title, hint) => h('span', { class: 'texts' }, h('span', null, title), hint && h('small', null, hint));
const linkRow = (title, hint, icon, onclick) => h('button', { class: 'ui-card link-row', onclick }, icon && image(icon, 24), texts(title, hint), image('ui_chevron.svg', 18));
const toggle = (on, label, change, id) => { const box = h('input', { type: 'checkbox', role: 'switch', 'aria-label': label, id, onchange: () => change(box.checked, box) }); box.checked = on; return box; };
const art = (card, cls = '') => card?.image && CARD.test(card.image.url) ? h('img', { class: 'art-tile ' + cls, src: card.image.url, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', crossorigin: 'anonymous' }) : h('span', { class: 'art-tile none ' + cls }, image('ui_cards.svg', 30));
const credits = card => card?.image && h('small', { class: 'credit' }, credit([card.image.artist]));
const back = (ctx, to, title, extra) => h('div', { class: 'page-head' }, h('a', { class: 'round', href: to, 'aria-label': t('back') }, image('ui_back.svg', 24)), h('h1', { tabindex: -1 }, title), extra);

/** Speichern mit dem Stand, von dem die Seite ausging. Hat ein anderes Gerät dasselbe geändert, gewinnt nichts still: neu laden und sagen. */
async function save(ctx, change, groups, action = 'saveProfile') {
  const me = ctx.me(), base = Object.fromEntries(groups.map(g => [g, me.base?.[g]]));
  try {
    const now = await call(action, { ...change, ...(groups.length ? { base } : {}) });
    ctx.took(now);
    return null;
  } catch (e) {
    if (ctx.ended(e)) return e.code;
    if (e.code === 'conflict') { await ctx.reload(); ctx.toast(t('changedElsewhere')); } else if (!e.code.startsWith('name_')) ctx.toast(errorText(e.code));
    return e.code;
  }
}

// ── Übersicht ───────────────────────────────────────────────────────────
function shade(field) {
  for (let dim = .35; ; dim += .05) { const c = mix(field, BLACK, dim); if (dim >= .9 || ratio(c, IVORY) >= 5) return hex(c); }
}
export function overview(ctx, me, stats) {
  const look = lookOf(me), field = rgb(look.colors.field) ?? SEATS[0], ink = hex(best(field, IVORY, INK)), dark = shade(field), dots = h('span', { class: 'dots' });
  const paint = tone => { const s = seen(look.colors, look.dim, tone); dots.replaceChildren(...[s.field, s.text, s.chipSeen].map(c => h('i', { css: { background: hex(c) } }))); };
  paint(null);
  if (look.cardAsBackground) toneFor([look.commander?.image?.url, look.partner?.image?.url]).then(tone => tone && paint(tone));
  const rename = () => prompt(t('Profile_Rename_Title'), t('Profile_Rename_Message'), t('Profile_Save'), me.name, async name => {
    if (name === me.name) return null;
    const why = await save(ctx, { name }, ['name']);
    if (why) return why === 'conflict' ? null : errorText(why);
    ctx.toast(t(PREVIEW ? 'savedPreview' : 'saved'));
    ctx.redraw();
    return null;
  });
  const hero = h('section', { class: 'hero-card', css: { background: hex(field), color: ink } },
    h('div', { class: 'hero-top' }, look.commander?.image ? art(look.commander) : h('span', { class: 'letter' }, [...me.name][0]),
      h('div', { class: 'texts' }, h('h2', { class: me.name.length > 14 ? 'long' : '' }, me.name), look.commander && h('span', null, [look.commander.name, look.partner?.name].filter(Boolean).join(' + ')), look.commander && mana(look.commander.mana, 18), credits(look.commander)),
      h('button', { class: 'round', css: { background: dark }, 'aria-label': t('Profile_Rename_Title'), title: t('Profile_Rename_Title'), onclick: rename }, image('ui_edit.svg', 22))),
    h('a', { class: 'hero-foot', href: '#look', css: { background: dark } }, image('ui_cards.svg', 22), h('span', { class: 'grow' }, t('Profile_LookRow')), dots, image('ui_chevron.svg', 18)));
  const line = stats.games ? `${number(stats.games)} ${t(stats.games === 1 ? 'game1' : 'games')}, ${number(stats.wins)} ${t(stats.wins === 1 ? 'win1' : 'wins')}, ${percent(stats.wins, stats.games)}` : t('Profile_NoGames');
  return [h('h1', { tabindex: -1, class: 'page-title' }, t('Home_Tab_Profile')), h('div', { class: 'two-pane' },
    h('div', { class: 'pane' }, hero, h('div', { class: 'ui-card list' }, h('a', { class: 'row', href: '#stats' }, ctx.icon('stats', 24), texts(t('Home_Tab_Stats'), line), image('ui_chevron.svg', 18)))),
    h('div', { class: 'pane' }, ctx.can('privacy') && me.privacy && [section(t('Profile_Privacy')), privacy(ctx, me)], section(t('session')), ctx.session(me), section(t('onlyInApp')), h('p', { class: 'ui-card muted' }, t(ctx.can('privacy') ? 'onlyInAppShort' : 'onlyInAppText')), h('button', { class: 'wide-button', onclick: ctx.logout }, t('logout'))))];
}

/** Dieselben Schalter wie PrivacyCard der App, gelten sofort. */
function privacy(ctx, me) {
  let queue = Promise.resolve();
  const now = { ...me.privacy }, store = change => { Object.assign(now, change); queue = queue.then(async () => { if (await save(ctx, { privacy: change }, ['privacy']) && ctx.at('profile')) ctx.redraw(); }); return queue; };
  const who = h('button', { class: 'row seat-rule' }), show = () => { const f = now.seat === 'friends'; who.replaceChildren(texts(t('Profile_WhoSeats'), t(f ? 'Profile_WhoSeats_FriendsHint' : 'Profile_WhoSeats_AllHint')), h('b', { class: 'gold-text' }, t(f ? 'Profile_WhoSeats_Friends' : 'Profile_WhoSeats_All')), image('ui_chevron.svg', 18)); };
  who.onclick = async () => { const pick = await menu(t('Profile_WhoSeats'), [[t('Profile_WhoSeats_All'), 'all'], [t('Profile_WhoSeats_Friends'), 'friends']]); if (!pick || pick === now.seat) return; store({ seat: pick }); show(); };
  show();
  return h('div', { class: 'ui-card list' }, who, [['online', 'OnlineStatus'], ['stats', 'Stats'], ['remoteEdit', 'RemoteEdit'], ['groupInvites', 'AllowGroupInvites']].map(([field, key]) =>
    h('label', { class: 'row' }, texts(t('Profile_Privacy_' + key), t(`Profile_Privacy_${key}Desc`)), toggle(now[field], t('Profile_Privacy_' + key), on => store({ [field]: on }), 'privacy-' + field))));
}

// ── Karte und Farben ────────────────────────────────────────────────────
export function lookPage(ctx, me) {
  const look = lookOf(me), notes = [];
  const field = playerField((s, tone) => notes.forEach(f => f(s, tone)));
  field.show(look);
  const apply = async (change, groups) => { const why = await save(ctx, change, groups); if (ctx.at('look')) ctx.redraw(); return why; };

  const commanderCard = (label, card, buttons) => h('div', { class: 'ui-card commander' }, art(card), h('div', { class: 'texts' }, h('small', null, label), h('b', { class: 'title' }, card.name), mana(card.mana), credits(card)), h('div', { class: 'buttons' }, buttons));
  const go = to => () => { location.hash = to; };
  const { commander, partner } = look, cards = commander
    ? [commanderCard(t('Profile_Commander'), commander, round('ui_edit.svg', t('Profile_CommanderEdit'), go('#cards'))),
      partner ? commanderCard(t('Profile_Partner'), partner, [round('ui_edit.svg', t('Profile_PartnerEdit'), go('#cards/partner')), round('ui_trash.svg', `${t('Profile_PartnerRemove')}: ${partner.name}`, () => apply({ partner: null }, ['card']))])
        : linkRow(t('Profile_PartnerAdd'), t('Profile_PartnerHint'), 'ui_plus.svg', go('#cards/partner'))]
    : [linkRow(t('Profile_ChooseCard'), t('Profile_ChooseCardHint'), 'ui_cards.svg', go('#cards'))];

  if (commander?.image) {
    const slider = h('input', { type: 'range', min: 0, max: 1, step: .01, 'aria-label': t('Profile_Dim') }), value = h('span', { class: 'percent' }), note = h('small', { hidden: true }, t('Profile_Dim_Floor'));
    const mark = () => { const min = Number(slider.min); value.textContent = percent(slider.value, 1); slider.style.setProperty('--fill', `${100 * (slider.value - min) / (1 - min || 1)}%`); };
    slider.addEventListener('input', () => { mark(); field.show({ ...field.look, dim: Number(slider.value) }); });
    slider.addEventListener('change', async () => { const dim = Number(slider.value); if (await save(ctx, { dim }, ['dim'])) ctx.redraw(); });
    let floor = -1;
    notes.push((s, tone) => { note.hidden = !tone || !s.needsDim; if (floor === s.dimFloor) return; floor = s.dimFloor; slider.min = Math.min(.99, floor); slider.value = Math.max(floor, field.look.dim); mark(); });
    slider.value = look.dim; mark();
    cards.push(h('div', { class: 'ui-card background' }, h('label', { class: 'row' }, h('span', { class: 'grow' }, t('Profile_Style_AsBackground')), toggle(look.cardAsBackground, t('Profile_Style_AsBackground'), on => apply({ cardAsBackground: on }, ['picture']))),
      look.cardAsBackground && [h('div', { class: 'row dim' }, h('span', null, t('Profile_Dim')), slider, value), note]));
  }

  const dots = h('span', { class: 'dots big' });
  notes.push(s => dots.replaceChildren(...PARTS.map(p => h('i', { css: { background: hex(shownPart(s, p)) } }))));
  const colors = h('a', { class: 'ui-card link-row', href: '#colors' }, texts(t('Colors_Open'), t(commander ? 'Colors_OpenHint' : 'Colors_OpenHintPlain')), dots, image('ui_chevron.svg', 18));

  return [back(ctx, '#profile', t('Profile_LookTitle')), h('div', { class: 'two-pane look' },
    h('div', { class: 'pane' }, h('div', { class: 'stick' }, commander || true ? h('button', { class: 'preview-button', 'aria-label': t(commander ? 'Profile_Style_ChangeCard' : 'Profile_ChooseCard'), onclick: go('#cards') }, field.box) : field.box), cards, section(t('Profile_Colors')), colors),
    h('div', { class: 'pane' }, section(t('Profile_Counters')), h('p', { class: 'muted small' }, t('Profile_CountersHint')), counters(ctx, look, field), styles(ctx, me)))];
}

function counters(ctx, look, field) {
  const list = h('ul', { class: 'ui-card counters' });
  let { order, hidden } = readCounters(look.counters), queue = Promise.resolve();
  // Schnelle Tipps nacheinander speichern: Jede Änderung geht vom Stand der vorigen aus
  const store = () => { const now = writeCounters(order, hidden); field.show({ ...field.look, counters: now }); queue = queue.then(async () => { if (await save(ctx, { counters: now }, ['counters']) && ctx.at('look')) ctx.redraw(); }); };
  const move = (from, to, focus) => { if (to < 0 || to >= order.length || to === from) return; const kind = order[from]; order.splice(from, 1); order.splice(to, 0, kind); fill(); if (focus) list.children[to].querySelector('.grip').focus(); store(); };
  const fill = () => list.replaceChildren(...order.map((kind, i) => {
    const name = t('Counter_' + kind), hint = kind === 'Tax' ? t('Counter_TaxHint') : null;
    const grip = h('button', { class: 'grip', 'aria-label': `${name}: ${t('Profile_MoveCounter')}` }, image('ui_grip.svg', 22)), row = h('li', null, image(counterIcon(kind), 26), h('label', { class: 'grow texts', for: 'counter-' + kind }, h('span', null, name), hint && h('small', null, hint)), toggle(!hidden.has(kind), name, on => { if (on) hidden.delete(kind); else hidden.add(kind); store(); }, 'counter-' + kind), grip);
    grip.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); move(i, i + (e.key === 'ArrowUp' ? -1 : 1), true); } });
    grip.addEventListener('pointerdown', e => {
      e.preventDefault(); grip.setPointerCapture(e.pointerId);
      const top = e.clientY, high = row.offsetHeight; let to = i, moved = false;
      row.classList.add('drag');
      const slide = m => { const y = m.clientY - top; moved ||= Math.abs(y) > 4; row.style.transform = `translateY(${y}px)`; to = Math.min(order.length - 1, Math.max(0, i + Math.round(y / high)));
        [...list.children].forEach((other, j) => { if (other !== row) other.style.transform = `translateY(${i < to && j > i && j <= to ? -high : i > to && j < i && j >= to ? high : 0}px)`; }); };
      const end = async stop => { grip.removeEventListener('pointermove', slide); grip.removeEventListener('pointerup', end); grip.removeEventListener('pointercancel', end); row.classList.remove('drag'); for (const x of list.children) x.style.transform = '';
        if (moved) { if (stop.type === 'pointerup') move(i, to); return; }
        const step = await menu(name, [i > 0 && [t('Profile_MoveUp'), -1], i < order.length - 1 && [t('Profile_MoveDown'), 1]].filter(Boolean)); if (step) move(i, i + step, true); };
      grip.addEventListener('pointermove', slide); grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
    });
    return row;
  }));
  fill();
  return list;
}

function styles(ctx, me) {
  const all = me.profile.styles ?? [], base = ['card', 'picture', 'dim', ...PARTS];
  const keep = () => prompt(t('Profile_StyleSet_SaveTitle'), t('Profile_StyleSet_SaveMessage'), t('Profile_Save'), '', async name => { const why = await save(ctx, { name }, ['styles'], 'saveStyle'); if (why && why !== 'conflict') return errorText(why); if (ctx.at('look')) ctx.redraw(); return null; });
  const rows = all.map(set => {
    const s = seen(set.colors, 1, null);
    return h('li', null, h('button', { class: 'style', 'aria-label': words('Profile_ApplyStyle', set.name), onclick: async () => { await save(ctx, { id: set.id }, base, 'applyStyle'); if (ctx.at('look')) ctx.redraw(); } },
      h('span', { class: 'sample', css: { background: hex(s.field), color: hex(s.text) } }, h('b', null, '40'), h('i', { css: { background: hex(s.chipSeen), color: hex(s.chipText) } }, '3')), texts(set.name, [set.commander?.name ?? set.commander, set.partner?.name ?? set.partner].filter(Boolean).join(' + ') || null)),
    round('ui_trash.svg', `${t('Profile_StyleSet_DeleteAccept')}: ${set.name}`, async () => { if (await confirm(t('Profile_StyleSet_DeleteTitle'), t('Profile_StyleSet_DeleteMessage'), t('Profile_StyleSet_DeleteAccept'), true)) { await save(ctx, { id: set.id }, [], 'deleteStyle'); if (ctx.at('look')) ctx.redraw(); } }, 'bare'));
  });
  return [section(t('Profile_Styles'), h('button', { class: 'small-button', onclick: keep }, t('Profile_StyleSet_Save'))), rows.length ? h('ul', { class: 'ui-card list styles' }, rows) : h('p', { class: 'ui-card muted' }, t('Profile_StyleSet_Empty'))];
}

// ── Farben ──────────────────────────────────────────────────────────────
let draft = null, active = 'text';
export const colorsDirty = () => !!draft?.changes.length;
export const dropColors = () => { draft = null; };

export function colorsPage(ctx, me) {
  const look = lookOf(me), saved = colorsOf(me), urls = [look.commander?.image?.url, look.partner?.image?.url].filter(Boolean), costs = (look.commander?.mana ?? '') + (look.partner?.mana ?? ''), has = !!look.commander;
  if (draft) draft.rebase(saved); else draft = new ColorDraft(saved);
  let pixels = null, state = null, tone = null, late = false, trying = null;
  const field = playerField((s, shownTone) => { state = s; tone = shownTone; if (!trying) build(); });
  const match = h('div', { class: 'stack' }), single = h('div', { class: 'stack' }), undo = h('button', { onclick: () => { draft.undo(); changed(); } }, t('Colors_Undo')), apply = h('button', { class: 'gold', onclick: () => store() }, t('Colors_Apply'));
  const resetAll = h('button', { class: 'plain', onclick: () => attempt({ field: null, text: null, chip: null, chipText: null }) }, t('Colors_ResetAll'));
  const show = colors => field.show({ ...look, colors });
  const attempt = next => { draft.set(next); changed(); };
  function changed() { show(draft.now); undo.disabled = !draft.before.length; apply.disabled = !draft.changes.length; resetAll.hidden = PARTS.every(p => !draft.now[p]); build(); }

  function note(p, s, now) {
    const card = !!tone, shift = (kind, where) => kind ? t(`Profile_Color_${kind}_${where}`) : null;
    if (p === 'field' && card) return t(now.chip ? 'Profile_Color_FieldCardOwn' : 'Profile_Color_FieldCard');
    if (p === 'text' && now.text) return shift(s.textShift, card ? 'Card' : 'Field');
    if (p === 'chipText' && now.chipText) return shift(s.chipTextShift, 'Chip');
    return p === 'chipText' && now.text ? t('Profile_Color_ChipFontSame') : null;
  }

  function build() {
    if (!state) return;
    const now = draft.now, ready = !urls.length || pixels?.length, palettes = has && ready ? suggest(pixels ?? [], costs, tone, look.dim) : [];
    match.replaceChildren(...(has ? [section(t('Colors_Match')), palettes.length ? h('div', { class: 'moods' }, palettes.map(p => {
      const on = PARTS.every(x => p[x] === now[x]);
      return h('button', { class: 'mood', 'aria-pressed': String(on), onclick: () => attempt(Object.fromEntries(PARTS.map(x => [x, p[x]]))) }, h('span', { css: { background: p.field, color: p.text, 'border-color': on ? '#F2C14E' : p.field } }, h('b', null, '40'), h('i', { css: { background: p.chip, color: p.chipText } }, '3')), t('Colors_Mood_' + p.mood));
    })) : h('p', { class: 'ui-card muted' }, t(late ? 'Colors_NoArt' : 'Colors_ReadingArt'))] : []));
    const floor = seen({ field: now.field }, .55, tone, state.field).dimFloor, good = active === 'field' ? (has ? 'Colors_Good_Field' : 'Color_Quick') : active === 'text' ? (tone ? 'Colors_Good_TextCard' : 'Colors_Good_Text') : active === 'chip' ? 'Colors_Good_Chip' : 'Colors_Good_ChipText', why = note(active, state, now);
    single.replaceChildren(section(t(has ? 'Colors_Single' : 'Colors_Which')), h('div', { class: 'parts' }, PARTS.map(p => h('button', { class: 'part', 'aria-pressed': String(p === active), onclick: () => { active = p; build(); single.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); } }, h('i', { css: { background: hex(shownPart(state, p)) } }), h('span', null, t(part(p)))))),
      h('div', { class: 'ui-card choices' }, h('small', null, t(good)), h('div', { class: 'swatches' }, choices(active, state, palettes, tone, look.dim, floor).map(c => { const code = hex(c); return h('button', { class: 'swatch', 'aria-label': nameOf(c), title: nameOf(c), 'aria-pressed': String(now[active] === code), css: { '--c': code }, onclick: () => attempt({ ...now, [active]: code }) }); })), why && h('p', { class: 'why' }, why),
        h('div', { class: 'links' }, h('button', { class: 'plain', onclick: pick }, t('Colors_Own')), now[active] && h('button', { class: 'plain', onclick: () => attempt({ ...now, [active]: null }) }, t('Colors_Reset')))));
  }

  async function pick() {
    const p = active, start = rgb(draft.now[p]) ?? shownPart(state, p);
    const result = await picker(t(part(p)), start, code => { trying = { ...draft.now, [p]: code }; show(trying); const s = state; return [hex(shownPart(s, p)), note(p, s, trying)]; });
    trying = null;
    if (result) attempt({ ...draft.now, [p]: result.hex }); else changed();
  }

  async function store() {
    const only = draft.changes;
    if (!only.length) return true;
    apply.disabled = true;
    const why = await save(ctx, { colors: Object.fromEntries(only.map(p => [p, draft.now[p]])) }, only);
    if (why) { if (why === 'conflict') { draft.rebase(colorsOf(ctx.me())); } changed(); return false; }
    draft = null;
    ctx.toast(t(PREVIEW ? 'savedPreview' : 'Colors_Saved'));
    location.hash = '#look';
    return true;
  }
  ctx.leave(async () => {   // wie „Zurück“ in der App: erst fragen
    if (!colorsDirty()) { draft = null; return true; }
    const what = await menu(t('Colors_LeaveTitle'), [[t('Colors_Apply'), 'keep'], [t('Colors_Discard'), 'drop', true]], t('Colors_Stay'));
    if (what === 'drop') { draft = null; return true; }
    if (what === 'keep') { const only = draft.changes; if (await save(ctx, { colors: Object.fromEntries(only.map(p => [p, draft.now[p]])) }, only)) { changed(); return false; } draft = null; return true; }
    return false;
  }, colorsDirty, hash => hash.startsWith('#colors'));

  if (urls.length) Promise.all(urls.map(pixelsOf)).then(all => { pixels = all.filter(Boolean); if (!pixels.length) late = true; build(); });
  queueMicrotask(changed);
  return [back(ctx, '#look', t('Profile_Colors'), resetAll), h('div', { class: 'two-pane look colors' }, h('div', { class: 'pane' }, h('div', { class: 'stick' }, field.box), match), h('div', { class: 'pane' }, single)), h('div', { class: 'foot-bar' }, undo, apply)];
}

const PRESETS = ['#4A5263', '#1F5FA8', '#0F7C8C', '#2E7D32', '#5E8C1F', '#6A2C91', '#A0306E', '#8E1E2A', '#B8432B', '#7A5230', '#D4A017', '#F8F1DF'];
/** Farbwähler der App: Schnellwahl, Farbton, Sättigung, Helligkeit. @returns { hex } (null = Standard) oder null bei Abbruch */
const picker = (title, start, change) => ask(close => {
  let color = hsv(start);
  const code = h('span', { class: 'muted' }), sample = h('i', { class: 'sample-dot' }), why = h('p', { class: 'muted', hidden: true });
  const line = (key, max, get, put, cls = '') => { const bar = h('input', { type: 'range', min: 0, max, step: max / 360, 'aria-label': t(key), class: cls, oninput: () => { color = put(Number(bar.value)); refresh(); } }); return { bar, get, max, row: h('div', { class: 'row' }, h('span', { class: 'label' }, t(key)), bar) }; };
  const bars = [line('Color_Hue', 359.9, () => color.h, h => ({ ...color, h }), 'hue'), line('Color_Saturation', 1, () => color.s, s => ({ ...color, s })), line('Color_Brightness', 1, () => color.v, v => ({ ...color, v }))];
  const refresh = () => { const value = hex(fromHsv(color)), [shown, text] = change(value); code.textContent = value; sample.style.background = shown; why.textContent = text ?? ''; why.hidden = !text; bars.forEach(b => { b.bar.value = b.get(); b.bar.style.setProperty('--fill', `${100 * b.get() / b.max}%`); }); bars[0].bar.style.setProperty('--thumb', hex(fromHsv({ h: color.h, s: 1, v: 1 }))); };
  queueMicrotask(refresh);
  return h('div', { class: 'picker' }, h('div', { class: 'row' }, h('h2', { class: 'grow' }, title), code, sample), why,
    h('div', { class: 'presets' }, PRESETS.map(p => h('button', { class: 'swatch', 'aria-label': `${t('Color_Quick')} ${nameOf(rgb(p))}`, css: { '--c': p }, onclick: () => { color = hsv(rgb(p)); refresh(); } }))), bars.map(b => b.row),
    h('div', { class: 'even' }, h('button', { onclick: () => close() }, t('ColorPicker_Cancel')), h('button', { onclick: () => close({ hex: null }) }, t('ColorPicker_Default')), h('button', { class: 'gold', onclick: () => close({ hex: hex(fromHsv(color)) }) }, t('Color_Use'))));
});

// ── Kartensuche ─────────────────────────────────────────────────────────
let query = '', found = null;
export function cardsPage(ctx, me, history, forPartner) {
  const results = h('div', { class: 'card-results', 'aria-live': 'polite' }), entry = h('input', { type: 'text', enterkeyhint: 'search', autocomplete: 'off', spellcheck: 'false', maxlength: 100, placeholder: t('Cards_Placeholder'), 'aria-label': t('Cards_Placeholder'), value: query });
  let timer = null, run = 0;
  const choose = async pick => {
    results.classList.add('busy');
    const why = await save(ctx, forPartner ? { partner: pick } : { commander: pick }, ['card', ...(forPartner ? [] : ['picture'])].slice(0, 1));
    results.classList.remove('busy');
    if (!why) { query = ''; found = null; location.hash = '#look'; }
  };
  const same = name => forPartner && name.toLowerCase() === me.profile.commander?.name.toLowerCase();
  const take = (name, pick) => same(name) ? ctx.toast(t('Profile_PartnerSame')) : choose(pick);

  const hit = card => h('div', { class: 'ui-card hit' }, h('button', { class: 'open', onclick: () => take(card.name, { cardId: card.id }) }, card.art ? h('img', { class: 'art-wide', src: card.art, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : h('span', { class: 'art-wide none' }, image('ui_cards.svg', 30)), card.art && h('small', { class: 'credit' }, credit([card.artist])),
    h('span', { class: 'hit-name' }, h('b', { class: 'title' }, card.name), mana(card.mana)), h('span', { class: 'gold-text small' }, card.type), card.text && h('span', { class: 'rules-text' }, card.text), card.strength && h('b', { class: 'title' }, card.strength)),
  card.full && h('button', { class: 'info', 'aria-label': `${t('Cards_Show')}: ${card.name}`, onclick: () => wholeCard(card.full, card.name) }, 'i'));
  const row = card => h('div', { class: 'ui-card used' }, h('button', { class: 'open', onclick: () => take(card.name, { history: card.name }) }, art(card, 'tall'), h('span', { class: 'texts' }, h('b', { class: 'title' }, card.name), mana(card.mana, 20), credits(card))),
    round(card.favorite ? 'ui_star_gold.svg' : 'ui_star.svg', words(card.favorite ? 'Cards_Unstar' : 'Cards_Star', card.name), async () => { try { await call('favorite', { name: card.name, on: !card.favorite }); card.favorite = !card.favorite; showHistory(); } catch (e) { if (!ctx.ended(e)) ctx.toast(errorText(e.code)); } }, 'bare'));
  const empty = (title, hint) => h('div', { class: 'empty-note' }, h('h2', null, title), h('p', { class: 'muted' }, hint));
  function showHistory() {
    const all = history.cards;
    results.replaceChildren(...(all.length ? [['CardSearch_Favorites', true], ['CardSearch_RecentlyUsed', false]].map(([key, fav]) => [key, all.filter(c => !!c.favorite === fav)]).filter(([, list]) => list.length).flatMap(([key, list]) => [section(t(key)), h('div', { class: 'card-grid' }, list.map(row))]) : [empty(t('CardSearch_NoHistory'), t('Cards_EmptyHint'))]));
  }
  const showFound = () => results.replaceChildren(found.length ? h('div', { class: 'card-grid' }, found.map(hit)) : empty(t('CardSearch_NotFound'), t('Cards_NotFoundHint')));
  async function go() {
    clearTimeout(timer);
    const text = query = entry.value.trim(), mine = ++run;
    if (!text) { found = null; showHistory(); return; }
    results.classList.add('busy');
    try { const cards = await search(text); if (mine !== run) return; found = cards; showFound(); }
    catch (e) { if (mine !== run || e.name === 'AbortError') return; results.replaceChildren(empty(t('offlineTitle'), t('offlineText'))); }
    finally { if (mine === run) results.classList.remove('busy'); }
  }
  entry.addEventListener('input', () => { clearTimeout(timer); if (!entry.value.trim()) go(); else if (entry.value.trim().length > 2) timer = setTimeout(go, 600); });
  if (found && query) showFound(); else showHistory();
  if (matchMedia('(hover: hover)').matches) queueMicrotask(() => entry.focus());
  return [back(ctx, '#look', t(forPartner ? 'Cards_PartnerTitle' : 'Cards_Title')), h('form', { class: 'search', onsubmit: e => { e.preventDefault(); go(); } }, entry, h('button', { class: 'round large', 'aria-label': t('Cards_Search') }, image('ui_search.svg', 24))), results];
}
