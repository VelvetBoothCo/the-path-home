import { expect, it } from 'vitest';
import { addEntry, defaults, editDay, shiftDay, type AreaId, type State } from '../src/core/model';
import { summarize } from '../src/core/summary';

const T = '2027-03-20';
let n = 0;
const base = (): State => ({ days: {}, cards: {}, me: defaults() });
const on = (s: State, ago: number, t: string, p: number, a: AreaId) => addEntry(s, shiftDay(T, -ago), { id: 'e' + n++, t, p, a, at: n });

it('waits until three days are logged', () => {
  expect(summarize(base(), T, 7)).toMatchObject({ ready: false, active: 0 });
  expect(summarize(on(on(base(), 0, 'Walk', 3, 'self'), 1, 'Walk', 3, 'self'), T, 7)).toMatchObject({ ready: false, active: 2 });
});
it('adds up what went well and what did not', () => {
  let s = base();
  for (const d of [0, 1, 2]) s = on(on(s, d, 'Went for a walk', 3, 'self'), d, 'Paid a bill', 5, 'fin');
  s = on(on(s, 1, 'Lost time scrolling', -2, 'self'), 2, 'lost time scrolling ', -2, 'self');
  s = editDay(s, T, { goalDone: true });
  const r = summarize(s, T, 7);
  expect(r.head).toBe('+25 points in 3 days, about 8 a day.');
  expect(r.great).toEqual(['Paid a bill: 3 times, +15', 'Went for a walk: 3 times, +9', 'Strongest part of life: Financials, +15', 'Daily goal done on 1 day']);
  expect(r.off).toEqual(['Lost time scrolling: 2 times, −4']);
  expect(r.pace[0]).toContain('level 2 is about 21 days away');
});
it('does not blame days before the first one, or a today that has just begun', () => {
  let s = base();
  for (const d of [1, 2, 3]) s = on(s, d, 'Big thing', 20, 'biz');
  const r = summarize(s, T, 30);
  expect(r).toMatchObject({ days: 3, active: 3, blocks: [] });
});
it('puts the costliest problem first and gives a tip for it', () => {
  let s = base();
  for (const d of [0, 5, 6]) s = on(s, d, 'Walk', 12, 'self');
  s = on(s, 0, 'Scrolled', -4, 'self');
  const r = summarize(s, T, 7);
  expect(r.blocks.map(b => b.id)).toEqual(['days', 'slips']);
  expect(r.blocks[0].text).toContain('4 days with nothing logged, out of 7');
  expect(r.tip).toBe(r.blocks[0].tip);
});
it('notices a big goal with no effort behind it, and important to-dos left waiting', () => {
  let s = base();
  for (let d = 0; d < 7; d++) s = on(s, d, 'Walk', 12, 'self');
  s = { ...s, me: { ...s.me, goals: [{ id: 'g', kind: 'income', t: 'Earn more', start: 1, now: 1, target: 2, by: '2028-01-01', updated: T }] },
    cards: { c1: { t: 'Fix website', p: 10, a: 'biz', col: 'todo', at: new Date(2027, 2, 1).getTime() }, c2: { t: 'New', p: 10, a: 'biz', col: 'todo', at: new Date(2027, 2, 19).getTime() } } };
  const r = summarize(s, T, 7);
  expect(r.blocks.map(b => b.id)).toEqual(['area', 'stuck']);
  expect(r.blocks[0].text).toBe('Business got no points, but "Earn more" is one of your big goals.');
  expect(r.blocks[1].text).toContain('1 important to-do waiting');
});
it('compares with the time before, and is kind about a bad stretch', () => {
  let s = { ...base(), me: { ...defaults(), start: 500 } };
  for (let d = 0; d < 20; d++) s = on(s, d, d < 7 ? 'Scrolled' : 'Walk', d < 7 ? -2 : 10, 'self');
  const r = summarize(s, T, 7);
  expect(r.head).toContain("That's 84 fewer than the 7 days before.");
  expect(r.pace).toHaveLength(1);
  expect(r.pace[0]).toContain('You keep every level');
});
