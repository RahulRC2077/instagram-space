// Shared publish logic: host a draft's media, publish via the Instagram API,
// then archive the draft folder to content-queue/posted/.
// Used by both post.js (manual) and schedule.js (automated).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, DIRS, config } from './config.js';
import { moveDraft, saveDraft, fullCaption } from './queue.js';
import { hostImage } from './host.js';
import { publishImage, publishCarousel, publishReel, postComment, publishStoryImage } from './instagram.js';

// Build a first-comment hashtag block (~15 random discovery tags) for extra reach.
function firstCommentHashtags() {
  try {
    const pool = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'discovery-hashtags.json'), 'utf8'));
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 15);
    return shuffled.map((t) => '#' + t).join(' ');
  } catch { return ''; }
}

/**
 * Publish one approved draft. Returns the API result ({ mediaId, ... }).
 * log: optional function for progress lines (defaults to console.log).
 */
export async function publishDraft(target, log = console.log) {
  const caption = fullCaption(target);
  log(`Publishing ${target.id} (${target.mediaType})...`);

  let result;
  let storyImageUrl; // image reshared to Stories afterward
  if (target.mediaType === 'REEL') {
    const videoUrl = await hostImage(path.join(target._folder, target.video));
    log(`  hosted ${target.video}`);
    let coverUrl;
    if (target.images?.[0]) coverUrl = await hostImage(path.join(target._folder, target.images[0]));
    storyImageUrl = coverUrl;
    log('  uploading + waiting for video processing (can take a minute)...');
    result = await publishReel(videoUrl, caption, { coverUrl });
  } else {
    const urls = [];
    for (const img of target.images) {
      urls.push(await hostImage(path.join(target._folder, img)));
      log(`  hosted ${img}`);
    }
    storyImageUrl = urls[0];
    result = target.mediaType === 'CAROUSEL'
      ? await publishCarousel(urls, caption)
      : await publishImage(urls[0], caption);
  }

  log(`  published! media id: ${result.mediaId}`);

  // Best-effort first-comment hashtag boost (never breaks the post).
  if (config.firstComment) {
    try {
      const tags = firstCommentHashtags();
      if (tags) { await postComment(result.mediaId, tags); log('  first-comment hashtags added'); }
    } catch (e) { log('  (first comment skipped: ' + e.message + ')'); }
  }

  // Best-effort Story reshare (never breaks the post).
  if (config.storyReshare && storyImageUrl) {
    try {
      const s = await publishStoryImage(storyImageUrl);
      log('  reshared to Stories (' + s.mediaId + ')');
    } catch (e) { log('  (story reshare skipped: ' + e.message + ')'); }
  }

  target.status = 'posted';
  target.postedAt = new Date().toISOString();
  target.result = result;
  saveDraft(target._folder, target);
  moveDraft(target, DIRS.posted);
  log(`  archived -> content-queue/posted/${target.id}`);
  return result;
}
