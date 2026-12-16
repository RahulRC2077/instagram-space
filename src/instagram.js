// Instagram publishing via the Instagram Graph API.
// Base host is graph.facebook.com; the token + IG user id come from the
// dashboard's "Generate access tokens" section (Unified login business flow).
import { config } from './config.js';

const API = 'https://graph.facebook.com/v21.0';

async function igFetch(url, params, method = 'POST') {
  const body = new URLSearchParams({ ...params, access_token: config.accessToken });
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: method === 'GET' ? undefined : body,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    const e = json.error || {};
    throw new Error(`IG API ${res.status}: ${e.message || JSON.stringify(json)} (code ${e.code ?? '?'})`);
  }
  return json;
}

async function igGet(path, params = {}) {
  const qs = new URLSearchParams({ ...params, access_token: config.accessToken });
  const res = await fetch(`${API}/${path}?${qs}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    const e = json.error || {};
    throw new Error(`IG API ${res.status}: ${e.message || JSON.stringify(json)} (code ${e.code ?? '?'})`);
  }
  return json;
}

/** Fetch the account's username to confirm the token reaches it. */
export async function fetchMe() {
  const r = await igGet(config.userId, { fields: 'username' });
  return { user_id: r.id, username: r.username };
}

async function createImageContainer(imageUrl, caption, isCarouselItem = false) {
  const params = { image_url: imageUrl };
  if (caption) params.caption = caption;
  if (isCarouselItem) params.is_carousel_item = 'true';
  const r = await igFetch(`${API}/${config.userId}/media`, params);
  return r.id;
}

async function publishContainer(creationId) {
  const r = await igFetch(`${API}/${config.userId}/media_publish`, { creation_id: creationId });
  return r.id;
}

/** Publish a single image. imageUrl must be a public https url. */
export async function publishImage(imageUrl, caption) {
  const containerId = await createImageContainer(imageUrl, caption);
  const mediaId = await publishContainer(containerId);
  return { mediaId, containerId };
}

/** Publish a carousel (2–10 images). imageUrls must be public https urls. */
export async function publishCarousel(imageUrls, caption) {
  if (imageUrls.length < 2 || imageUrls.length > 10) {
    throw new Error('Carousel needs 2–10 images');
  }
  const childIds = [];
  for (const url of imageUrls) {
    childIds.push(await createImageContainer(url, '', true));
  }
  const parent = await igFetch(`${API}/${config.userId}/media`, {
    media_type: 'CAROUSEL',
    children: childIds.join(','),
    caption: caption || '',
  });
  const mediaId = await publishContainer(parent.id);
  return { mediaId, containerId: parent.id, childIds };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Poll a media container until it finishes processing (needed for video/Reels). */
async function waitForContainer(containerId, { tries = 40, delayMs = 5000 } = {}) {
  for (let i = 0; i < tries; i++) {
    const r = await igGet(containerId, { fields: 'status_code,status' });
    if (r.status_code === 'FINISHED') return;
    if (r.status_code === 'ERROR') throw new Error(`Container processing failed: ${r.status || 'ERROR'}`);
    await sleep(delayMs);
  }
  throw new Error('Timed out waiting for video to finish processing');
}

/**
 * Publish a Reel. videoUrl (and optional coverUrl) must be public https urls.
 * shareToFeed also shows it on the main grid.
 */
export async function publishReel(videoUrl, caption, { coverUrl, shareToFeed = true } = {}) {
  const params = {
    media_type: 'REELS',
    video_url: videoUrl,
    caption: caption || '',
    share_to_feed: String(shareToFeed),
  };
  if (coverUrl) params.cover_url = coverUrl;
  const container = await igFetch(`${API}/${config.userId}/media`, params);
  await waitForContainer(container.id);
  const mediaId = await publishContainer(container.id);
  return { mediaId, containerId: container.id };
}

/** Publish an image to Stories (public url). Boosts reach alongside the feed post. */
export async function publishStoryImage(imageUrl) {
  const container = await igFetch(`${API}/${config.userId}/media`, {
    media_type: 'STORIES',
    image_url: imageUrl,
  });
  const mediaId = await publishContainer(container.id);
  return { mediaId, containerId: container.id };
}

/** Post a comment on one of your own media items (e.g. a first-comment hashtag block). */
export async function postComment(mediaId, message) {
  const r = await igFetch(`${API}/${mediaId}/comments`, { message });
  return r.id;
}

/** Get the public permalink for a published media id. */
export async function getPermalink(mediaId) {
  const r = await igGet(mediaId, { fields: 'permalink' });
  return r.permalink;
}

/** Basic account insights (reach, etc.). */
export async function accountInsights() {
  return igGet(`${config.userId}/insights`, {
    metric: 'reach,follower_count,profile_views',
    period: 'day',
  });
}
