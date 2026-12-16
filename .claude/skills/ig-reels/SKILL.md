---
name: ig-reels
description: Generate new content for the @git.commit.to.heal faceless Instagram page — a disillusioned security-engineer persona (lonely, awake, anti-surveillance; an Elliot-Alderson-style archetype, original, not the show's IP). Use whenever the user asks to make more posts, carousels, animated Reels, a new week or month of content, "incident storytime" reels from MITRE ATT&CK campaigns, or to render/approve/post for this Instagram-Space project. Produces the terminal-style cards and animated typing Reels in the project's own voice and pipeline.
---

# ig-reels — content engine for @git.commit.to.heal

Faceless Instagram page. Persona: a security engineer who debugged his own heartbreak
and kept going until he could see the whole system — surveillance, the attention
economy, manufactured connection, data-as-control. Lonely, insomniac, awake. He talks
to *you* (the viewer) like the last honest person left. **Elliot-Alderson-flavored, but
an original character — never the show's IP.**

## The arc (this is the spine of the content)
1. **Origin wound** — heartbreak / alienation (the old `null.pointer.feelings` material).
   It's where the disconnection started. ~10% of ongoing content.
2. **The awakening** — he realizes it's bigger than one person: the system is broken.
   Surveillance capitalism, the feed, data brokers, the mask everyone wears.
3. **Root access** — taking back control. Framed as *defensive, positive* privacy
   habits (MFA, encryption, revoking permissions, logging off).
4. **The signal** — the human under the machine; real connection as the quiet rebellion.

## Voice (keep this exact)
- **All lowercase**, terse, paranoid-poetic, dry. Short, screenshot-able lines.
- Often **second person** — addresses "you" / "friend" like a late-night DM to the one
  person still listening. (Original phrasing — do NOT lift the show's lines.)
- Metaphors map **code → society/self**: zero-trust = boundaries, telemetry = being
  watched, root access = autonomy, `rm -rf` = letting go, the feed = a slot machine.
- Equal parts lonely and awake. Never edgelord, never preachy, never cringe.
- Sign-offs (rotate): `// end of file`, `// trust no one. verify everything.`,
  `// stay awake.`, `// we are not the masks.`

## Content pillars (rotate)
1. **Awakening / system critique** (~30%) — surveillance capitalism, attention economy,
   data brokers, consumerism. Social commentary + privacy AWARENESS, never operational.
2. **Lone-hacker monologue** (~20%) — insomnia, seeing the code behind people, solitude.
3. **Dev / cybersecurity relatable pain** (~20%).
4. **Incident storytime / MITRE** (~15%) — real incidents, factual, attributed.
5. **Origin wound / heartbreak** (~10%) — where it started.
6. **Engagement bait** (~5%) — ends with a `👇` question.
Recurring: **Sunday Stack Trace** (a reel each Sunday); **incident storytime** (Saturdays).

## GUARDRAILS (non-negotiable — keeps the account postable and safe)
- Social commentary & privacy/digital-wellbeing AWARENESS only. **Never** operational
  attack instructions, malware/how-to, or anything enabling real harm.
- **Never target a real person or a specific real company** as an enemy. Critique the
  *system/pattern* (surveillance, the feed), not a named victim.
- "Root access / take back control" is always **defensive** — MFA, password managers,
  permission hygiene, encryption, logging off. Empowerment, not vigilantism.
- Incident reels: factual, attributed to MITRE ATT&CK (campaign/group id when it exists),
  no invented details.
- **No Mr. Robot IP**: no "fsociety"/"E Corp" names or logos, no lifted dialogue. Original
  archetype and wording only. Avoid glorifying crime.

## How to add content
1. Create `content/weekN.json` (or a themed file). JSON array of post objects:
   ```jsonc
   {
     "id": "d64-slug", "order": 64, "day": "Mon",
     "mediaType": "IMAGE" | "CAROUSEL" | "REEL",
     "caption": "body...\n\n// stay awake.",
     "hashtags": ["cybersecurity", "privacy", ...],   // 8–12, no '#'
     "cards": [{ "size": [1080,1080], "title": "bash",
       "lines": [ { "kind": "prompt|command|comment|string|keyword|output|error|accent|text", "text": "..." }, { "text": "" } ] }],
     // REEL instead of cards:
     "reelTitle": "3am.log", "reelScript": ["$ cmd", "", "line", "exit 0"]
   }
   ```
   `kind` colors: prompt=green, comment=grey, keyword=red, string=blue, output=muted,
   error=bold red, accent=the punch line (bold red), text=default. Reel scripts auto-color.
   Keep reel lines short (~44 chars wrap at 9:16). `order` sets queue/post sequence;
   decimals allowed, so incidents can interleave (e.g. 39.5).
2. Render: `npm run generate content/weekN.json` (or `node src/generate.js --all`).
3. Review PNGs/MP4s in `content-queue/drafts/<id>/`.
4. Approve: `npm run approve <id>` / `npm run approve all`.
5. Post: `npm run post:next` / `npm run post <id>` (needs token), or let the scheduler run.

## Scheduling
- `schedule.json` sets slots/days; `src/schedule.js` posts approved drafts in `order`.
  `npm run schedule:dry` previews; `npm run schedule` posts if due. Approval still required.
- Cadence: ~1/day is healthy for a new faceless account. Sunday = Sunday Stack Trace reel;
  Saturday = incident storytime.

## Content inventory
- `content/week1.json`..`week5.json` — Month 1, origin arc (heartbreak → cracks).
- `content/week6.json`..`week9.json` — Month 2, awakening arc (system → root → signal).
- `content/incidents.json` + `incidents2.json` — 9 MITRE incident reels (interleaved by order).
- Profile avatars: `src/avatar.js` → `assets/avatars/`; final is `assets/profile.png`.

## Pipeline internals
- `src/render/templates.js` (image cards) · `src/render/reel.js` (reel → MP4, resvg+ffmpeg).
- `src/instagram.js` (publish) · `src/host.js` (public media) · `src/publish.js` (shared).
- `src/generate.js` `src/approve.js` `src/post.js` `src/schedule.js` — the CLIs.
