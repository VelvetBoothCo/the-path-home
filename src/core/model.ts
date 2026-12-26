/** The rules of the path. Nothing here touches the screen or storage, so all of it can be tested. */
import type { Goal } from './goals';

export type AreaId = 'fin' | 'biz' | 'health' | 'edu' | 'self';
export type Area = AreaId | '';
export type Column = 'todo' | 'doing' | 'done';

export interface Entry { id: string; t: string; p: number; a: Area; at: number }
export interface Day { goal: string; goalDone: boolean; highlight: string; lesson: string; entries: Entry[] }
export interface Card { t: string; p: number; a: Area; col: Column; at: number; day?: string; daily?: boolean }
export interface Tap { id: string; t: string; p: number; a: Area }
export interface Settings { future: string; target: number; taps: Tap[]; start: number; sound: boolean; goals: Goal[] }
export interface State { days: Record<string, Day>; cards: Record<string, Card>; me: Settings }

export const GOAL_POINTS = 5;
/** A full day is a guide, not a limit: nothing is lost below it and a day can go past it. */
export const FULL_DAY = 20;
export const LEVEL_STEP = 200;
/** How long the path can be: the points that reach these levels. Level 100 is the full way home. */
export const HOME_LEVELS = [25, 50, 100];
export const pointsFor = (lv: number) => (lv - 1) * LEVEL_STEP;
export const TARGETS = HOME_LEVELS.map(pointsFor);
/** Paths saved before level 100 became home had other lengths. */
export const fixTarget = (n: number) => (TARGETS.includes(n) ? n : pointsFor(100));
export const AREA_STEP = 25;
export const DOING_LIMIT = 3;
export const DONE_DAYS = 7;
/** To-dos can be worth more than one-tap buttons, so big things feel big. One card can fill a whole day, not more. */
export const CARD_MAX = 20;
export const IMPORTANCE: [string, number][] = [['Must do', 10], ['Should do', 6], ['Normal', 3], ['Small', 1]];
export const importance = (p: number) => IMPORTANCE.find(([, n]) => p >= n)?.[0] ?? 'Small';

export const AREAS: [AreaId, string][] = [
  ['fin', 'Financials'], ['biz', 'Business'], ['health', 'Health / Personal life'], ['edu', 'Education'], ['self', 'Self care'],
];
export const STAGES: [number, string][] = [
  [0, 'Setting out'], [0.1, 'First steps'], [0.25, 'Finding my feet'], [0.45, 'Steady walking'],
  [0.7, 'I can see the lights'], [1, 'Home: the adult me'],
];
const FEEL_GOOD = ['', 'A small win', 'Nice', 'Good', 'Really good', 'So proud of this'];
const FEEL_BAD = ['', 'Barely mattered', 'A bit off', 'Not great', 'Felt bad', 'Felt awful'];
export const feel = (p: number) => (p < 0 ? FEEL_BAD : FEEL_GOOD)[Math.abs(p)] ?? '';

