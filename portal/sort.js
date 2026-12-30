// Zeilen ziehen, auch verschieden hohe: Maus, Finger oder Pfeiltasten am Griff (.grip).
/** @param move bekommt alte und neue Stelle und ob danach der Griff den Fokus behält */
export function sortable(list, move) {
  [...list.children].forEach((row, i) => {
    const grip = row.querySelector('.grip'), last = list.children.length - 1;
    if (!grip) return;
    grip.addEventListener('keydown', e => { const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : i; if (to === i) return; e.preventDefault(); if (to >= 0 && to <= last) move(i, to, true); });
    grip.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); grip.setPointerCapture(e.pointerId);
      const top = e.pageY, rows = [...list.children], spots = rows.map(r => ({ top: r.offsetTop, high: r.offsetHeight })), gap = last ? spots[1].top - spots[0].top - spots[0].high : 0; let to = i, at = e.clientY, frame = 0;
      row.classList.add('held'); list.classList.add('sorting');
      const place = () => {
        const y = at + scrollY - top;
        row.style.transform = `translateY(${y}px) rotate(-1.6deg)`; const middle = spots[i].top + spots[i].high / 2 + y, room = spots[i].high + gap;   // die Mitte der gezogenen Zeile entscheidet
        to = i; while (to < last && middle > spots[to + 1].top + spots[to + 1].high / 2) to++; while (to > 0 && middle < spots[to - 1].top + spots[to - 1].high / 2) to--;
        rows.forEach((other, j) => { if (j !== i) other.style.transform = i < to && j > i && j <= to ? `translateY(${-room}px)` : i > to && j < i && j >= to ? `translateY(${room}px)` : ''; });
      };
      const slide = m => { at = m.clientY; place(); };
      // Am oberen und unteren Rand rollt die Seite mit, sonst käme man in langen Listen nicht weiter
      const roll = () => { const by = at < 110 ? (at - 110) / 6 : at > innerHeight - 130 ? (at - innerHeight + 130) / 6 : 0; if (by) { scrollBy(0, by); place(); } frame = requestAnimationFrame(roll); };
      frame = requestAnimationFrame(roll);
      const end = stop => {
        cancelAnimationFrame(frame);
        for (const n of ['pointermove', 'pointerup', 'pointercancel']) grip.removeEventListener(n, n === 'pointermove' ? slide : end);
        row.classList.remove('held'); list.classList.remove('sorting');
        for (const x of list.children) x.style.transform = '';
        if (stop.type === 'pointerup' && to !== i) move(i, to, false);
      };
      grip.addEventListener('pointermove', slide); grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
    });
  });
}
