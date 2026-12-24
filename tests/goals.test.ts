import { expect, it } from 'vitest';
import { monthlyTotal, nextStep, perMonth, progress, quarter, readNumber, reached, type Goal } from '../src/core/goals';

const T = '2026-01-01';
const goal = (x: Partial<Goal>): Goal => ({ id: 'g', kind: 'save', t: 'x', start: 0, now: 0, target: 1200, by: '2027-01-01', updated: T, ...x });

it('reads numbers the way people type them', () => {
  expect(['$1,250.50', ' 300 ', '0', '.5', '', 'lots', '-5', '1.2.3', '9'.repeat(20)].map(readNumber)).toEqual([1250.5, 300, 0, 0.5, null, null, null, null, null]);
});
it('measures goals that go up and goals that go down', () => {
  expect(progress(goal({ now: 300 }))).toBe(0.25);
  expect(progress(goal({ kind: 'debt', start: 1000, now: 250, target: 0 }))).toBe(0.75);
  expect(progress(goal({ kind: 'debt', start: 1000, now: 1100, target: 0 }))).toBe(0);
  expect(reached(goal({ now: 1300 }))).toBe(true);
  expect(quarter(goal({ now: 599 }))).toBe(1);
});
it('says what each month needs, rounded up', () => {
  expect(perMonth(goal({}), T)).toBeCloseTo(100, 0);
  expect(nextStep(goal({}), T)).toBe('Save $105 a month to get there on time.');
  expect(nextStep(goal({ kind: 'debt', start: 900, now: 900, target: 0 }), T)).toBe('Pay off $80 a month, plus interest.');
});
it('is kind when a date has passed or a goal is done', () => {
  expect(nextStep(goal({ by: '2025-12-01' }), T)).toContain('pick a new one');
  expect(nextStep(goal({ now: 1200 }), T)).toBe('You did it!');
});
it('warns when weight would come off too fast', () => {
  const w = goal({ kind: 'weight', start: 200, now: 200, target: 170 });
  expect(nextStep(w, T)).toBe('30 lb to go, about 0.6 lb a week.');
  expect(nextStep({ ...w, by: '2026-02-01' }, T)).toContain('later date');
});
it('adds savings and debt together, and nothing else', () => {
  const debt = goal({ kind: 'debt', start: 900, now: 900, target: 0 });
  expect(monthlyTotal([goal({}), debt, goal({ kind: 'income' })], T)).toBe(185);
  expect(monthlyTotal([goal({})], T)).toBeNull();
});
