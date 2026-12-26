/** "Where I'm at": an honest read of the last days, worked out on the phone from what was logged. Nothing is sent anywhere. */
import { reached } from './goals';
import { AREAS, areaOf, dateKey, dayOf, daySum, FULL_DAY, level, shiftDay, signed, toDate, total, type AreaId, type State } from './model';

export interface Block { id: 'days' | 'slips' | 'area' | 'stuck' | 'light'; text: string; tip: string; cost: number }
export interface Summary { ready: boolean; days: number; active: number; head: string; great: string[]; off: string[]; blocks: Block[]; pace: string[]; tip: string }

export const NEEDED = 3;
const STUCK_DAYS = 7;
const many = (n: number, one: string, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const gap = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000);
const longDate = (k: string, year = false) => toDate(k).toLocaleDateString('en-US', year ? { month: 'long', year: 'numeric' } : { month: 'long', day: 'numeric' });

/** Everything logged under the same words, biggest effect first. */
function tally(entries: { t: string; p: number }[]) {
  const m = new Map<string, { t: string; n: number; p: number }>();
  for (const e of entries) { const k = e.t.trim().toLowerCase(), x = m.get(k) ?? { t: e.t.trim(), n: 0, p: 0 }; x.t = e.t.trim(); x.n++; x.p += e.p; m.set(k, x); }
  return [...m.values()].sort((a, b) => Math.abs(b.p) - Math.abs(a.p) || b.n - a.n);
}
const line = (x: { t: string; n: number; p: number }) => `${x.t}: ${x.n === 1 ? 'once' : x.n + ' times'}, ${signed(x.p)}`;

