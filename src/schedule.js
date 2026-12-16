// Approval-gated scheduler. Publishes ONE already-approved post per scheduled
// slot that has passed today. It never posts anything you haven't approved.
//
//   npm run schedule -- --status     show config, state, queue, what's due
//   npm run schedule -- --dry-run    check + print what WOULD post (no token needed)
//   npm run schedule -- --once       publish if a slot is due (needs token)
//   npm run schedule -- --loop       keep running, check every minute (needs token)
//
// Typically you run `--once` from OS cron / Windows Task Scheduler every ~15 min,
// or leave `--loop` running. Only pre-approved drafts in content-queue/approved/
// are eligible, in queue order.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, DIRS, config, requireApiCreds } from './config.js';
import { listDrafts } from './queue.js';
import { publishDraft } from './publish.js';
import { getPermalink } from './instagram.js';
import { notify } from './notify.js';

const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'schedule.json'), 'utf8'));
const STATE_FILE = path.join(ROOT, 'content-queue', '.schedule-state.json');
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const args = process.argv.slice(2);
const mode = args.includes('--status') ? 'status'
  : args.includes('--dry-run') ? 'dry'
  : args.includes('--heartbeat') ? 'heartbeat'
  : args.includes('--loop') ? 'loop'
  : 'once';

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { return { date: '', count: 0, history: [] }; }
}
function saveState(s) { fs.writeFileSync(STATE_FILE, JSON.stringify(s, null, 2)); }

function now() {
  const d = new Date();
  const hhmm = d.toTimeString().slice(0, 5);
  return { date: d.toISOString().slice(0, 10), day: DAY_NAMES[d.getDay()], hhmm };
}

/** How many of today's slots have passed, and whether today is an active day. */
function schedulePosition() {
  const t = now();
  const activeDay = CFG.days.includes(t.day);
  const slotsPassed = activeDay ? CFG.slots.filter((s) => s <= t.hhmm).length : 0;
  const nextSlot = CFG.slots.find((s) => s > t.hhmm);
  return { ...t, activeDay, slotsPassed, nextSlot };
}

function dueTarget(state, pos) {
  if (!pos.activeDay) return { due: false, reason: `${pos.day} is not an active posting day` };
  const count = state.date === pos.date ? state.count : 0;
  if (count >= pos.slotsPassed) {
    return { due: false, reason: pos.slotsPassed === 0 ? `no slot reached yet (next ${pos.nextSlot || 'tomorrow'})` : `already posted ${count}/${pos.slotsPassed} due slot(s) today` };
  }
  const approved = listDrafts(DIRS.approved);
  if (!approved.length) return { due: false, reason: 'a slot is due but the approved queue is empty' };
  return { due: true, target: approved[0], count };
}

async function runOnce({ dry }) {
  const state = loadState();
  const pos = schedulePosition();
  const d = dueTarget(state, pos);
  if (!d.due) { console.log(`[${pos.date} ${pos.hhmm}] nothing to post — ${d.reason}.`); return false; }

  if (dry) {
    console.log(`[${pos.date} ${pos.hhmm}] DUE -> would publish "${d.target.id}" (${d.target.mediaType})`);
    console.log(`   caption: "${d.target.caption.split('\n')[0]}"`);
    console.log('   (dry-run: nothing sent)');
    return true;
  }

  requireApiCreds();
  const res = await publishDraft(d.target);
  let permalink = '';
  try { permalink = await getPermalink(res.mediaId); } catch {}
  await notify(`🖤 @${config.handle} just posted ${d.target.id} (${d.target.mediaType})${permalink ? '\n' + permalink : ''}`);
  const fresh = state.date === pos.date ? state : { date: pos.date, count: 0, history: [] };
  fresh.date = pos.date;
  fresh.count += 1;
  fresh.history = [...(fresh.history || []), { id: d.target.id, at: new Date().toISOString() }].slice(-50);
  saveState(fresh);
  return true;
}

if (mode === 'status') {
  const pos = schedulePosition();
  const state = loadState();
  const approved = listDrafts(DIRS.approved);
  const d = dueTarget(state, pos);
  console.log('Schedule:', CFG.slots.join(', '), 'on', CFG.days.join('/'));
  console.log(`Now: ${pos.date} ${pos.hhmm} (${pos.day})  | slots passed today: ${pos.slotsPassed}  | next slot: ${pos.nextSlot || 'tomorrow'}`);
  console.log(`Posted today: ${state.date === pos.date ? state.count : 0}  | approved in queue: ${approved.length}`);
  console.log(`Status: ${d.due ? `DUE -> ${d.target.id}` : 'idle — ' + d.reason}`);
  if (approved.length) console.log('Next up:', approved.slice(0, 5).map((a) => a.id).join(', '));
} else if (mode === 'heartbeat') {
  await notify('🖤 git.commit.to.heal auto-poster: engine check OK. the scheduled task reached me and ran. first real posts tomorrow 9am (3/day). // stay awake.');
  console.log('heartbeat sent');
} else if (mode === 'dry') {
  await runOnce({ dry: true });
} else if (mode === 'once') {
  await runOnce({ dry: false });
} else if (mode === 'loop') {
  console.log('Scheduler loop started. Checking every 60s. Ctrl+C to stop.');
  const tick = async () => { try { await runOnce({ dry: false }); } catch (e) { console.error('tick error:', e.message); } };
  await tick();
  setInterval(tick, 60_000);
}
