// Exchange the current short-lived token for a long-lived (~60-day) one and
// write it back into .env.local. Run again anytime before it expires to refresh.
//   npm run token
// Requires IG_APP_ID, IG_APP_SECRET, and a currently-valid IG_ACCESS_TOKEN.
import fs from 'node:fs';
import { config, ENV_PATH } from './config.js';

if (!config.accessToken || !config.appId || !config.appSecret) {
  console.error('Need IG_ACCESS_TOKEN, IG_APP_ID and IG_APP_SECRET in .env.local.');
  process.exit(1);
}

const url = 'https://graph.facebook.com/v21.0/oauth/access_token?' + new URLSearchParams({
  grant_type: 'fb_exchange_token',
  client_id: config.appId,
  client_secret: config.appSecret,
  fb_exchange_token: config.accessToken,
});

const res = await fetch(url);
const json = await res.json();
if (!res.ok || !json.access_token) {
  console.error('Exchange failed:', JSON.stringify(json));
  process.exit(1);
}

const { access_token, expires_in } = json;
const days = expires_in ? Math.round(expires_in / 86400) : 60;

// Write the new token back into .env.local.
let env = fs.readFileSync(ENV_PATH, 'utf8');
env = env.replace(/^IG_ACCESS_TOKEN=.*$/m, 'IG_ACCESS_TOKEN=' + access_token);
fs.writeFileSync(ENV_PATH, env);

console.log(`Long-lived token saved to .env.local. Valid ~${days} days.`);
console.log('Re-run "npm run token" before it expires to refresh (resets the ~60-day clock).');
