// CayuOS · interface · curseur Cayu
// Remplace la flèche du système dès qu'une souris bouge ; disparaît dès qu'on touche l'écran au doigt.

import { D } from './data.js';

// Formes du brief : flèche encre au contour blanc avec un pixel jade près de la pointe basse,
// main blanche au contour encre, barre de texte et double flèche encre avec un halo blanc.
const SHAPES = {
  arrow: '<path class="cu-encre cu-bord" d="M3 2.5l18 11.6-8 1.9 4.4 8.6-3.4 1.7-4.4-8.6L3 23.5z"/><rect class="cu-pixel" x="5" y="17.5" width="3" height="3"/>',
  text: '<path class="cu-halo" d="M8 3h3l1 1 1-1h3M12 4v20M8 25h3l1-1 1 1h3"/><path class="cu-trait" d="M8 3h3l1 1 1-1h3M12 4v20M8 25h3l1-1 1 1h3"/>',
  resize: '<path class="cu-halo" d="M5 5l16 16M5 5v6M5 5h6M21 21v-6M21 21h-6"/><path class="cu-trait" d="M5 5l16 16M5 5v6M5 5h6M21 21v-6M21 21h-6"/>',
  hand: '<path class="cu-main" d="M9 13V5.5a1.8 1.8 0 0 1 3.6 0V12m0-1.5a1.8 1.8 0 0 1 3.6 0V13m0-1a1.8 1.8 0 0 1 3.6 0v5c0 4-2.6 7-6.6 7h-1.4c-2.4 0-3.8-1-5.2-3L4 17.6a1.8 1.8 0 0 1 2.8-2.2L9 17.5"/>',
};
const OFFSET = { arrow: [3, 2], text: [12, 14], resize: [13, 13], hand: [10, 4] };

const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
el.setAttribute('viewBox', '0 0 26 28');
el.setAttribute('aria-hidden', 'true');
el.classList.add('cayucur');
el.style.display = 'none';
document.body.append(el);
let shape = '', on = false, x = 0, y = 0, raf = 0, down = false;

const enabled = () => false; // 0.8.1 : curseur Cayu retiré (curseur du système)
function setShape(s) { if (s !== shape) { shape = s; el.innerHTML = SHAPES[s]; } }
function shapeFor(t) {
  if (!t || !t.closest) return 'arrow';
  if (t.closest('.rz')) return 'resize';
  if (t.closest('input:not([type=range]):not([type=checkbox]):not([type=file]),textarea,[contenteditable="true"],[contenteditable="plaintext-only"]')) return 'text';
  if (t.closest('a[href]')) return 'hand';
  return 'arrow';
}
function draw() {
  raf = 0;
  const [ox, oy] = OFFSET[shape] || [0, 0];
  el.style.transform = `translate(${x - ox}px,${y - oy}px) scale(${down ? 0.88 : 1})`;
}
function show(v) {
  if (on === v) return;
  on = v;
  el.style.display = v ? 'block' : 'none';
  document.documentElement.classList.toggle('cayu-cursor', v);
}
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !enabled()) { if (e.pointerType === 'touch') show(false); return; }
  x = e.clientX; y = e.clientY;
  setShape(shapeFor(e.target));
  show(true);
  if (!raf) raf = requestAnimationFrame(draw);
}, { passive: true, capture: true });
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return show(false); down = true; if (on) draw(); }, { capture: true });
addEventListener('pointerup', () => { down = false; if (on) draw(); }, { capture: true });
document.addEventListener('mouseleave', () => show(false));
export const hideCursor = () => show(false);
