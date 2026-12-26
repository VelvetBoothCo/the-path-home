/** The window for changing or adding an entry, a button or a card. */
import type { Area } from '../core/model';
import { $, areaPicker, dailyToggle, importancePicker, pointPicker } from './dom';

const box = $<HTMLDialogElement>('edit'), text = $<HTMLInputElement>('edText');
const area = areaPicker($('edArea')), pts = pointPicker($('edPts')), imp = importancePicker($('edImp')), every = dailyToggle($('edDaily'));
let card = false;
type Save = (t: string, p: number, a: Area, daily: boolean) => void;
let save: Save = () => {};
export function openEdit(title: string, x: { t: string; p: number; a: Area; daily?: boolean }, onSave: Save, more: { del?: () => void; back?: () => void; card?: boolean; daily?: boolean } = {}) {
  $('edT').textContent = title; text.value = x.t; area.set(x.a); card = !!more.card; (card ? imp : pts).set(x.p); $('edImpWrap').hidden = !card; $('edPts').hidden = card; $('edDaily').hidden = !more.daily; every.set(!!x.daily); save = onSave;
  for (const [id, f] of [['edDel', more.del], ['edBack', more.back]] as const) { $(id).hidden = !f; $(id).onclick = () => { box.close(); f?.(); }; }
  box.showModal();
}
box.querySelector('form')!.onsubmit = e => {
  e.preventDefault();
  const t = text.value.trim();
  if (t) { box.close(); save(t, (card ? imp : pts).get(), area.get(), every.get()); }
};
$('edCancel').onclick = () => box.close();
