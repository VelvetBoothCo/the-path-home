import { describe, expect, it } from 'vitest';
import { addEntry, cardsIn, dateKey, dayOf, daySum, defaults, editDay, level, moveCard, removeEntry, shiftDay, stageIndex, total, type Area, type State, dayPercent, emptyDay, importance, dailyCount, freshDay, todosForToday } from '../src/core/model';

const T = '2026-12-24';
const fresh = (start = 0): State => ({ days: {}, cards: {}, me: { ...defaults(), start } });
let n = 0;
const log = (s: State, p: number, k = T, a: Area = 'fin') => addEntry(s, k, { id: 'e' + n++, t: 'thing', p, a, at: n });
const withCards = (count: number, s = fresh()) => {
  for (let i = 1; i <= count; i++) s = { ...s, cards: { ...s.cards, ['c' + i]: { t: 'card ' + i, p: 4, a: 'edu', col: 'todo', at: i } } };
  return s;
};

describe('points', () => {
  it('adds, takes away and carries over starting points', () => expect(total(log(log(fresh(100), 5), -2))).toBe(103));
  it('never drops below zero, and climbs from zero afterwards', () => {
    const s = log(log(log(fresh(), 1), -5), 3);
    expect(total(s)).toBe(3);
    expect(daySum(dayOf(s, T))).toBe(-1);
  });
  it('replays days in date order whatever order they were logged in', () =>
    expect(total(log(log(fresh(), 5, '2026-12-24'), -5, '2026-12-20'))).toBe(5));
  it('gives 5 for the daily goal and takes it back when unticked', () => {
    const s = editDay(fresh(), T, { goalDone: true });
    expect(total(s)).toBe(5);
    expect(total(editDay(s, T, { goalDone: false }))).toBe(0);
  });
  it('undo puts the total back exactly', () => {
    const a = log(fresh(10), 3), b = addEntry(a, T, { id: 'x', t: 'oops', p: -4, a: '', at: 1 });
    expect(removeEntry(b, T, 'x')).toEqual(a);
  });
  it('reaches stops at 0, 10, 25, 45, 70 and 100 percent', () =>
    expect([0, 99, 100, 250, 450, 700, 999, 1000].map(p => stageIndex(p, 1000))).toEqual([0, 0, 1, 2, 3, 4, 4, 5]));
});

describe('levels', () => {
  it('levels up every 200 points', () => {
    expect(level(fresh(199))).toMatchObject({ n: 1, left: 1 });
    expect(level(fresh(200))).toMatchObject({ n: 2, left: 200, into: 0 });
  });
  it('reaches level 100 exactly at the house', () => {
    const home = defaults().target;
    expect(home).toBe(19800);
    expect(level(fresh(home)).n).toBe(100);
    expect(level(fresh(home - 1)).n).toBe(99);
  });
  it('keeps a level after losing points', () => expect(level(log(fresh(200), -5))).toMatchObject({ n: 2, left: 205, into: 0 }));
  it('levels each area every 25 of its own points', () => {
    let s = fresh(500);
    for (let i = 0; i < 5; i++) s = log(s, 5, T, 'edu');
    expect(level(s, 'edu').n).toBe(2);
    expect(level(s, 'self').n).toBe(1);
  });
});

