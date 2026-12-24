/** Holds the current state, saves every change, and tells the screen to redraw. */
import { AREAS, defaults, level, type State } from '../core/model';
import type { Storage } from '../core/storage';

let storage: Storage | undefined;
let saved: State, busy = false;
export const app = {
  state: { days: {}, cards: {}, me: defaults() } as State,
  ready: false,
  onChange: () => {},
  onLevel: (_n: number, _text: string) => {},
  onSaveProblem: (_failed: boolean) => {},
};

export async function start(st: Storage) {
  storage = st;
  const { state, firstOpen } = await st.load();
  app.state = saved = state; app.ready = true;
  return firstOpen;
}
async function flush() {
  if (busy || !storage) return;
  busy = true;
  try {
    while (saved !== app.state) { const target = app.state; await storage.save(saved, target); saved = target; }
    app.onSaveProblem(false);
  } catch { app.onSaveProblem(true); }
  busy = false;
}
/** True when everything has reached the phone's storage. */
export const allSaved = () => !busy && saved === app.state;
/** Another open copy of the app may have saved something newer. */
export async function reload() {
  if (!storage || busy || saved !== app.state) return;
  const before = app.state, { state } = await storage.load();
  if (app.state === before) { app.state = saved = state; app.onChange(); }
}
/** Swaps in a whole restored state, without celebrating levels already earned. */
export function replace(next: State) { app.state = next; void flush(); app.onChange(); }
export function change(next: State) {
  if (!app.ready || next === app.state) return;
  const prev = app.state;
  app.state = next;
  void flush(); app.onChange();
  if (prev.me.start !== next.me.start) return;
  const was = level(prev).n, now = level(next);
  if (now.n > was) return app.onLevel(now.n, `You're on the next level of you. Level ${now.n + 1} is ${now.left} points away.`);
  for (const [a, name] of AREAS) {
    const n = level(next, a).n;
    if (n > level(prev, a).n) return app.onLevel(n, `${name} just reached level ${n}.`);
  }
}
