/** Big goals: real numbers with a date, kept apart from points. Points show effort, these show results. */
import { toDate } from './model';

export type GoalKind = 'save' | 'debt' | 'income' | 'weight' | 'count';
export interface Goal { id: string; kind: GoalKind; t: string; start: number; now: number; target: number; by: string; updated: string }
export const KINDS: { id: GoalKind; name: string; example: string; now: string; target: string }[] = [
  { id: 'save', name: 'Save money', example: 'My savings', now: 'Saved so far ($)', target: 'I want to have ($)' },
  { id: 'debt', name: 'Pay off debt', example: 'Pay off my loan', now: 'I still owe ($)', target: 'I want to owe ($)' },
  { id: 'income', name: 'Earn more', example: 'My income', now: 'I make now, per year ($)', target: 'I want to make, per year ($)' },
  { id: 'weight', name: 'Weight', example: 'My weight', now: 'I weigh now (lb)', target: 'I want to weigh (lb)' },
  { id: 'count', name: 'Something to count', example: 'Work-free evenings a week', now: 'The number now', target: 'The number I want' },
];
export const MAX = 1_000_000_000;

/** Reads what people really type: "$1,250.50", " 300 ". Null if it isn't a usable number. */
export function readNumber(text: string): number | null {
  const s = text.replace(/[$,\s]/g, '');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = Math.round(Number(s) * 100) / 100;
  return n <= MAX ? n : null;
}
export const isMoney = (k: GoalKind) => k === 'save' || k === 'debt' || k === 'income';
export const show = (k: GoalKind, n: number) =>
  isMoney(k) ? '$' + Math.round(n).toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 1 }) + (k === 'weight' ? ' lb' : '');

export const reached = (g: Goal) => (g.target >= g.start ? g.now >= g.target : g.now <= g.target);
export const progress = (g: Goal) => (reached(g) ? 1 : Math.min(1, Math.max(0, (g.now - g.start) / (g.target - g.start))));
export const daysLeft = (g: Goal, today: string) => Math.round((toDate(g.by).getTime() - toDate(today).getTime()) / 86_400_000);

/** What it takes each month from today. Null when there is nothing left to do, or the date has passed. */
export function perMonth(g: Goal, today: string): number | null {
  const days = daysLeft(g, today);
  return reached(g) || days <= 0 ? null : Math.abs(g.target - g.now) / Math.max(1, days / 30.4375);
}
/** Rounded up, so following it really does get there. */
const upTo = (n: number, step: number) => Math.ceil(n / step - 1e-9) * step;

export function nextStep(g: Goal, today: string): string {
  if (reached(g)) return 'You did it!';
  const m = perMonth(g, today), gap = show(g.kind, Math.abs(g.target - g.now));
  if (m === null) return `${gap} to go. The date has passed, so pick a new one that fits.`;
  switch (g.kind) {
    case 'save': return `Save ${show('save', upTo(m, 5))} a month to get there on time.`;
    case 'debt': return `Pay off ${show('debt', upTo(m, 5))} a month, plus interest.`;
    case 'income': return `${gap} more a year to go.`;
    case 'weight': {
      const week = Math.abs(g.target - g.now) / Math.max(1, daysLeft(g, today) / 7);
      if (g.target < g.now && week > 2) return 'This date needs more than 2 pounds a week. The usual safe pace is 1 to 2, so a later date is kinder to you.';
      return `${gap} to go, about ${show('weight', Math.max(0.1, upTo(week, 0.1)))} a week.`;
    }
    default: return `${gap} to go.`;
  }
}
/** Savings and debt share one wallet, so this adds them up. Null unless there are at least two. */
export function monthlyTotal(goals: Goal[], today: string): number | null {
  const m = goals.filter(g => g.kind === 'save' || g.kind === 'debt').map(g => perMonth(g, today)).filter(n => n !== null);
  return m.length > 1 ? m.reduce((a, n) => a + upTo(n, 5), 0) : null;
}
/** The quarter marks passed so far: 0 to 4. */
export const quarter = (g: Goal) => Math.floor(progress(g) * 4 + 1e-9);