describe('cards', () => {
  it('pays when done and takes the points back when moved back', () => {
    const done = moveCard(withCards(1), 'c1', 'done', T, 9)!;
    expect(total(done)).toBe(4);
    const back = moveCard(done, 'c1', 'doing', shiftDay(T, 1), 10)!;
    expect(total(back)).toBe(0);
    expect(back.cards.c1.col).toBe('doing');
  });
  it('never pays twice', () => {
    const done = moveCard(withCards(1), 'c1', 'done', T, 9)!;
    expect(total(moveCard(done, 'c1', 'done', T, 10)!)).toBe(4);
  });
  it('allows only three cards in Doing', () => {
    let s = withCards(4);
    for (const id of ['c1', 'c2', 'c3']) s = moveCard(s, id, 'doing', T, 9)!;
    expect(moveCard(s, 'c4', 'doing', T, 9)).toBeNull();
    expect(moveCard(s, 'c4', 'done', T, 9)).not.toBeNull();
  });
  it('clears done cards after a week but keeps their points', () => {
    const s = moveCard(withCards(1), 'c1', 'done', T, 9)!;
    expect(cardsIn(s, 'done', shiftDay(T, 7))).toHaveLength(1);
    expect(cardsIn(s, 'done', shiftDay(T, 8))).toHaveLength(0);
    expect(total(s)).toBe(4);
  });
});

it('starts a new day at local midnight, across years', () => {
  expect(dateKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
});

it('counts 20 points as a full day', () => {
  const pct = (...ps: number[]) => dayPercent({ ...emptyDay(), entries: ps.map((p, i) => ({ id: 'e' + i, t: 'x', p, a: '', at: i })) });
  expect([pct(), pct(5), pct(5, 5, 5, 5), pct(5, 5, 5, 5, 5), pct(-3)]).toEqual([0, 25, 100, 125, 0]);
  expect(dayPercent({ ...emptyDay(), goalDone: true })).toBe(25);
});

it('puts the most important to-dos first, then the oldest', () => {
  let s = withCards(4);
  for (const [id, p] of [['c1', 3], ['c2', 10], ['c3', 1], ['c4', 10]] as const) s = { ...s, cards: { ...s.cards, [id]: { ...s.cards[id], p } } };
  expect(cardsIn(s, 'todo', T).map(([id]) => id)).toEqual(['c2', 'c4', 'c1', 'c3']);
  expect(total(moveCard(s, 'c2', 'done', T, 9)!)).toBe(10);
  expect([20, 10, 8, 4, 2].map(importance)).toEqual(['Must do', 'Must do', 'Should do', 'Normal', 'Small']);
});

describe('every-day to-dos', () => {
  const NEXT = shiftDay(T, 1), noon = new Date(2026, 11, 24, 12).getTime();
  const daily = () => { const s = withCards(2); return { ...s, cards: { ...s.cards, c1: { ...s.cards.c1, daily: true } } } as State; };
  it('come back the next day, keep yesterday\'s points and pay again', () => {
    const done = moveCard(daily(), 'c1', 'done', T, noon)!;
    expect(freshDay(done, T)).toBe(done);
    expect(dailyCount(done, T)).toEqual({ all: 1, done: 1 });
    const next = freshDay(done, NEXT);
    expect(next.cards.c1).toMatchObject({ col: 'todo', daily: true });
    expect(next.cards.c1.day).toBeUndefined();
    expect(total(next)).toBe(4);
    const again = moveCard(next, 'c1', 'done', NEXT, noon + 864e5)!;
    expect(total(again)).toBe(8);
    expect(total(moveCard(again, 'c1', 'todo', NEXT, noon + 864e5)!)).toBe(4);
    expect(dayOf(again, T).entries).toHaveLength(1);
  });
  it('leave Doing overnight, and one-time to-dos stay put', () => {
    let s = moveCard(moveCard(daily(), 'c1', 'doing', T, noon)!, 'c2', 'doing', T, noon)!;
    s = freshDay(s, NEXT);
    expect([s.cards.c1.col, s.cards.c2.col]).toEqual(['todo', 'doing']);
    const once = moveCard(withCards(1), 'c1', 'done', T, noon)!;
    expect(freshDay(once, NEXT)).toBe(once);
  });
  it('always show on Today, with others filling up to five', () => {
    const s = withCards(8), t = todosForToday({ ...s, cards: { ...s.cards, c8: { ...s.cards.c8, daily: true, p: 1 } } }, T);
    expect(t.show.map(([id]) => id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c8']);
    expect(t.more).toBe(3);
  });
});
