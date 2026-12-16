// Verify your token and print your numeric IG_USER_ID (needed in .env.local).
// Run after you paste IG_ACCESS_TOKEN:  node src/whoami.js
import { config } from './config.js';
import { fetchMe } from './instagram.js';

if (!config.accessToken) {
  console.error('Set IG_ACCESS_TOKEN in .env.local first.');
  process.exit(1);
}
const me = await fetchMe();
console.log('Token works. Account:', me.username);
console.log('\nPut this in .env.local:');
console.log(`IG_USER_ID=${me.user_id}`);
