// Fragen im Stil der App. Alle geben ein Versprechen; Abbrechen, Escape und Tippen daneben heißen null.
import { h } from './dom.js';
import { t } from './text.js';

function ask(build) {
  return new Promise(done => {
    let answer = null;
    const box = h('dialog', { class: 'dialog', onclose: () => { box.remove(); done(answer); }, onclick: e => { if (e.target === box) box.close(); } });
    const close = value => { answer = value ?? null; box.close(); };
    box.append(h('div', { class: 'dialog-in' }, build(close)));
    document.body.append(box);
    box.showModal();
  });
}
export const confirm = (title, message, yes, danger = false) => ask(close => [h('h2', null, title), message && h('p', { class: 'muted' }, message),
  h('div', { class: 'even' }, h('button', { onclick: () => close() }, t('Profile_Cancel')), h('button', { class: danger ? 'red' : 'gold', onclick: () => close(true) }, yes))]);
export const menu = (title, items, cancel = t('Profile_Cancel')) => ask(close => [h('h2', null, title), h('div', { class: 'stack' }, items.map(([text, value, danger]) => h('button', { class: danger ? 'red' : '', onclick: () => close(value) }, text)), h('button', { class: 'plain', onclick: () => close() }, cancel))]);
/** @param send bekommt den Text; gibt eine Fehlermeldung zurück oder null, dann schließt die Frage. */
export const prompt = (title, message, yes, value, send, max = 40) => ask(close => {
  const field = h('input', { type: 'text', maxlength: max, value, autocomplete: 'off', spellcheck: 'false', 'aria-label': title }), problem = h('p', { class: 'problem', role: 'alert' }), ok = h('button', { class: 'gold', type: 'submit' }, yes);
  const form = h('form', { onsubmit: async e => {
    e.preventDefault();
    const text = field.value.trim();
    if (!text) { problem.textContent = t('e_name_empty'); field.focus(); return; }
    ok.disabled = true;
    const why = await send(text);
    ok.disabled = false;
    if (why) { problem.textContent = why; field.focus(); } else close(text);
  } }, h('h2', null, title), message && h('p', { class: 'muted' }, message), field, problem, h('div', { class: 'even' }, h('button', { type: 'button', onclick: () => close() }, t('Profile_Cancel')), ok));
  return form;
});
export const picture = (url, name) => ask(close => [h('img', { class: 'whole', src: url, alt: name, referrerpolicy: 'no-referrer' }), h('button', { onclick: () => close() }, t('Rules_Close'))]);
export { ask };
