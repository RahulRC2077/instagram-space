// Review + approve drafts. Approving moves a draft from drafts/ -> approved/.
//   npm run approve            list
//   npm run approve <id>       approve one
//   npm run approve all        approve everything queued
import { DIRS } from './config.js';
import { listDrafts, moveDraft } from './queue.js';

const arg = process.argv[2];

function describe(d) {
  const kind = d.mediaType === 'REEL' ? `REEL ${d.durationSec || '?'}s`
    : d.mediaType === 'CAROUSEL' ? `CAROUSEL ${d.images.length}`
    : 'IMAGE';
  return `  ${d.id.padEnd(24)} ${(d.day || '').padEnd(4)} ${kind}`;
}

if (!arg) {
  const drafts = listDrafts(DIRS.drafts);
  const approved = listDrafts(DIRS.approved);
  if (!drafts.length && !approved.length) {
    console.log('No drafts. Run: npm run generate');
  } else {
    console.log('\n=== DRAFTS (awaiting approval) ===');
    for (const d of drafts) { console.log(describe(d)); console.log(`      "${d.caption.split('\n')[0]}"`); }
    console.log('\n=== APPROVED (ready to post) ===');
    for (const d of approved) console.log(describe(d));
    console.log('\nApprove:  npm run approve <id>   |   npm run approve all');
  }
} else if (arg === 'all') {
  const drafts = listDrafts(DIRS.drafts);
  for (const d of drafts) { d.status = 'approved'; moveDraft(d, DIRS.approved); console.log(`approved ${d.id}`); }
  console.log(`\n${drafts.length} drafts approved.`);
} else {
  const d = listDrafts(DIRS.drafts).find((x) => x.id === arg);
  if (!d) { console.error(`No draft "${arg}". Run: npm run approve`); process.exit(1); }
  d.status = 'approved'; moveDraft(d, DIRS.approved);
  console.log(`approved ${d.id} -> content-queue/approved/`);
}