const starter: [string, string, number, AreaId][] = [
  ['s0', 'Got up on time', 4, 'health'], ['s1', 'Ate something healthy', 3, 'health'],
  ['s2', 'Got ready for the day', 2, 'self'], ['s3', 'Started something I was avoiding', 5, 'health'],
  ['s4', 'Tidied for 5 minutes', 2, 'health'], ['s5', 'Went for a walk', 3, 'self'],
  ['s6', 'Answered a message', 1, 'health'], ['s7', 'Paid a bill', 3, 'fin'],
  ['s11', 'Checked my bank balance', 2, 'fin'], ['s12', 'Skipped an impulse buy', 4, 'fin'],
  ['s13', 'Read for 10 minutes', 2, 'edu'], ['s14', 'Practiced a skill', 4, 'edu'],
  ['s15', 'Took a real break', 2, 'self'], ['s8', 'Lost time scrolling', -2, 'self'],
  ['s9', 'Put off something important', -3, 'health'], ['s10', 'Stayed up too late', -2, 'self'],
  ['s16', "Spent money I didn't plan to", -3, 'fin'],
];
export const STARTER_TAPS: Tap[] = starter.map(([id, t, p, a]) => ({ id, t, p, a }));
/** Extra buttons that go with big goals. Nobody gets these unless they ask for them. */
const forGoals: [string, string, number, AreaId][] = [
  ['g0', 'Reached out to a new client', 4, 'biz'], ['g1', 'Followed up on a lead', 3, 'biz'],
  ['g2', 'Sent a quote or proposal', 5, 'biz'], ['g3', 'Posted or marketed my business', 3, 'biz'],
  ['g4', 'Moved money to savings', 5, 'fin'], ['g5', 'Paid extra on my loan', 5, 'fin'],
  ['g6', 'Worked out for 20 minutes', 4, 'health'], ['g7', 'Cooked instead of ordering out', 3, 'health'],
  ['g8', 'Stopped work on time', 4, 'self'],
  ['g9', 'Dipped into my savings', -4, 'fin'], ['g10', 'Was late on a bill', -4, 'fin'],
  ['g11', 'Ordered out with food at home', -2, 'fin'], ['g12', 'Left a client waiting', -3, 'biz'],
  ['g13', "Didn't follow up on a lead", -3, 'biz'], ['g14', 'Skipped a workout I planned', -2, 'health'],
  ['g15', 'Worked past my stop time', -3, 'self'], ['g16', 'Said yes when I needed a no', -2, 'self'],
];
export const GOAL_TAPS: Tap[] = forGoals.map(([id, t, p, a]) => ({ id, t, p, a }));
/** The goal buttons not there yet. One that was reworded keeps its id, so it is never added twice. */
export const missingGoalTaps = (taps: Tap[]) =>
  GOAL_TAPS.filter(g => !taps.some(x => x.id === g.id || x.t.trim().toLowerCase() === g.t.toLowerCase()));

export const defaults = (): Settings => ({ future: '', target: pointsFor(100), taps: STARTER_TAPS, start: 0, sound: true, goals: [] });
export const emptyDay = (): Day => ({ goal: '', goalDone: false, highlight: '', lesson: '', entries: [] });
export const dayOf = (s: State, k: string): Day => ({ ...emptyDay(), ...s.days[k] });

/* dates are always the phone's own local day */
const pad = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toDate = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const shiftDay = (k: string, n: number) => { const d = toDate(k); d.setDate(d.getDate() + n); return dateKey(d); };

export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Items saved before life areas existed still sort, by matching the starter buttons. */
export const areaOf = (x: { id?: string; t: string; a?: Area }): Area =>
  x.a || STARTER_TAPS.find(y => y.id === x.id || y.t === x.t)?.a || '';

export const daySum = (d: Day) => d.entries.reduce((n, e) => n + e.p, 0) + (d.goalDone ? GOAL_POINTS : 0);

/** How full a day is, in percent. Never below 0, and it can pass 100. */
export const dayPercent = (d: Day) => Math.max(0, Math.round((daySum(d) / FULL_DAY) * 100));

/** Replays every day in order. The running total can never drop below zero. */
function replay(s: State, area?: AreaId) {
  let total = area ? 0 : s.me.start, peak = total;
  for (const k of Object.keys(s.days).sort()) {
    const d = s.days[k];
    for (const e of d.entries ?? []) {
      if (area && areaOf(e) !== area) continue;
      total = Math.max(0, total + e.p);
      peak = Math.max(peak, total);
    }
    if (!area && d.goalDone) { total += GOAL_POINTS; peak = Math.max(peak, total); }
  }
  return { total, peak };
}
export const total = (s: State) => replay(s).total;

