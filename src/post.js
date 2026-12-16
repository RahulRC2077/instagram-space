// Publish approved drafts to Instagram.
//   npm run post <id>     publish a specific approved draft
//   npm run post:next     publish the next approved draft (lowest order)
// Requires IG_ACCESS_TOKEN + IG_USER_ID in .env.local.
import { DIRS, requireApiCreds } from './config.js';
import { listDrafts } from './queue.js';
import { publishDraft } from './publish.js';

const args = process.argv.slice(2);
const wantNext = args.includes('--next');
const id = args.find((a) => !a.startsWith('--'));

requireApiCreds();

const approved = listDrafts(DIRS.approved);
if (!approved.length) {
  console.log('Nothing approved. Run: npm run approve all');
  process.exit(0);
}

let target;
if (wantNext) target = approved[0];
else if (id) target = approved.find((d) => d.id === id);
else { console.error('Specify a draft id, or use: npm run post:next'); process.exit(1); }

if (!target) { console.error(`No approved draft "${id}".`); process.exit(1); }

await publishDraft(target);
