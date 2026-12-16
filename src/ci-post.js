// Cloud entrypoint (GitHub Actions). Publishes the NEXT approved draft, then
// notifies Telegram. The cron schedule is the slot, so there is no local
// time/slot logic here — each run posts exactly one post, in queue order.
// Secrets come from the environment (GitHub Secrets), read by config.js.
import { DIRS, requireApiCreds, config } from './config.js';
import { listDrafts } from './queue.js';
import { publishDraft } from './publish.js';
import { getPermalink } from './instagram.js';
import { notify } from './notify.js';

requireApiCreds();

const approved = listDrafts(DIRS.approved);
if (!approved.length) {
  console.log('Queue empty — nothing to post.');
  await notify(`⚠️ @${config.handle}: the approved queue is empty — no post went out. time to generate more content.`).catch(() => {});
  process.exit(0);
}

const target = approved[0];
const res = await publishDraft(target);

let permalink = '';
try { permalink = await getPermalink(res.mediaId); } catch {}
await notify(`🖤 @${config.handle} just posted ${target.id} (${target.mediaType})${permalink ? '\n' + permalink : ''}`).catch(() => {});

console.log('done:', target.id, permalink || '(no permalink)');
