import { makeBackup, readBackup } from '../core/backup';
import { areaOf, HOME_LEVELS, missingGoalTaps, signed, stageIndex, STAGES, TARGETS, total } from '../core/model';
import { CREDITS } from '../credits';
import { today } from './actions';
import { app, change, replace } from './app';
import { $, el } from './dom';
import { openEdit } from './edit';
import { toast } from './feedback';
import { newTap } from './today';
import { autosave, flushText, setText } from './typing';

const setMe = (ch: Partial<typeof app.state.me>) => change({ ...app.state, me: { ...app.state.me, ...ch } });
const LENGTHS = ['about 8 months', 'about 16 months', 'about 2 years 9 months'];
autosave('future', () => v => setMe({ future: v }));
$('newTap').onclick = () => newTap('health');
$('goalTaps').onclick = () => {
  const more = missingGoalTaps(app.state.me.taps), ids = new Set(more.map(x => x.id));
  setMe({ taps: [...app.state.me.taps, ...more] });
  toast(`${more.length} ${more.length === 1 ? 'button' : 'buttons'} added to Today.`, () => setMe({ taps: app.state.me.taps.filter(x => !ids.has(x.id)) }));
};

/* ---- back up and restore ---- */
$('backup').onclick = async () => {
  flushText();
  const file = new File([makeBackup(app.state, new Date())], `the-path-home-backup-${today()}.json`, { type: 'application/json' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const a = el('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  toast('Back up file saved to your downloads.');
};
const picker = $<HTMLInputElement>('restoreFile'), ask = $<HTMLDialogElement>('confirm');
export const chooseBackup = () => picker.click();
$('restore').onclick = chooseBackup;
picker.onchange = async () => {
  const f = picker.files?.[0]; picker.value = '';
  if (!f) return;
  try {
    const next = readBackup(await f.text()), hello = $<HTMLDialogElement>('hello');
    const load = () => { flushText(); const before = app.state, wasFirst = hello.open; hello.close(); replace(next); toast('Your path is back.', wasFirst ? undefined : () => replace(before)); };
    if (hello.open) return load();
    $('confirmText').textContent = `The file has ${total(next).toLocaleString('en-US')} points. It replaces the ${total(app.state).toLocaleString('en-US')} points and everything else in the app now.`;
    $('confirmYes').onclick = () => { ask.close(); load(); };
    ask.showModal();
  } catch (e) { $('fileNote').hidden = false; $('fileNote').textContent = toastText(e); toast(toastText(e)); }
};
const toastText = (e: unknown) => (e instanceof Error && e.message.startsWith('This file') ? e.message + ' Nothing was changed.' : "That file couldn't be opened. Nothing was changed.");
$('confirmNo').onclick = () => ask.close();

$('credits').append(...CREDITS.map(c => {
  const li = el('li'), a = el('a', '', c.name); a.href = c.url; a.target = '_blank'; a.rel = 'noreferrer';
  li.append(a, el('span', '', `${c.use}. ${c.by}`), el('small', '', c.license)); return li;
}));

const creditsBox = $<HTMLDialogElement>('creditsBox');
$('showCredits').onclick = () => { creditsBox.showModal(); creditsBox.scrollTop = 0; };
$('hideCredits').onclick = () => creditsBox.close();

export function drawPath(force = false) {
  const { me } = app.state, si = stageIndex(total(app.state), me.target);
  setText('future', me.future, force);
  $('stages').replaceChildren(...STAGES.map(([f, name], i) => { const li = el('li', i <= si ? 'on' : '', name); li.append(el('span', '', i === si ? "I'm here" : Math.round(f * me.target).toLocaleString('en-US'))); return li; }));
  $('targets').replaceChildren(...TARGETS.map((n, i) => { const b = el('button', 'opt', `Level ${HOME_LEVELS[i]}`); b.append(el('small', '', LENGTHS[i])); b.setAttribute('aria-pressed', String(n === me.target)); b.onclick = () => setMe({ target: n }); return b; }));
  $('goalTapsWrap').hidden = !missingGoalTaps(me.taps).length;
  $('taps').replaceChildren(...me.taps.map(x => {
    const li = el('li'), b = el('button'); b.append(el('span', '', x.t), el('b', x.p < 0 ? 'minus' : 'plus', signed(x.p)));
    b.onclick = () => openEdit('Change button', { ...x, a: areaOf(x) }, (t, p, a) => setMe({ taps: app.state.me.taps.map(y => (y.id === x.id ? { ...y, t, p, a } : y)) }), { del: () => setMe({ taps: app.state.me.taps.filter(y => y.id !== x.id) }) });
    li.append(b); return li;
  }));
}
