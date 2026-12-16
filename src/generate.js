// Turn a content file into rendered drafts in content-queue/drafts/.
//   node src/generate.js                      -> content/week1.json
//   node src/generate.js content/week2.json   -> a specific file
//   node src/generate.js --all                -> every content/*.json
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, DIRS, config } from './config.js';
import { renderCardToFile } from './render/render.js';
import { saveDraft } from './queue.js';

const REEL_CLI = path.join(ROOT, 'src', 'render', 'reel.js');

function contentFiles() {
  const dir = path.join(ROOT, 'content');
  if (process.argv.includes('--all')) {
    return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f));
  }
  return [process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(dir, 'week1.json')];
}

let made = 0;
for (const file of contentFiles()) {
  const items = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const item of items) {
    const folder = path.join(DIRS.drafts, item.id);
    fs.mkdirSync(folder, { recursive: true });
    const draft = {
      id: item.id, order: item.order, day: item.day,
      mediaType: item.mediaType, phase: item.phase || 1,
      caption: item.caption, hashtags: item.hashtags || [],
      images: [], video: null, status: 'draft',
    };

    if (item.mediaType === 'REEL') {
      // Render each reel in its own child process so native frame memory is
      // reclaimed per reel (avoids fragmentation across a large batch).
      const script = item.reelScript || (item.cards?.[0]?.lines || []).map((l) => l.text);
      const specPath = path.join(folder, 'reel.spec.json');
      fs.writeFileSync(specPath, JSON.stringify({ script, title: item.reelTitle || 'reel.log', handle: config.handle }));
      const out = execFileSync(process.execPath, [REEL_CLI, specPath, path.join(folder, 'reel.mp4')], { encoding: 'utf8' });
      draft.video = 'reel.mp4';
      draft.images = ['cover.png']; // used as cover_url
      draft.durationSec = Number(out.match(/rendered ([\d.]+)s/)?.[1]) || null;
      console.log(`drafted ${item.id} (REEL ${draft.durationSec}s)`);
    } else {
      (item.cards || []).forEach((card, i) => {
        const name = item.cards.length > 1 ? `slide-${i + 1}.png` : 'card.png';
        renderCardToFile({ ...card, handle: config.handle }, path.join(folder, name));
        draft.images.push(name);
      });
      console.log(`drafted ${item.id} (${item.mediaType}) -> ${draft.images.length} image(s)`);
    }
    saveDraft(folder, draft);
    made++;
  }
}

console.log(`\n${made} drafts in content-queue/drafts/. Next: npm run approve`);
