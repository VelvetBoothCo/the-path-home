import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { addEntry, moveCard, type State } from '../src/core/model';
import { openStorage } from '../src/core/storage';

it('remembers everything after closing, and deletes what was deleted', async () => {
  const a = await openStorage('t1');
  const { state: s0, firstOpen } = await a.load();
  expect(firstOpen).toBe(true);
  let s: State = { ...s0, me: { ...s0.me, start: 120 }, cards: { c1: { t: 'x', p: 2, a: 'fin', col: 'todo', at: 1 }, c2: { t: 'y', p: 1, a: 'edu', col: 'todo', at: 2 } } };
  await a.save(s0, s);
  let next = moveCard(addEntry(s, '2026-12-24', { id: 'e', t: 'z', p: 3, a: 'self', at: 3 }), 'c1', 'done', '2026-12-24', 4)!;
  const { c2: _, ...cards } = next.cards;
  next = { ...next, cards };
  await a.save(s, next);
  const again = await (await openStorage('t1')).load();
  expect(again.firstOpen).toBe(false);
  expect(again.state).toEqual(next);
});
