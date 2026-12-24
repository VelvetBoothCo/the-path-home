/** Toast, level-up window, and the little squares that fly when points land. */
import { play } from '../core/sound';
import { app } from './app';
import { $, el } from './dom';

let timer = 0;
export function toast(text: string, undo?: () => void) {
  const box = $('toast'), [msg, btn] = box.children as unknown as [HTMLElement, HTMLButtonElement];
  msg.textContent = text; btn.hidden = !undo; box.hidden = false;
  btn.onclick = () => { undo?.(); box.hidden = true; };
  clearTimeout(timer); timer = window.setTimeout(() => (box.hidden = true), 6000);
}
const COLORS = ['#ffd84d', '#f7a8be', '#7ccf5f', '#7cc3e8', '#e76e55'];
export function burst(count: number, host: HTMLElement = document.body, x = innerWidth / 2, y = innerHeight * 0.45) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  for (let i = 0; i < count; i++) {
    const s = el('i', 'px'), a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 110;
    s.style.cssText = `left:${x}px;top:${y}px;background:${COLORS[i % COLORS.length]}`;
    host.append(s);
    s.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - 50}px)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${Math.cos(a) * r * 1.1}px,${Math.sin(a) * r + 40}px)`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'steps(14)' })
      .finished.finally(() => s.remove());
  }
}
export function levelUp(n: number, text: string) {
  const d = $<HTMLDialogElement>('up');
  d.querySelector('b')!.textContent = String(n);
  d.querySelector('p')!.textContent = text;
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    d.showModal(); play('levelUp', app.state.me.sound); burst(40, d);
  }, 500);
}
$('upOk').onclick = () => $<HTMLDialogElement>('up').close();
