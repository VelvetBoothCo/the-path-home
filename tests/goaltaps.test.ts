import { expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { addEntry, defaults, GOAL_TAPS, level, missingGoalTaps, STARTER_TAPS, type State } from '../src/core/model';

const s: State = { days: {}, cards: {}, me: { ...defaults(), taps: [...STARTER_TAPS, ...GOAL_TAPS] } };
it('offers only the goal buttons that are missing', () => {
  expect(missingGoalTaps(STARTER_TAPS)).toHaveLength(17);
  expect(missingGoalTaps(s.me.taps)).toEqual([]);
  expect(missingGoalTaps([...STARTER_TAPS, ...GOAL_TAPS.slice(0, 9)]).every(x => x.p < 0)).toBe(true); // added the first set already? only the slip-ups are new
  expect(missingGoalTaps(s.me.taps.map(x => (x.id === 'g2' ? { ...x, t: 'Sent an invoice' } : x)))).toEqual([]);
  expect(missingGoalTaps([{ id: 'mine', t: ' moved money to SAVINGS', p: 2, a: 'fin' }]).map(x => x.id)).not.toContain('g4');
});
it('gives Business its own level', () => {
  let x = s;
  for (let i = 0; i < 5; i++) x = addEntry(x, '2026-01-01', { id: 'e' + i, t: 'Sent a quote or proposal', p: 5, a: 'biz', at: i });
  expect(level(x, 'biz').n).toBe(2);
  expect(level(x, 'fin').n).toBe(1);
});
it('backs up and restores Business', () => expect(readBackup(makeBackup(s, new Date()))).toEqual(s));
