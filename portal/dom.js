// Baut Elemente. Texte kommen immer als Text hinein, nie als HTML.
const SVG = 'http://www.w3.org/2000/svg';

function fill(el, props, children) {
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'css') for (const [name, v] of Object.entries(value)) el.style.setProperty(name, v);
    else if (key === 'value') el.value = value;
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  el.append(...children.flat(3).filter(c => c !== null && c !== undefined && c !== false).map(c => c instanceof Node ? c : String(c)));
  return el;
}

export const h = (tag, props, ...children) => fill(document.createElement(tag), props, children);
export const s = (tag, props, ...children) => fill(document.createElementNS(SVG, tag), props, children);

const PATHS = {
  rulesets: ['M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z', 'M5 16.5a3 3 0 0 1 3-3h11', 'M9 8.5h6'],
  nights: ['M4 6.5h16v13H4z', 'M4 10.5h16', 'M8 4v4', 'M16 4v4', 'M12 13v3.2l2 1.3'],
  more: ['M5 7h14', 'M5 12h14', 'M5 17h14'],
  games: ['M8 4h9a2 2 0 0 1 2 2v11', 'M6 7h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z'],
  rivals: ['M4 4l9.5 9.5', 'M20 4l-9.5 9.5', 'M5 15l4 4', 'M19 15l-4 4', 'M7 17l-3 3', 'M17 17l3 3'],
  commanders: ['M4 18h16', 'M4.5 15l-1-8 5 3.5L12 5l3.5 5.5 5-3.5-1 8z'],
  year: ['M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z'],
  start: ['M4 11l8-7 8 7', 'M6 9.5V20h4.5v-5.5h3V20H18V9.5'],
  stats: ['M5 20v-7', 'M12 20V5', 'M19 20v-11'],
  profile: ['M12 4.2a3.8 3.8 0 1 1 0 7.6a3.8 3.8 0 0 1 0-7.6z', 'M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5'],
  clock: ['M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 0 1 0-17z', 'M12 7.5V12l3 2'],
  shield: ['M12 3l7.5 2.8v5.7c0 4.6-3.1 7.9-7.5 9.5c-4.4-1.6-7.5-4.9-7.5-9.5V5.8z'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  back: ['M15 5l-7 7l7 7'],
  next: ['M9 5l7 7l-7 7'],
  phone: ['M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M11 18h2'],
  offline: ['M4 4l16 16', 'M5 12a10 10 0 0 1 4-2.4', 'M19 12a10 10 0 0 0-5-2.7', 'M8.5 15.5a5 5 0 0 1 6 -.6', 'M12 19h.01'],
};
export const icon = (name, size = 24) => s('svg', { viewBox: '0 0 24 24', width: size, height: size, class: 'icon', 'aria-hidden': 'true' }, PATHS[name].map(d => s('path', { d })));
