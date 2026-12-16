// Reel renderer: turns a script (array of lines) into a vertical 9:16 MP4
// with a terminal "typing" animation, blinking cursor, and a hold at the end.
// Frames are rendered with resvg (same engine as the still cards); ffmpeg
// stitches them into an Instagram-ready H.264 video (with a silent audio track
// so the Reels API always accepts it).
import { Resvg } from '@resvg/resvg-js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { wrap, COLORS } from './templates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const FONT_FILES = [
  path.join(ROOT, 'assets', 'fonts', 'JetBrainsMono-Regular.ttf'),
  path.join(ROOT, 'assets', 'fonts', 'JetBrainsMono-Bold.ttf'),
];

const W = 1080, H = 1920, FPS = 30;

function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Classify a plain script line into a color kind.
function classify(text) {
  const t = text.trim();
  if (t.startsWith('//')) return 'comment';
  if (/^(traceback|runtimeerror|typeerror|valueerror|error|exception|exit code|rm:|segmentation|fatal|\s*file ")/i.test(t)) return 'error';
  if (/^\$\s/.test(t)) return 'prompt';
  return 'text';
}

// Expand a script into wrapped, classified display lines.
function toDisplayLines(script, fontSize) {
  const padX = 64;
  const charW = fontSize * 0.6;
  const maxChars = Math.floor((W - padX * 2) / charW);
  const out = [];
  for (const raw of script) {
    if (raw === '' ) { out.push({ kind: 'blank', text: '' }); continue; }
    const kind = classify(raw);
    for (const w of wrap(raw, maxChars)) out.push({ kind, text: w });
  }
  return out;
}

function frameSvg(displayLines, typedChars, cursorOn, { fontSize, title, handle }) {
  const padX = 64;
  const lineH = Math.round(fontSize * 1.6);
  const titleH = 96;
  const charW = fontSize * 0.6;
  const nLines = displayLines.length;
  const blockH = nLines * lineH;
  const startY = titleH + Math.max(fontSize * 2, (H - titleH - blockH) / 2) + fontSize;

  // How many chars revealed per line.
  let remaining = typedChars;
  const els = [];
  let cursor = null;
  displayLines.forEach((ln, i) => {
    const y = startY + i * lineH;
    const len = ln.text.length;
    let shown = '';
    if (ln.kind === 'blank') {
      // blank lines consume nothing
    } else if (remaining >= len) {
      shown = ln.text;
      remaining -= len;
    } else if (remaining > 0) {
      shown = ln.text.slice(0, remaining);
      cursor = { x: padX + shown.length * charW, y };
      remaining = 0;
    } else {
      cursor = cursor || null; // not reached yet
    }
    if (shown) {
      const fill = COLORS[ln.kind] || COLORS.text;
      const weight = ln.kind === 'error' ? 'bold' : 'normal';
      els.push(`<text x="${padX}" y="${y}" font-family="JetBrains Mono" font-size="${fontSize}" font-weight="${weight}" fill="${fill}" xml:space="preserve">${escapeXml(shown)}</text>`);
    }
  });

  // If fully typed, park a blinking cursor at the end of the last non-blank line.
  if (remaining > 0 || cursor === null) {
    for (let i = nLines - 1; i >= 0; i--) {
      if (displayLines[i].kind !== 'blank') {
        cursor = { x: padX + displayLines[i].text.length * charW, y: startY + i * lineH };
        break;
      }
    }
  }
  const cursorEl = (cursor && cursorOn)
    ? `<rect x="${cursor.x + 4}" y="${cursor.y - fontSize + 6}" width="${charW * 0.9}" height="${fontSize}" fill="${COLORS.prompt}"/>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${W}" height="${H}" fill="${COLORS.bg}"/>
  <rect x="32" y="40" width="${W - 64}" height="${titleH}" rx="20" fill="${COLORS.titlebar}"/>
  <circle cx="80" cy="${40 + titleH / 2}" r="13" fill="${COLORS.dotRed}"/>
  <circle cx="122" cy="${40 + titleH / 2}" r="13" fill="${COLORS.dotYellow}"/>
  <circle cx="164" cy="${40 + titleH / 2}" r="13" fill="${COLORS.dotGreen}"/>
  <text x="${W / 2}" y="${40 + titleH / 2 + 11}" font-family="JetBrains Mono" font-size="30" fill="${COLORS.comment}" text-anchor="middle">${escapeXml(title)}</text>
  ${els.join('\n  ')}
  ${cursorEl}
  <text x="${W - padX}" y="${H - 70}" font-family="JetBrains Mono" font-size="30" fill="${COLORS.watermark}" text-anchor="end" opacity="0.85">@${escapeXml(handle)}</text>
</svg>`;
}

function renderPng(svg) {
  return new Resvg(svg, {
    fitTo: { mode: 'width', value: W },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'JetBrains Mono' },
  }).render().asPng();
}

/**
 * Render a reel to MP4.
 * opts: { script:[...], title, handle, fontSize=42, cps=26, holdSec=2.5, coverPath }
 * Returns { videoPath, coverPath }.
 */
export function renderReel(opts, outPath) {
  const fontSize = opts.fontSize || 42;
  const cps = opts.cps || 26;
  const holdSec = opts.holdSec ?? 2.5;
  const title = opts.title || 'reel.log';
  const handle = opts.handle || 'null.pointer.feelings';
  const display = toDisplayLines(opts.script, fontSize);
  const total = display.reduce((n, l) => n + (l.kind === 'blank' ? 0 : l.text.length), 0);

  const framesDir = path.join(path.dirname(outPath), '_frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  const charsPerFrame = cps / FPS;
  const typingFrames = Math.ceil(total / charsPerFrame) + 1;
  const holdFrames = Math.round(holdSec * FPS);
  let f = 0;
  const write = (svg) => {
    fs.writeFileSync(path.join(framesDir, `frame-${String(f).padStart(4, '0')}.png`), renderPng(svg));
    f++;
  };

  // lead-in (cursor blink on empty)
  for (let i = 0; i < 12; i++) write(frameSvg(display, 0, Math.floor(i / 8) % 2 === 0, { fontSize, title, handle }));
  // typing
  for (let i = 0; i <= typingFrames; i++) {
    const typed = Math.min(total, Math.round(i * charsPerFrame));
    write(frameSvg(display, typed, true, { fontSize, title, handle }));
  }
  // hold with blink
  for (let i = 0; i < holdFrames; i++) write(frameSvg(display, total, Math.floor(i / 15) % 2 === 0, { fontSize, title, handle }));

  // cover = final full frame
  const coverPath = opts.coverPath || path.join(path.dirname(outPath), 'cover.png');
  fs.writeFileSync(coverPath, renderPng(frameSvg(display, total, false, { fontSize, title, handle })));

  // stitch to mp4 (silent AAC track so the Reels API is happy)
  execFileSync(ffmpegPath, [
    '-y',
    '-framerate', String(FPS),
    '-i', path.join(framesDir, 'frame-%04d.png'),
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
    '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
    outPath,
  ], { stdio: 'pipe' });

  fs.rmSync(framesDir, { recursive: true, force: true });
  return { videoPath: outPath, coverPath, frames: f, durationSec: +(f / FPS).toFixed(1) };
}

// CLI: node src/render/reel.js <script.json> <out.mp4>
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , inFile, outFile] = process.argv;
  if (!inFile || !outFile) { console.error('usage: node src/render/reel.js <script.json> <out.mp4>'); process.exit(1); }
  const spec = JSON.parse(fs.readFileSync(inFile, 'utf8'));
  const r = renderReel(spec, outFile);
  console.log(`rendered ${r.durationSec}s (${r.frames} frames) -> ${outFile}`);
}
