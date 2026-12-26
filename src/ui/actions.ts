/** Things you can do from more than one screen. Each one offers Undo. */
import { addEntry, dateKey, feel, freshDay, moveCard, removeEntry, signed, uid, type Area, type Column } from '../core/model';
import { play } from '../core/sound';
import { app, change } from './app';
import { burst, toast } from './feedback';
import { hop } from './scene';

export const today = () => dateKey(new Date());
/** Brings every-day to-dos back when the day has changed. */
export const rollOver = () => change(freshDay(app.state, today()));
export function reward(p: number) {
  if (p > 0) { play('coin', app.state.me.sound); burst(6 + p * 4); }
  hop(p);
}
export function log(day: string, t: string, p: number, a: Area) {
  if (!app.ready) return;
  const id = uid();
  change(addEntry(app.state, day, { id, t, p, a, at: Date.now() }));
  reward(p);
  toast(p > 0 ? `${signed(p)} ${feel(p)}` : `${signed(p)} Logged. You're still on the path.`, () => change(removeEntry(app.state, day, id)));
}
export function move(id: string, to: Column) {
  const c = app.state.cards[id];
  if (!c || c.col === to) return;
  const next = moveCard(app.state, id, to, today(), Date.now());
  if (!next) return toast('Doing is full. Finish or move one back first.');
  change(next);
  if (to === 'done') { reward(c.p); toast(`${signed(c.p)} ${feel(c.p)}`, () => move(id, c.col)); }
}
