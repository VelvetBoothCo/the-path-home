/** Back up and Restore: one file holding everything. A damaged or unrelated file is refused whole, never half loaded. */
import { KINDS, MAX, type Goal } from './goals';
import { AREAS, CARD_MAX, defaults, fixTarget, TARGETS, type Area, type Card, type Column, type Day, type State } from './model';

const OLD_TARGETS = [500, 1000, 2500];
const APP = 'the-path-home';
export const makeBackup = (s: State, now: Date) => JSON.stringify({ app: APP, version: 1, savedAt: now.toISOString(), ...s });

type Obj = Record<string, unknown>;
const bad = (): never => { throw new Error('This file is not a back up from The path home.'); };
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : bad());
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : bad());
const str = (v: unknown): string => (typeof v === 'string' ? v : bad());
const bool = (v: unknown): boolean => (typeof v === 'boolean' ? v : bad());
const num = (v: unknown, lo = 0, hi = Number.MAX_SAFE_INTEGER): number => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : bad());
const points = (v: unknown, hi = 5) => num(v, -5, hi) || bad();
const area = (v: unknown): Area => (v === '' || AREAS.some(a => a[0] === v) ? (v as Area) : bad());
const amount = (v: unknown): number => (typeof v === 'number' && v >= 0 && v <= MAX ? v : bad());
const isDay = (k: string) => /^\d{4}-\d{2}-\d{2}$/.test(k);

export function readBackup(text: string): State {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return bad(); }
  const f = obj(raw), m = obj(f.me);
  if (f.app !== APP || f.version !== 1) bad();
  const item = (v: unknown, hi?: number) => { const x = obj(v); return { id: str(x.id), t: str(x.t), p: points(x.p, hi), a: area(x.a) }; };
  const days = Object.entries(obj(f.days)).map(([k, v]): [string, Day] => {
    if (!isDay(k)) bad();
    const d = obj(v);
    return [k, { goal: str(d.goal), goalDone: bool(d.goalDone), highlight: str(d.highlight), lesson: str(d.lesson),
      entries: list(d.entries).map(e => ({ ...item(e, CARD_MAX), at: num(obj(e).at) })) }];
  });
  const cards = Object.entries(obj(f.cards)).map(([k, v]): [string, Card] => {
    const c = obj(v), col = str(c.col) as Column;
    if (!/^c\w+$/.test(k) || !['todo', 'doing', 'done'].includes(col)) bad();
    const card: Card = { t: str(c.t), p: num(c.p, 1, CARD_MAX), a: area(c.a), col, at: num(c.at) };
    if (c.daily !== undefined && bool(c.daily)) card.daily = true;
    if (c.day !== undefined) card.day = isDay(str(c.day)) ? str(c.day) : bad();
    if (col === 'done' && !card.day) bad();
    return [k, card];
  });
  const day = (v: unknown) => (isDay(str(v)) ? str(v) : bad());
  const goals = m.goals === undefined ? [] : list(m.goals).map((v): Goal => {
    const g = obj(v), kind = KINDS.find(k => k.id === g.kind)?.id ?? bad(), start = amount(g.start), target = amount(g.target);
    if (start === target) bad();
    return { id: str(g.id), kind, t: str(g.t), start, now: amount(g.now), target, by: day(g.by), updated: day(g.updated) };
  });
  if (![...TARGETS, ...OLD_TARGETS].includes(m.target as number)) bad();
  return { days: Object.fromEntries(days), cards: Object.fromEntries(cards),
    me: { ...defaults(), future: str(m.future), target: fixTarget(num(m.target)), goals, start: num(m.start), sound: bool(m.sound), taps: list(m.taps).map(x => item(x)) } };
}
