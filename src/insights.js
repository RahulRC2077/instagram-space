// Quick account insights pull (phase 2+ use). Requires API creds.
import { requireApiCreds } from './config.js';
import { fetchMe, accountInsights } from './instagram.js';

requireApiCreds();

const me = await fetchMe();
console.log('account:', me);

try {
  const ins = await accountInsights();
  console.log(JSON.stringify(ins, null, 2));
} catch (e) {
  console.log('insights unavailable yet (new accounts need some activity first):', e.message);
}
