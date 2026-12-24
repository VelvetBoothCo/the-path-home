/** Saves on this phone only, in IndexedDB: one record per day, one per card, and "me" for settings. */
import { defaults, emptyDay, fixTarget, type Card, type Day, type Settings, type State } from './model';

const STORE = 'path';
const wait = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function openStorage(name = 'the-path-home') {
  const req = indexedDB.open(name, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  const db = await wait(req);
  let queue: Promise<unknown> = Promise.resolve();

  return {
    /** firstOpen is true until the starting points have been saved. */
    async load(): Promise<{ state: State; firstOpen: boolean }> {
      await queue.catch(() => {});
      const st = db.transaction(STORE).objectStore(STORE);
      const [keys, values] = await Promise.all([wait(st.getAllKeys()), wait(st.getAll())]);
      const state: State = { days: {}, cards: {}, me: defaults() };
      let firstOpen = true;
      keys.forEach((k, i) => {
        const id = String(k);
        if (id === 'me') { state.me = { ...state.me, ...(values[i] as Settings) }; state.me.target = fixTarget(state.me.target); firstOpen = false; }
        else if (id[0] === 'd') state.days[id.slice(1)] = { ...emptyDay(), ...(values[i] as Day) };
        else if (id[0] === 'c') state.cards[id] = values[i] as Card;
      });
      return { state, firstOpen };
    },
    /** Writes only what differs between the two states, all together or not at all. */
    save(before: State, after: State): Promise<void> {
      const run = () => new Promise<void>((ok, no) => {
        const tx = db.transaction(STORE, 'readwrite'), st = tx.objectStore(STORE);
        tx.oncomplete = () => ok();
        tx.onerror = tx.onabort = () => no(tx.error);
        if (before.me !== after.me) st.put(after.me, 'me');
        const diff = <T>(a: Record<string, T>, b: Record<string, T>, prefix: string) => {
          for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
            if (!(k in b)) st.delete(prefix + k); else if (a[k] !== b[k]) st.put(b[k], prefix + k);
        };
        diff(before.days, after.days, 'd');
        diff(before.cards, after.cards, '');
      });
      const p = queue.catch(() => {}).then(run);
      queue = p;
      return p;
    },
  };
}
export type Storage = Awaited<ReturnType<typeof openStorage>>;
