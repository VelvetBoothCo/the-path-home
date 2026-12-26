import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { addEntry, defaults, editDay, moveCard, total, type State } from '../src/core/model';

const T = '2026-12-24';
const full = (): State => {
  let s: State = { days: {}, cards: { c1: { t: 'Call', p: 4, a: 'edu', col: 'todo', at: 1 }, c2: { t: 'Tidy', p: 1, a: '', col: 'todo', at: 2, daily: true } }, me: { ...defaults(), start: 120, future: 'Rested "me" 🌙', target: 9800, sound: false, goals: [{ id: 'g', kind: 'save', t: 'Trip', start: 100, now: 250.5, target: 900, by: '2027-06-01', updated: T }] } };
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
  it('still reads back ups from before big goals and level 100', () => {
    const old = readBackup(change(o => { delete o.me.goals; o.me.target = 1000; }));
    expect(old.me.goals).toEqual([]);
    expect(old.me.target).toBe(19800);
  });
  it('keeps important to-dos worth more than 5, but not one-tap buttons', () => {
    const big = readBackup(change(o => { o.cards.c1.p = 20; o.days[T].entries[1].p = 20; }));
    expect([big.cards.c1.p, big.days[T].entries[1].p]).toEqual([20, 20]);
    expect(() => readBackup(change(o => (o.me.taps[0].p = 10)))).toThrow();
    expect(() => readBackup(change(o => (o.cards.c1.p = 21)))).toThrow();
  });
  it.each([
    ['a strange goal', change(o => (o.me.goals[0].kind = 'x'))], ['a goal with words for a number', change(o => (o.me.goals[0].now = 'lots'))],
    ['not a back up', 'hello'], ['empty', ''], ['another app', '{"app":"other"}'],
    ['a list', '[]'], ['cut short', makeBackup(full(), new Date()).slice(0, -20)],
    ['too many points', change(o => (o.days[T].entries[0].p = 900))],
    ['a strange date', change(o => (o.days['someday'] = o.days[T]))],
    ['a strange column', change(o => (o.cards.c1.col = 'maybe'))],
    ['negative start', change(o => (o.me.start = -1))],
  ])('refuses a file that is %s', (_n, text) => expect(() => readBackup(text)).toThrow('not a back up'));
});
