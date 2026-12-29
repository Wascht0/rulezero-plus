// Zeilen gleicher Höhe ziehen: Maus, Finger oder Pfeiltasten am Griff (.grip).
/** @param move bekommt alte und neue Stelle und ob danach der Griff den Fokus behält */
export function sortable(list, move) {
  [...list.children].forEach((row, i) => {
    const grip = row.querySelector('.grip'), last = list.children.length - 1;
    if (!grip) return;
    grip.addEventListener('keydown', e => { const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : i; if (to === i) return; e.preventDefault(); if (to >= 0 && to <= last) move(i, to, true); });
    grip.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); grip.setPointerCapture(e.pointerId);
      const top = e.pageY, step = last ? (list.lastElementChild.offsetTop - list.firstElementChild.offsetTop) / last : 1; let to = i;
      row.classList.add('held'); list.classList.add('sorting');
      const slide = m => {
        const y = m.pageY - top;
        row.style.transform = `translateY(${y}px) rotate(-1.6deg)`; to = Math.min(last, Math.max(0, i + Math.round(y / step)));
        [...list.children].forEach((other, j) => { if (other !== row) other.style.transform = i < to && j > i && j <= to ? `translateY(${-step}px)` : i > to && j < i && j >= to ? `translateY(${step}px)` : ''; });
      };
      const end = stop => {
        for (const n of ['pointermove', 'pointerup', 'pointercancel']) grip.removeEventListener(n, n === 'pointermove' ? slide : end);
        row.classList.remove('held'); list.classList.remove('sorting');
        for (const x of list.children) x.style.transform = '';
        if (stop.type === 'pointerup' && to !== i) move(i, to, false);
      };
      grip.addEventListener('pointermove', slide); grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
    });
  });
}
