// Media hosting: Instagram's API can only publish from a PUBLIC url,
// so a locally rendered PNG must be uploaded somewhere reachable first.
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

// --- catbox.moe: anonymous, zero-setup, good for testing ------------------
async function uploadToCatbox(filePath) {
  const data = fs.readFileSync(filePath);
  const form = new FormData();
  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', new Blob([data]), path.basename(filePath));
  const res = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form });
  const text = (await res.text()).trim();
  if (!res.ok || !text.startsWith('http')) {
    throw new Error(`catbox upload failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return text;
}

// --- github raw: durable; assumes the file is committed to a public repo --
function githubRawUrl(filePath) {
  if (!config.githubRawBase) {
    throw new Error('MEDIA_HOST=github requires GITHUB_RAW_BASE in .env.local');
  }
  return `${config.githubRawBase.replace(/\/$/, '')}/${path.basename(filePath)}`;
}

/** Return a public https url for a local image file. */
export async function hostImage(filePath) {
  if (config.mediaHost === 'github') return githubRawUrl(filePath);
  return uploadToCatbox(filePath);
}
