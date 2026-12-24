import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { addEntry, defaults, editDay, moveCard, total, type State } from '../src/core/model';

const T = '2026-12-24';
const full = (): State => {
  let s: State = { days: {}, cards: { c1: { t: 'Call', p: 4, a: 'edu', col: 'todo', at: 1 }, c2: { t: 'Tidy', p: 1, a: '', col: 'todo', at: 2 } }, me: { ...defaults(), start: 120, future: 'Rested "me" 🌙', target: 2500, sound: false } };
  s = addEntry(s, T, { id: 'a', t: 'Scrolled', p: -2, a: 'self', at: 3 });
  s = editDay(s, T, { goal: 'One thing', goalDone: true, highlight: 'Sun', lesson: 'Rest' });
  return moveCard(s, 'c1', 'done', T, 4)!;
};
describe('back up and restore', () => {
  it('brings back every point, card, note and setting', () => {
    const s = full(), back = readBackup(makeBackup(s, new Date()));
    expect(back).toEqual(s);
    expect(total(back)).toBe(127);
  });
  const change = (f: (o: any) => void) => { const o = JSON.parse(makeBackup(full(), new Date())); f(o); return JSON.stringify(o); };
  it.each([
    ['not a back up', 'hello'], ['empty', ''], ['another app', '{"app":"other"}'],
    ['a list', '[]'], ['cut short', makeBackup(full(), new Date()).slice(0, -20)],
    ['too many points', change(o => (o.days[T].entries[0].p = 900))],
    ['a strange date', change(o => (o.days['someday'] = o.days[T]))],
    ['a strange column', change(o => (o.cards.c1.col = 'maybe'))],
    ['negative start', change(o => (o.me.start = -1))],
  ])('refuses a file that is %s', (_n, text) => expect(() => readBackup(text)).toThrow('not a back up'));
});
