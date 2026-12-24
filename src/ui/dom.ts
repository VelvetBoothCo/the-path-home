import { AREAS, feel, signed, type Area, type AreaId } from '../core/model';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
/** Only for the icon files bundled with the app, never for anything typed in. */
export function icon(svg: string) { const s = el('span', 'ico'); s.innerHTML = svg; s.setAttribute('aria-hidden', 'true'); return s; }

function choice<T>(options: T[], label: (o: T) => string, cls: (o: T) => string, pick: (o: T) => void) {
  return options.map(o => { const b = el('button', cls(o), label(o)); b.type = 'button'; b.onclick = () => pick(o); return b; });
}
const press = (bs: HTMLElement[], i: number) => bs.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));

export function pointPicker(host: HTMLElement) {
  let sign = 1, n = 3;
  const kinds = choice([1, -1], s => (s > 0 ? 'Helped me' : 'Held me back'), () => 'opt', s => { sign = s; show(); });
  const pts = choice([1, 2, 3, 4, 5], String, () => 'opt', i => { n = i; show(); });
  const kind = el('div', 'two'), row = el('div', 'five'), note = el('p', 'hint');
  function show() {
    host.classList.toggle('neg', sign < 0);
    press(kinds, sign > 0 ? 0 : 1); press(pts, n - 1);
    pts.forEach((b, i) => (b.textContent = signed(sign * (i + 1))));
    note.textContent = feel(sign * n);
  }
  kind.append(...kinds); row.append(...pts); host.append(kind, row, note); show();
  return { goodOnly(on: boolean) { kind.hidden = on; if (on) { sign = 1; show(); } }, get: () => sign * n, set(p: number) { sign = p < 0 ? -1 : 1; n = Math.min(5, Math.abs(p) || 3); show(); } };
}
export function areaPicker(host: HTMLElement) {
  let v: Area = 'health';
  const w = el('div', 'two'), bs = choice(AREAS, a => a[1], a => 'opt ' + a[0], a => { v = a[0]; show(); });
  const show = () => press(bs, AREAS.findIndex(a => a[0] === v));
  w.append(...bs); host.append(w); show();
  return { get: () => v, set(a: Area | AreaId) { v = a; show(); } };
}
