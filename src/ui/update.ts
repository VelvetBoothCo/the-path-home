/** When a new version is published, open copies of the app move to it by themselves, but never while you're in the middle of something. */
import { allSaved } from './app';
import { $ } from './dom';
import { flushText } from './typing';

let waiting = false;
function moveOver() {
  if (!waiting) return;
  const typing = document.activeElement?.matches('input, textarea') || ['what', 'cardT'].some(id => $<HTMLInputElement>(id).value);
  if (typing || document.querySelector('dialog[open]') || document.querySelector('.sortable-drag')) return;
  flushText();
  if (allSaved()) { waiting = false; location.reload(); }
}
export function keepUpToDate() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  let first = !sw.controller; // the very first install is not an update
  sw.addEventListener('controllerchange', () => { if (first) { first = false; return; } waiting = true; moveOver(); });
  const look = () => { if (!document.hidden) void sw.getRegistration().then(r => r?.update()).catch(() => {}); };
  document.addEventListener('visibilitychange', look);
  setInterval(look, 30 * 60_000);
  setInterval(moveOver, 3000);
}
