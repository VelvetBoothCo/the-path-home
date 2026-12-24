/** Text boxes save shortly after typing stops, or as soon as you leave them. */
import { $ } from './dom';
const waiting = new Map<string, () => void>();
/** `begin` runs on each keystroke, so the save goes to the day that was open while typing. */
export function autosave(id: string, begin: () => (value: string) => void) {
  const i = $<HTMLTextAreaElement>(id);
  let timer = 0;
  i.oninput = () => {
    const save = begin(), v = i.value;
    clearTimeout(timer);
    const run = () => { clearTimeout(timer); waiting.delete(id); save(v); };
    waiting.set(id, run); timer = window.setTimeout(run, 700);
  };
  i.onblur = () => waiting.get(id)?.();
}
export const flushText = () => [...waiting.values()].forEach(f => f());
export function setText(id: string, v: string, force = false) {
  const i = $<HTMLTextAreaElement>(id);
  if ((force || document.activeElement !== i) && !waiting.has(id) && i.value !== v) i.value = v;
}
