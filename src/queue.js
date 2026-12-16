import fs from 'node:fs';
import path from 'node:path';
import { DIRS } from './config.js';

for (const d of Object.values(DIRS)) fs.mkdirSync(d, { recursive: true });

export function listDrafts(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((n) => fs.existsSync(path.join(dir, n, 'draft.json')))
    .map((n) => loadDraft(path.join(dir, n)))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function loadDraft(folder) {
  const d = JSON.parse(fs.readFileSync(path.join(folder, 'draft.json'), 'utf8'));
  d._folder = folder;
  return d;
}

export function saveDraft(folder, draft) {
  fs.mkdirSync(folder, { recursive: true });
  const copy = { ...draft };
  delete copy._folder;
  fs.writeFileSync(path.join(folder, 'draft.json'), JSON.stringify(copy, null, 2));
}

export function moveDraft(draft, toDir) {
  const dest = path.join(toDir, path.basename(draft._folder));
  fs.mkdirSync(toDir, { recursive: true });
  fs.rmSync(dest, { recursive: true, force: true });
  fs.renameSync(draft._folder, dest);
  return dest;
}

/** Final caption text = body + blank line + hashtags. */
export function fullCaption(draft) {
  const tags = (draft.hashtags || []).map((t) => (t.startsWith('#') ? t : '#' + t)).join(' ');
  return tags ? `${draft.caption}\n\n${tags}` : draft.caption;
}
