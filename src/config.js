import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');

// Load .env.local if present (zero-dependency; Node >= 21).
const envPath = path.join(ROOT, '.env.local');
if (fs.existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // Fallback parser for older runtimes.
    for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  }
}

export const config = {
  handle: process.env.IG_HANDLE || 'git.commit.to.heal',
  accessToken: process.env.IG_ACCESS_TOKEN || '',
  userId: process.env.IG_USER_ID || '',
  appId: process.env.IG_APP_ID || '',
  appSecret: process.env.IG_APP_SECRET || '',
  mediaHost: process.env.MEDIA_HOST || 'catbox',
  githubRawBase: process.env.GITHUB_RAW_BASE || '',
  notifyWebhook: process.env.NOTIFY_WEBHOOK || '',
  telegramToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramChat: process.env.TELEGRAM_CHAT_ID || '',
  firstComment: process.env.FIRST_COMMENT === 'on',
  storyReshare: process.env.STORY_RESHARE === 'on',
};

export const ENV_PATH = envPath;

export function requireApiCreds() {
  const missing = [];
  if (!config.accessToken) missing.push('IG_ACCESS_TOKEN');
  if (!config.userId) missing.push('IG_USER_ID');
  if (missing.length) {
    throw new Error(
      `Missing ${missing.join(', ')} in .env.local. See README "Meta setup". ` +
      `You can still generate + approve + render without these; they are only needed to post.`
    );
  }
}

export const DIRS = {
  drafts: path.join(ROOT, 'content-queue', 'drafts'),
  approved: path.join(ROOT, 'content-queue', 'approved'),
  posted: path.join(ROOT, 'content-queue', 'posted'),
};
