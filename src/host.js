// Media hosting: Instagram's API can only publish from a PUBLIC url,
// so a locally rendered PNG/MP4 must be uploaded somewhere reachable first.
import fs from 'node:fs';
import path from 'node:path';
import { config, ROOT } from './config.js';

const UA = 'git.commit.to.heal-bot/1.0 (+https://instagram.com)';

// --- catbox.moe: anonymous, zero-setup. Works from residential IPs, but
//     blocks datacenter/cloud IPs (e.g. GitHub Actions) with 412. -----------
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

// --- 0x0.st: programmatic-friendly, allows cloud IPs, any file type. -------
async function uploadTo0x0(filePath) {
  const data = fs.readFileSync(filePath);
  const form = new FormData();
  form.append('file', new Blob([data]), path.basename(filePath));
  const res = await fetch('https://0x0.st', { method: 'POST', body: form, headers: { 'User-Agent': UA } });
  const text = (await res.text()).trim();
  if (!res.ok || !text.startsWith('http')) {
    throw new Error(`0x0.st upload failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return text;
}

// --- tmpfiles.org: fallback host, also cloud-friendly. ---------------------
async function uploadToTmpfiles(filePath) {
  const data = fs.readFileSync(filePath);
  const form = new FormData();
  form.append('file', new Blob([data]), path.basename(filePath));
  const res = await fetch('https://tmpfiles.org/api/v1/upload', { method: 'POST', body: form, headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`tmpfiles upload failed (${res.status})`);
  const j = await res.json();
  const url = j?.data?.url;
  if (!url) throw new Error('tmpfiles upload failed: no url in response');
  // Convert the viewer url to a direct-download url Instagram can fetch.
  return url.replace('://tmpfiles.org/', '://tmpfiles.org/dl/');
}

// --- github raw: durable; serves the file committed to a PUBLIC repo at its
//     real repo-relative path. No IP blocks, correct content-type. -----------
function githubRawUrl(filePath) {
  if (!config.githubRawBase) {
    throw new Error('MEDIA_HOST=github requires GITHUB_RAW_BASE in .env.local');
  }
  const rel = path.relative(ROOT, filePath).split(path.sep).map(encodeURIComponent).join('/');
  return `${config.githubRawBase.replace(/\/$/, '')}/${rel}`;
}

/** Return a public https url for a local media file. */
export async function hostImage(filePath) {
  if (config.mediaHost === 'github') return githubRawUrl(filePath);
  if (config.mediaHost === 'catbox') return uploadToCatbox(filePath);
  // Default 'cloud': try 0x0.st, fall back to tmpfiles.org.
  try {
    return await uploadTo0x0(filePath);
  } catch (e) {
    console.log(`  (0x0.st failed: ${e.message}; trying tmpfiles.org)`);
    return await uploadToTmpfiles(filePath);
  }
}
