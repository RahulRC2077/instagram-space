# Instagram-Space — `@git.commit.to.heal`

An approval-gated Instagram content pipeline for a faceless **disillusioned-security-
engineer** persona — lonely, awake, anti-surveillance (an Elliot-Alderson-style
archetype, original, not the show's IP). The content runs a 2-month arc: heartbreak
(the origin wound) → awakening to the broken system → taking back root → the human
signal. Claude generates it, renders the terminal-style graphics + animated Reels, and
(once you plug in a token) **publishes through Instagram's official API** — but every
batch waits for your approval before anything goes out.

```
content/week1.json  --generate-->  content-queue/drafts/  --approve-->  approved/  --post-->  Instagram
                      (renders PNGs)                     (you review)              (API)
```

Now includes: **image + carousel** posts **and animated Reels** (terminal "typing"
videos rendered with a bundled ffmpeg), a **full month** of content, **MITRE incident
story-reels**, and a reusable **`ig-reels` skill** so Claude can make more on request.

---

## 1. Quick start (no token needed — try the engine first)

```powershell
npm install
npm run generate:all   # renders the whole month + incident reels into content-queue/drafts/
npm run approve        # list what's queued
```

Open the PNGs / `reel.mp4` files in `content-queue/drafts/<id>/` to review. Nothing is
posted yet. (`npm run generate` alone does just `content/week1.json`.)

### Content included (~2 months, 72 pieces)
- `content/week1.json` … `week5.json` — **Month 1, the origin arc** (heartbreak → cracks).
- `content/week6.json` … `week9.json` — **Month 2, the awakening arc** (system → root → signal).
- `content/incidents.json` + `incidents2.json` — **9 MITRE ATT&CK incident story-reels**
  (SUNBURST/C0024, NotPetya, Stuxnet, Dream Job/C0022, WannaCry, Colonial, Equifax,
  Aurora/APT17, Log4Shell), interleaved into the post order (~one a week).
- Ask Claude (`ig-reels` skill) to generate more weeks or new reels anytime.

---

## 2. Create the Instagram account (your hands)

1. Make a **dedicated Gmail** for the brand.
2. Sign up on Instagram with handle **`git.commit.to.heal`**.
   Suggested bio:
   > security engineer. insomniac. i see the code behind everything.
   > they sell your attention — i'm just here with the truth. 🖤
   > // trust no one. verify everything.
3. Settings → **Account type → switch to Professional → Creator**. Keep it **public**.

> I can't create the account or pass the signup CAPTCHA/verification — that step is yours.

---

## 3. Meta setup — get your access token (≈20 min, one time)

This uses **"Instagram API with Instagram Login"** — no Facebook Page required.

1. Go to **developers.facebook.com** → log in → **My Apps → Create App**.
2. Use case: choose **"Other"** → type **Business** → name the app (e.g. `npf-poster`).
3. In the app dashboard: **Add product → Instagram → Set up**.
4. Open **Instagram → API setup with Instagram login**.
5. Under **"1. Generate access tokens"** → **Add account** → log in to your Instagram
   account in the popup and **authorize** these permissions:
   `instagram_business_basic`, `instagram_business_content_publish`,
   `instagram_business_manage_insights`, `instagram_business_manage_comments`.
6. Click **Generate token** → **copy it**.
7. Copy `.env.local.example` to `.env.local` and paste the token:

   ```
   IG_HANDLE=null.pointer.feelings
   IG_ACCESS_TOKEN=<paste the token>
   ```

8. Get your numeric user id:

   ```powershell
   npm run whoami
   ```

   It prints `IG_USER_ID=...` — add that line to `.env.local`.

> **Never paste the token into chat or commit `.env.local`.** It's git-ignored.
> The token generated this way is short-lived at first; the dashboard has a button to
> get a long-lived (~60-day) token — use that one. We'll automate refresh in phase 2.

---

## 4. Post

```powershell
npm run generate:all        # (re)render all drafts (images, carousels, reels)
npm run approve all         # approve everything queued
npm run post:next           # publish the next approved post (image/carousel/reel)
# or: npm run post d1-launch
```

Reels upload as video and the script waits for Instagram to finish processing before
publishing — a reel `post` can take a minute. Everything stays approval-gated.

`post` hosts each rendered PNG at a public URL (required by Instagram's API — default
host is catbox.moe, zero setup), publishes via the API, then archives the draft to
`content-queue/posted/`.

**Media hosting options** (`MEDIA_HOST` in `.env.local`):
- `catbox` — anonymous, instant, great for testing (default).
- `github` — commit PNGs to a public repo and set `GITHUB_RAW_BASE` for durable URLs.

---

## 5b. Hands-off scheduling (optional)

Once you've **approved** a batch, the scheduler can publish them automatically, one per
time slot — it only ever posts what's already in `content-queue/approved/`.

```powershell
npm run schedule:status    # show slots, what's due, queue (no token needed)
npm run schedule:dry       # show what WOULD post right now (no token needed)
npm run schedule           # publish if a slot is due (needs token)
```

Edit `schedule.json` to set the times/days (default `09:00` & `20:00`, every day).
Then run it automatically. Windows Task Scheduler, every 15 min:

```powershell
schtasks /create /tn "IG-Scheduler" /sc minute /mo 15 /tr "cmd /c cd /d C:\Users\rrchb\PycharmProjects\Instagram-Space && node src\schedule.js --once"
```

Or leave it running in a terminal: `node src/schedule.js --loop`.
State (what's been posted today) lives in `content-queue/.schedule-state.json`.
**Nothing posts without prior approval** — the scheduler never touches `drafts/`.

## 5c. Daily/weekly loop

1. Ask Claude to generate the next week's `content/weekN.json`.
2. `npm run generate content/weekN.json`
3. Review PNGs → `npm run approve <id>` for the ones you like.
4. `npm run post:next` each day (or we add a scheduler in phase 2).

---

## Project layout

```
assets/fonts/        JetBrains Mono (used by the renderer)
content/week1.json   structured post specs (edit text here)
src/render/          SVG terminal-card renderer (templates.js + render.js)
src/instagram.js     Instagram API client (publish image / carousel)
src/host.js          public media hosting (catbox / github)
src/generate.js      content.json -> rendered drafts
src/approve.js       review + approve
src/post.js          publish approved drafts
src/whoami.js        verify token + print IG_USER_ID
content-queue/       drafts/ -> approved/ -> posted/
```

## Safety / account health
- **Approval-gated**: nothing posts without `approve` + `post`.
- Don't spam DMs or post identical re-encoded video — that's what gets accounts flagged.
- Post on a human-ish cadence (1/day to start).

## Roadmap (next)
- Scheduler (cron) for hands-off posting of pre-approved batches.
- Comment/DM auto-reply via webhooks.
- Long-lived token auto-refresh.
- Insights pull (`npm run insights`) to tune content pillars.