export function summarize(s: State, today: string, span: number): Summary {
  const isActive = (k: string) => { const d = dayOf(s, k); return d.entries.length > 0 || d.goalDone; };
  const first = Object.keys(s.days).filter(k => k <= today && isActive(k)).sort()[0] ?? today;
  const from = shiftDay(today, 1 - span), start = first > from ? first : from;
  /* today only counts once something is logged: the day isn't over */
  const end = isActive(today) ? today : shiftDay(today, -1);
  const keys = start > end ? [] : Array.from({ length: gap(start, end) + 1 }, (_, i) => shiftDay(start, i));
  const on = keys.filter(isActive), entries = on.flatMap(k => dayOf(s, k).entries), net = on.reduce((n, k) => n + daySum(dayOf(s, k)), 0);
  const out: Summary = { ready: on.length >= NEEDED, days: keys.length, active: on.length, head: '', great: [], off: [], blocks: [], pace: [], tip: '' };
  if (!out.ready) return out;

  const good = tally(entries.filter(e => e.p > 0)), bad = tally(entries.filter(e => e.p < 0)), lost = -bad.reduce((n, x) => n + x.p, 0), each = net / on.length;
  out.head = `${signed(net)} points in ${many(keys.length, 'day')}, about ${Math.round(net / keys.length)} a day.`;
  const before = shiftDay(from, -span);
  if (first <= before) {
    const old = Array.from({ length: span }, (_, i) => daySum(dayOf(s, shiftDay(before, i)))).reduce((a, b) => a + b, 0), diff = net - old;
    out.head += diff === 0 ? ` The same as the ${span} days before.` : ` That's ${Math.abs(diff)} ${diff > 0 ? 'more' : 'fewer'} than the ${span} days before.`;
  }

  /* what went well */
  const sums = AREAS.map(([a, name]) => ({ a, name, p: entries.filter(e => areaOf(e) === a).reduce((n, e) => n + e.p, 0) })), top = [...sums].sort((a, b) => b.p - a.p)[0];
  out.great.push(...good.slice(0, 3).map(line));
  if (top.p > 0) out.great.push(`Strongest part of life: ${top.name}, ${signed(top.p)}`);
  const goals = on.filter(k => dayOf(s, k).goalDone).length, full = on.filter(k => daySum(dayOf(s, k)) >= FULL_DAY).length;
  if (goals) out.great.push(`Daily goal done on ${many(goals, 'day')}`);
  if (full) out.great.push(`${many(full, 'full day')} of ${FULL_DAY} points or more`);
  out.off.push(...bad.slice(0, 3).map(line));

  /* what costs the most points */
  const empty = keys.length - on.length;
  if (empty) out.blocks.push({ id: 'days', cost: empty * Math.max(each, 5), text: `${many(empty, 'day')} with nothing logged, out of ${keys.length}. At your usual pace that's about ${Math.round(empty * Math.max(each, 5))} points you didn't collect.`, tip: 'On a hard day, log just one small thing. One tap keeps the day alive.' });
  if (lost) out.blocks.push({ id: 'slips', cost: lost, text: `Slip-ups took ${many(lost, 'point')}. The biggest was "${bad[0].t}".`, tip: `Pick one time tomorrow when "${bad[0].t}" usually happens, and plan something else for it.` });
  const aims = new Map<AreaId, string>();
  for (const g of s.me.goals) if (!reached(g)) { const a: AreaId | '' = g.kind === 'income' ? 'biz' : g.kind === 'weight' ? 'health' : g.kind === 'count' ? '' : 'fin'; if (a && !aims.has(a)) aims.set(a, g.t); }
  const weak = sums.filter(x => aims.has(x.a) && x.p < keys.length).sort((a, b) => a.p - b.p)[0];
  if (weak) out.blocks.push({ id: 'area', cost: 2 * keys.length - weak.p, text: `${weak.name} got ${weak.p > 0 ? `only ${many(weak.p, 'point')}` : 'no points'}, but "${aims.get(weak.a)}" is one of your big goals.`, tip: `Make tomorrow's one goal something small for ${weak.name}.` });
  const old = Object.values(s.cards).filter(c => c.col !== 'done' && !c.daily && c.p > 5 && gap(dateKey(new Date(c.at)), today) >= STUCK_DAYS).sort((a, b) => b.p - a.p || a.at - b.at);
  if (old.length) out.blocks.push({ id: 'stuck', cost: old.reduce((n, c) => n + c.p, 0), text: `${many(old.length, 'important to-do')} waiting for a week or more, like "${old[0].t}".`, tip: `Break "${old[0].t}" into one step you can finish in 10 minutes, and do only that.` });
  if (each < FULL_DAY / 2) out.blocks.push({ id: 'light', cost: (FULL_DAY / 2 - each) * on.length, text: `Your days are light: about ${many(Math.max(0, Math.round(each)), 'point')} each time you log. Half of a full day is ${FULL_DAY / 2}.`, tip: 'Add one +4 or +5 button to your usual day.' });
  out.blocks.sort((a, b) => b.cost - a.cost);
  out.blocks = out.blocks.filter(b => b.cost >= 3).slice(0, 3);
  out.tip = out.blocks[0]?.tip ?? "Keep doing what you're doing. Your pace is steady.";

  /* where it leads */
  const pace = net / keys.length, l = level(s), togo = s.me.target - total(s);
  if (pace <= 0) out.pace.push(`You're at level ${l.n}. Slip-ups cancelled out the good things, so you stood still. You keep every level you've reached.`);
  else {
    const next = Math.ceil(l.left / pace), home = Math.ceil(togo / pace);
    out.pace.push(`You're at level ${l.n}. At this pace, level ${l.n + 1} is about ${many(next, 'day')} away${next <= 300 ? `, around ${longDate(shiftDay(today, next))}` : ''}.`);
    if (togo <= 0) out.pace.push("You're home. Everything from here is extra.");
    else out.pace.push(home > 3650 ? 'The house is more than 10 years away at this pace. A few more points a day changes that a lot.' : `You'd reach the house around ${longDate(shiftDay(today, home), true)}.`);
  }
  return out;
}
