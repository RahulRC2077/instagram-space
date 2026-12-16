// Render profile-picture avatars for the account. 1080x1080, designed to read
// inside Instagram's circular crop (content kept in the center safe zone).
//   node src/avatar.js            -> renders all variants to assets/avatars/
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FONT_FILES = [
  path.join(ROOT, 'assets', 'fonts', 'JetBrainsMono-Regular.ttf'),
  path.join(ROOT, 'assets', 'fonts', 'JetBrainsMono-Bold.ttf'),
];
const OUT = path.join(ROOT, 'assets', 'avatars');
fs.mkdirSync(OUT, { recursive: true });

const BG = '#0d1117', GREEN = '#3fb950', RED = '#ff7b72', RING = '#30363d', GREY = '#6a737d';

function render(svg, name) {
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1080 },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'JetBrains Mono' },
  }).render().asPng();
  fs.writeFileSync(path.join(OUT, name), png);
  console.log('->', path.join('assets', 'avatars', name));
}

// Variant A: prompt + broken-heart stacked
render(`<?xml version="1.0" encoding="UTF-8"?>
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <rect width="1080" height="1080" fill="${BG}"/>
  <circle cx="540" cy="540" r="520" fill="none" stroke="${RING}" stroke-width="10"/>
  <text x="540" y="560" font-family="JetBrains Mono" font-weight="bold" font-size="440" fill="${GREEN}" text-anchor="middle">&gt;_</text>
  <text x="540" y="770" font-family="JetBrains Mono" font-weight="bold" font-size="170" fill="${RED}" text-anchor="middle">&lt;/3</text>
</svg>`, 'avatar-a-prompt-heart.png');

// Variant B: big broken-heart with a cursor
render(`<?xml version="1.0" encoding="UTF-8"?>
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <rect width="1080" height="1080" fill="${BG}"/>
  <circle cx="540" cy="540" r="520" fill="none" stroke="${RING}" stroke-width="10"/>
  <text x="540" y="650" font-family="JetBrains Mono" font-weight="bold" font-size="360" fill="${RED}" text-anchor="middle">&lt;/3</text>
  <rect x="520" y="300" width="42" height="90" fill="${GREEN}"/>
</svg>`, 'avatar-b-heart.png');

// Variant C: initials g.c.t.h in a prompt
render(`<?xml version="1.0" encoding="UTF-8"?>
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <rect width="1080" height="1080" fill="${BG}"/>
  <circle cx="540" cy="540" r="520" fill="none" stroke="${RING}" stroke-width="10"/>
  <text x="540" y="470" font-family="JetBrains Mono" font-weight="bold" font-size="150" fill="${GREEN}" text-anchor="middle">$ cd ~</text>
  <text x="540" y="650" font-family="JetBrains Mono" font-weight="bold" font-size="230" fill="#e6edf3" text-anchor="middle">heal</text>
  <rect x="742" y="548" width="34" height="112" fill="${GREEN}"/>
  <text x="540" y="820" font-family="JetBrains Mono" font-size="86" fill="${GREY}" text-anchor="middle">&lt;/3</text>
</svg>`, 'avatar-c-cd-heal.png');
