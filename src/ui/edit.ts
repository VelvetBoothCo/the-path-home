/** The window for changing or adding an entry, a button or a card. */
import type { Area } from '../core/model';
import { $, areaPicker, pointPicker } from './dom';

const box = $<HTMLDialogElement>('edit'), text = $<HTMLInputElement>('edText');
const area = areaPicker($('edArea')), pts = pointPicker($('edPts'));
type Save = (t: string, p: number, a: Area) => void;
let save: Save = () => {};
export function openEdit(title: string, x: { t: string; p: number; a: Area }, onSave: Save, more: { del?: () => void; back?: () => void; goodOnly?: boolean } = {}) {
  $('edT').textContent = title; text.value = x.t; area.set(x.a); pts.set(x.p); pts.goodOnly(!!more.goodOnly); save = onSave;
  for (const [id, f] of [['edDel', more.del], ['edBack', more.back]] as const) { $(id).hidden = !f; $(id).onclick = () => { box.close(); f?.(); }; }
  box.showModal();
}
box.querySelector('form')!.onsubmit = e => {
  e.preventDefault();
  const t = text.value.trim();
  if (t) { box.close(); save(t, pts.get(), area.get()); }
};
$('edCancel').onclick = () => box.close();