export interface Level { n: number; left: number; into: number; pct: number }
/** A level comes from the highest total ever reached, so losing points never takes one away. */
export function level(s: State, area?: AreaId): Level {
  const step = area ? AREA_STEP : LEVEL_STEP, { total: t, peak } = replay(s, area);
  const n = Math.floor(peak / step) + 1, into = Math.max(0, t - (n - 1) * step);
  return { n, left: n * step - t, into, pct: (into / step) * 100 };
}
export const stageIndex = (points: number, target: number) =>
  STAGES.findLastIndex(([f]) => points >= Math.round(f * target));

/** Most important first; equal ones keep the order they were added. Done cards show the latest first. */
export const cardsIn = (s: State, col: Column, today: string): [string, Card][] =>
  Object.entries(s.cards)
    .filter(([, c]) => c.col === col && (col !== 'done' || (c.day ?? '') >= shiftDay(today, -DONE_DAYS)))
    .sort((a, b) => (col === 'done' ? b[1].at - a[1].at : b[1].p - a[1].p || a[1].at - b[1].at));

/* ---- changes: each returns a new state and leaves the old one alone ---- */
export const editDay = (s: State, k: string, ch: Partial<Day>): State =>
  ({ ...s, days: { ...s.days, [k]: { ...dayOf(s, k), ...ch } } });
export const addEntry = (s: State, k: string, e: Entry) => editDay(s, k, { entries: [...dayOf(s, k).entries, e] });
export const removeEntry = (s: State, k: string, id: string) =>
  editDay(s, k, { entries: dayOf(s, k).entries.filter(e => e.id !== id) });
export const editEntry = (s: State, k: string, id: string, ch: Partial<Entry>) =>
  editDay(s, k, { entries: dayOf(s, k).entries.map(e => (e.id === id ? { ...e, ...ch } : e)) });

/** Every-day to-dos go back to To do when a new day starts. What they earned stays on the day they were done. */
export function freshDay(s: State, today: string): State {
  const back = Object.entries(s.cards).filter(([, c]) => c.daily && (c.col === 'done' ? (c.day ?? '') < today : c.col === 'doing' && dateKey(new Date(c.at)) < today));
  if (!back.length) return s;
  return { ...s, cards: { ...s.cards, ...Object.fromEntries(back.map(([id, { day: _, ...c }]) => [id, { ...c, col: 'todo' as const }])) } };
}
/** How many every-day to-dos are done today, out of how many. */
export function dailyCount(s: State, today: string) {
  const all = Object.values(s.cards).filter(c => c.daily);
  return { all: all.length, done: all.filter(c => c.col === 'done' && c.day === today).length };
}
/** What Today shows: everything started or due every day, topped up to five with the rest. Most important first. */
export function todosForToday(s: State, today: string) {
  const open = [...cardsIn(s, 'doing', today), ...cardsIn(s, 'todo', today)], must = open.filter(([, c]) => c.daily || c.col === 'doing');
  const rest = open.filter(x => !must.includes(x)), show = [...must, ...rest.slice(0, Math.max(0, 5 - must.length))];
  return { show: show.sort((a, b) => b[1].p - a[1].p), more: open.length - show.length };
}

/** Finishing a card logs its points on today's path. Moving it back takes them off again. Null means Doing is full. */
export function moveCard(s: State, id: string, to: Column, today: string, now: number): State | null {
  const c = s.cards[id];
  if (!c || c.col === to) return s;
  if (to === 'doing' && cardsIn(s, 'doing', today).length >= DOING_LIMIT) return null;
  const entryId = 'k' + id;
  let next = s;
  if (c.col === 'done' && c.day && s.days[c.day]) next = removeEntry(next, c.day, entryId);
  const card: Card = { ...c, col: to, at: now };
  if (to === 'done') {
    next = addEntry(removeEntry(next, today, entryId), today, { id: entryId, t: c.t, p: c.p, a: c.a, at: now });
    card.day = today;
  }
  return { ...next, cards: { ...next.cards, [id]: card } };
}
