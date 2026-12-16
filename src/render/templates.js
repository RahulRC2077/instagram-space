// Builds an SVG "terminal card" from a structured spec.
// No external calls — pure string building, so it's trivial to test.

const COLORS = {
  bg: '#0d1117',
  titlebar: '#161b22',
  border: '#30363d',
  dotRed: '#ff5f56',
  dotYellow: '#ffbd2e',
  dotGreen: '#27c93f',
  text: '#c9d1d9',       // default foreground
  prompt: '#3fb950',     // the "$"
  command: '#e6edf3',    // typed command
  comment: '#6a737d',    // // comments
  string: '#a5d6ff',     // "quoted"
  keyword: '#ff7b72',    // const / def / keywords
  output: '#8b949e',     // program output
  error: '#f85149',      // error lines
  accent: '#ff7b72',     // the emotional punch line
  watermark: '#484f58',
};

// Monospace metrics for JetBrains Mono (advance width ~= 0.6em).
const CHAR_RATIO = 0.6;

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Wrap a string to a max character count, preserving words where possible.
export function wrap(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (w.length > maxChars) {
      // hard-break very long tokens (urls, paths)
      if (cur) { lines.push(cur); cur = ''; }
      for (let i = 0; i < w.length; i += maxChars) lines.push(w.slice(i, i + maxChars));
      continue;
    }
    if ((cur + (cur ? ' ' : '') + w).length <= maxChars) {
      cur = cur ? cur + ' ' + w : w;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

/**
 * card = {
 *   size: [w, h],                 // default [1080,1080]
 *   title: 'bash',                // title-bar label
 *   handle: 'null.pointer.feelings',
 *   fontSize: 40,
 *   lines: [ { kind:'prompt'|'command'|'comment'|'string'|'keyword'|'output'|'error'|'accent'|'text', text:'...' }, {} (blank line) ]
 * }
 */
export function buildSvg(card) {
  const [W, H] = card.size || [1080, 1080];
  const fontSize = card.fontSize || 40;
  const padX = 72;
  const titleH = 84;
  const lineH = Math.round(fontSize * 1.5);
  const charW = fontSize * CHAR_RATIO;
  const maxChars = Math.floor((W - padX * 2) / charW);
  const handle = card.handle || '';
  const title = card.title || 'zsh';

  // Flatten wrapped lines, keeping color per physical line.
  const physical = [];
  for (const ln of card.lines || []) {
    if (ln === null || ln.text === '' || ln.text === undefined) {
      physical.push({ kind: 'blank', text: '' });
      continue;
    }
    const kind = ln.kind || 'text';
    const wrapped = wrap(ln.text, maxChars);
    for (const w of wrapped) physical.push({ kind, text: w });
  }

  const bodyTop = titleH + Math.round(fontSize * 1.4);
  let y = bodyTop;
  const textEls = [];
  for (const p of physical) {
    if (p.kind !== 'blank') {
      const fill = COLORS[p.kind] || COLORS.text;
      const weight = (p.kind === 'accent' || p.kind === 'error') ? 'bold' : 'normal';
      textEls.push(
        `<text x="${padX}" y="${y}" font-family="JetBrains Mono" font-size="${fontSize}" font-weight="${weight}" fill="${fill}" xml:space="preserve">${escapeXml(p.text)}</text>`
      );
    }
    y += lineH;
  }

  const watermark = handle
    ? `<text x="${W - padX}" y="${H - 44}" font-family="JetBrains Mono" font-size="26" fill="${COLORS.watermark}" text-anchor="end" opacity="0.8">@${escapeXml(handle)}</text>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${W}" height="${H}" fill="${COLORS.bg}"/>
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="22" fill="${COLORS.bg}" stroke="${COLORS.border}" stroke-width="2"/>
  <rect x="24" y="24" width="${W - 48}" height="${titleH}" rx="22" fill="${COLORS.titlebar}"/>
  <rect x="24" y="${24 + titleH - 22}" width="${W - 48}" height="22" fill="${COLORS.titlebar}"/>
  <circle cx="68" cy="${24 + titleH / 2}" r="12" fill="${COLORS.dotRed}"/>
  <circle cx="106" cy="${24 + titleH / 2}" r="12" fill="${COLORS.dotYellow}"/>
  <circle cx="144" cy="${24 + titleH / 2}" r="12" fill="${COLORS.dotGreen}"/>
  <text x="${W / 2}" y="${24 + titleH / 2 + 10}" font-family="JetBrains Mono" font-size="28" fill="${COLORS.comment}" text-anchor="middle">${escapeXml(title)}</text>
  ${textEls.join('\n  ')}
  ${watermark}
</svg>`;
}

export { COLORS };
