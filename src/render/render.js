import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSvg } from './templates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const FONT_DIR = path.join(ROOT, 'assets', 'fonts');

const FONT_FILES = [
  path.join(FONT_DIR, 'JetBrainsMono-Regular.ttf'),
  path.join(FONT_DIR, 'JetBrainsMono-Bold.ttf'),
];

/** Render a single card spec to a PNG buffer. */
export function renderCard(card) {
  const svg = buildSvg(card);
  const [W] = card.size || [1080, 1080];
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: W },
    font: {
      fontFiles: FONT_FILES,
      loadSystemFonts: false,
      defaultFontFamily: 'JetBrains Mono',
    },
  });
  return resvg.render().asPng();
}

/** Render a card to disk; returns the output path. */
export function renderCardToFile(card, outPath) {
  const png = renderCard(card);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, png);
  return outPath;
}

// CLI: `node src/render/render.js <card.json> <out.png>` — handy for quick tests.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , inFile, outFile] = process.argv;
  if (!inFile || !outFile) {
    console.error('usage: node src/render/render.js <card.json> <out.png>');
    process.exit(1);
  }
  const card = JSON.parse(fs.readFileSync(inFile, 'utf8'));
  renderCardToFile(card, outFile);
  console.log('rendered ->', outFile);
}
