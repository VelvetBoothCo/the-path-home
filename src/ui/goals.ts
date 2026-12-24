import { KINDS, monthlyTotal, nextStep, progress, quarter, readNumber, reached, show, type Goal, type GoalKind } from '../core/goals';
import { play } from '../core/sound';
import { shiftDay, toDate, uid } from '../core/model';
import { today } from './actions';
import { app, change } from './app';
import { $, el } from './dom';
import { burst, toast } from './feedback';

const input = (id: string) => $<HTMLInputElement>(id);
const setGoals = (goals: Goal[]) => change({ ...app.state, me: { ...app.state.me, goals } });
const put = (g: Goal) => setGoals(app.state.me.goals.map(x => (x.id === g.id ? g : x)));
const date = (k: string) => toDate(k).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/* ---- add or change a goal ---- */
const box = $<HTMLDialogElement>('goalBox');
let kind: GoalKind = 'save', editing: Goal | undefined;
const kindButtons = KINDS.map(k => { const b = el('button', 'opt', k.name); b.type = 'button'; b.onclick = () => { kind = k.id; labels(); }; return b; });
$('goalKinds').append(...kindButtons);
function labels() {
  const k = KINDS.find(x => x.id === kind)!;
  kindButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(KINDS[i].id === kind)));
  input('gName').placeholder = k.example; $('gNowL').textContent = k.now; $('gTargetL').textContent = k.target;
  if (!editing) input('gTarget').value = kind === 'debt' ? '0' : input('gTarget').value === '0' ? '' : input('gTarget').value;
}
function open(g?: Goal) {
  editing = g; kind = g?.kind ?? 'save';
  $('goalT').textContent = g ? 'Change this goal' : 'New big goal';
  $('goalKindWrap').hidden = !!g; $('gStartWrap').hidden = !g; $('gDel').hidden = !g; $('gErr').hidden = true;
  input('gName').value = g?.t ?? ''; input('gNow').value = g ? String(g.now) : ''; input('gTarget').value = g ? String(g.target) : '';
  input('gStart').value = g ? String(g.start) : ''; input('gBy').value = g?.by ?? ''; input('gBy').min = shiftDay(today(), 1);
  labels(); box.showModal(); box.scrollTop = 0;
}
const oops = (id: string, text: string, field: string) => { $(id).textContent = text; $(id).hidden = false; input(field).focus(); };
box.querySelector('form')!.onsubmit = e => {
  e.preventDefault();
  const now = readNumber(input('gNow').value), target = readNumber(input('gTarget').value), by = input('gBy').value;
  const start = editing ? readNumber(input('gStart').value) : now;
  if (now === null) return oops('gErr', 'Type a number for where you are now.', 'gNow');
  if (target === null) return oops('gErr', 'Type a number for your goal.', 'gTarget');
  if (start === null) return oops('gErr', 'Type a number for where you started.', 'gStart');
  if (start === target) return oops('gErr', 'Your goal is the same as where you started. Change one of them.', 'gTarget');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(by) || (by !== editing?.by && by <= today())) return oops('gErr', 'Pick a date in the future.', 'gBy');
  const g: Goal = { id: editing?.id ?? uid(), kind, t: input('gName').value.trim() || KINDS.find(k => k.id === kind)!.example, start, now, target, by, updated: !editing || now !== editing.now ? today() : editing.updated };
  box.close();
  if (editing) put(g); else setGoals([...app.state.me.goals, g]);
};
$('gCancel').onclick = () => box.close();
$('gDel').onclick = () => {
  const before = app.state.me.goals; box.close();
  setGoals(before.filter(x => x.id !== editing!.id)); toast('Goal deleted.', () => setGoals(before));
};
$('newGoal').onclick = () => open();

/* ---- update one number ---- */
const upd = $<HTMLDialogElement>('nowBox');
let updating: Goal;
function openNow(g: Goal) {
  updating = g; $('nowT').textContent = g.t; $('nowL').textContent = KINDS.find(k => k.id === g.kind)!.now; $('nowErr').hidden = true;
  input('nowN').value = String(g.now); upd.showModal(); input('nowN').select();
}
upd.querySelector('form')!.onsubmit = e => {
  e.preventDefault();
  const now = readNumber(input('nowN').value);
  if (now === null) return oops('nowErr', 'Type a number, like 1250.', 'nowN');
  const before = updating, after = { ...before, now, updated: today() }, q = quarter(after);
  upd.close(); put(after);
  const up = q > quarter(before);
  if (up) { play('levelUp', app.state.me.sound); burst(40); }
  toast(reached(after) && up ? `You did it! ${after.t}` : up ? `${q * 25}% of the way there!` : 'Updated.', () => put(before));
};
$('nowCancel').onclick = () => upd.close();

export function drawGoals() {
  const goals = app.state.me.goals, sum = monthlyTotal(goals, today());
  $('goalList').replaceChildren(...goals.map(g => {
    const w = el('div', 'nes-container goalcard'), pct = Math.floor(progress(g) * 100), row = el('div', 'row'), bar = el('div', 'bar'), fill = el('i'), acts = el('div', 'acts');
    fill.style.width = progress(g) * 100 + '%'; bar.append(fill);
    bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', g.t); bar.setAttribute('aria-valuenow', String(pct));
    row.append(el('b', '', show(g.kind, g.now)), el('span', '', `goal ${show(g.kind, g.target)}`));
    const a = el('button', 'nes-btn is-success', 'Update'), b = el('button', 'nes-btn', 'Change');
    a.setAttribute('aria-label', 'Update: ' + g.t); b.setAttribute('aria-label', 'Change: ' + g.t); a.onclick = () => openNow(g); b.onclick = () => open(g); acts.append(a, b);
    w.append(el('h3', '', g.t), row, bar, el('p', 'hint', `${pct}% there. By ${date(g.by)}.`), el('p', 'step', nextStep(g, today())), acts);
    return w;
  }));
  $('goalSum').hidden = sum === null;
  if (sum !== null) $('goalSum').textContent = `Savings and debt together: about ${show('save', sum)} a month. If that's too much, move one of the dates.`;
  $('goalNone').hidden = goals.length > 0;
}
