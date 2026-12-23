// Renders the "a." favicon set from one master design.
// Usage: node scripts/favicon/build.mjs   (needs Playwright + ImageMagick `convert`)
// Writes assets/favicon.svg, assets/favicon-16x16.png, assets/favicon-32x32.png,
// assets/brand-icon.svg, assets/icon-192.png, assets/icon-512.png, assets/icon-maskable-512.png,
// apple-touch-icon.png and favicon.ico.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = (p) => join(root, p);

// The lowercase "a" from the abhishek. wordmark (Normaliq SemiBold), on a 64 grid.
const A = 'M41.39 49L41.39 26.3C41.39 16.2 31.62 13.76 25.29 13.76C20.67 13.76 15.65 15.14 12.22 17.25L14 24.38C16.31 22.47 19.87 21.15 23.97 21.15C28.32 21.15 33.14 22.73 33.14 27.15L33.14 28.54C31.89 28.41 30.3 28.28 28.65 28.28C21.19 28.28 10.9 30.39 10.9 39.5C10.9 45.7 15.65 49.66 21.92 49.66C28.26 49.66 31.75 45.5 33.21 40.42L33.6 49ZM33.14 31.91L33.14 35.87C33.14 39.3 30.1 42.33 25.62 42.33C21.52 42.33 19.41 39.89 19.41 37.45C19.41 33.29 25.55 31.71 30.37 31.71C31.36 31.71 32.35 31.77 33.14 31.91Z';
const ORANGE = '#fc6e20';

// Continuous-corner (squircle) tile, a little softer than a plain rounded rect.
function squircle(s, r) {
  const k = r * 1.28; // longer handle = smoother shoulder
  return `M${k} 0H${s - k}C${s - k * 0.28} 0 ${s} ${k * 0.28} ${s} ${k}V${s - k}C${s} ${s - k * 0.28} ${s - k * 0.28} ${s} ${s - k} ${s}H${k}C${k * 0.28} ${s} 0 ${s - k * 0.28} 0 ${s - k}V${k}C0 ${k * 0.28} ${k * 0.28} 0 ${k} 0Z`;
}

/**
 * opts.size      output px (only used for the small-size tuning)
 * opts.shape     'tile' (rounded square, transparent corners) | 'full' (edge-to-edge, for iOS / maskable)
 * opts.scale     glyph scale around the mark's centre (1 = original)
 * opts.adaptive  include the prefers-color-scheme rule (browser-tab SVG only)
 */
function svg({ shape = 'tile', scale = 1, adaptive = false, embolden = 0, dot = null, look = 'plain' } = {}) {
  const cx = 31.45, cy = 31.7; // centre of "a." bounding box
  const t = `translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`;
  // Dot sits outside the scaled group so small sizes can snap it to whole pixels.
  const tx = (v, c) => +(c + (v - c) * scale).toFixed(2);
  const d = dot || { x: tx(44, cx), y: tx(41, cy), s: +(8 * scale).toFixed(2) };
  const tile = shape === 'tile' ? squircle(64, 13) : 'M0 0H64V64H0Z';
  const style = adaptive
    ? `<style>.g0{stop-color:#2e2e31}.g1{stop-color:#141416}.rim{stroke:#fff;stroke-opacity:.12}@media (prefers-color-scheme:dark){.g0{stop-color:#4a4a4e}.g1{stop-color:#2c2c2f}.rim{stroke-opacity:.2}}</style>`
    : '';
  const stop0 = adaptive ? '<stop class="g0" offset="0"/>' : '<stop offset="0" stop-color="#2e2e31"/>';
  const stop1 = adaptive ? '<stop class="g1" offset="1"/>' : '<stop offset="1" stop-color="#141416"/>';
  const rimAttrs = adaptive ? 'class="rim"' : 'stroke="#fff" stroke-opacity=".12"';
  const rim = shape === 'tile'
    ? `<path d="${tile}" fill="none" ${rimAttrs} stroke-width="1" transform="translate(.5 .5) scale(${63 / 64})" mask="url(#m)"/>`
    : '';
  const big = !embolden; // effects that turn to mush at 16/32 px are kept for larger renders
  const L = LOOKS[look]({ tile, d, big });
  const glyphFill = L.glyphFill || '#fff';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${style}<defs>` +
    `<linearGradient id="t" x1="0" y1="0" x2="0" y2="1">${stop0}${stop1}</linearGradient>` +
    `<linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8636"/><stop offset="1" stop-color="${ORANGE}"/></linearGradient>` +
    `<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="m"><rect width="64" height="64" fill="url(#h)"/></mask>` +
    `<clipPath id="c"><path d="${tile}"/></clipPath>${L.defs || ''}` +
    `</defs><path d="${tile}" fill="url(#t)"/><g clip-path="url(#c)">${L.tile || ''}</g>${rim}` +
    `<g transform="${t}">${L.under ? L.under(A) : ''}<path fill="${glyphFill}" d="${A}"${embolden ? ` stroke="${glyphFill}" stroke-width="${embolden}" stroke-linejoin="round"` : ''}/>` +
    `</g>${L.dotUnder || ''}<rect x="${d.x}" y="${d.y}" width="${d.s}" height="${d.s}" fill="url(#o)"/>${L.dotOver || ''}</svg>`;
}

// Finishes on top of the same mark. 'plain' is the first upgrade (gradient tile + rim).
const LOOKS = {
  plain: () => ({}),
  // Pressed-key feel, like the site's tactile buttons: darker lip along the bottom,
  // a soft shadow under the letter, and a glossy top on the orange dot.
  tactile: ({ d, big }) => ({
    defs: `<linearGradient id="lip" x1="0" y1="0" x2="0" y2="1"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>` +
      `<linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    tile: `<rect width="64" height="64" fill="url(#lip)"/>`,
    under: big ? (a) => `<path d="${a}" fill="#000" opacity=".45" transform="translate(0 1.6)"/>` : null,
    dotUnder: big ? `<rect x="${d.x}" y="${d.y + 1.6}" width="${d.s}" height="${d.s}" fill="#8a2f00" opacity=".7"/>` : '',
    dotOver: big ? `<rect x="${d.x}" y="${d.y}" width="${d.s}" height="${d.s}" fill="url(#gs)"/>` : '',
  }),
  // Warm light: the orange dot casts a soft glow across the tile.
  glow: ({ d, big }) => ({
    defs: `<radialGradient id="gl" cx="${(d.x + d.s / 2) / 64}" cy="${(d.y + d.s / 2) / 64}" r=".62"><stop offset="0" stop-color="${ORANGE}" stop-opacity=".42"/><stop offset=".45" stop-color="${ORANGE}" stop-opacity=".12"/><stop offset="1" stop-color="${ORANGE}" stop-opacity="0"/></radialGradient>` +
      `<filter id="bl" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter>`,
    tile: `<rect width="64" height="64" fill="url(#gl)"/>`,
    dotUnder: big ? `<rect x="${d.x}" y="${d.y}" width="${d.s}" height="${d.s}" fill="${ORANGE}" filter="url(#bl)" opacity=".9"/>` : '',
  }),
  // Glow + foil together, with the tactile lip: the richest version.
  rich: (o) => {
    const g = LOOKS.glow(o), f = LOOKS.foil(o), t = LOOKS.tactile(o);
    return { defs: g.defs + f.defs + t.defs, tile: g.tile + t.tile, glyphFill: f.glyphFill, dotUnder: g.dotUnder, dotOver: t.dotOver };
  },
  // Silver foil on the letter, echoing the foil shine on the site's headings.
  foil: ({ big }) => ({
    defs: `<linearGradient id="fo" x1="10" y1="12" x2="44" y2="52" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#e4e6eb"/><stop offset=".55" stop-color="#ffffff"/><stop offset="1" stop-color="#c8ccd4"/></linearGradient>`,
    glyphFill: big ? 'url(#fo)' : '#fff',
  }),
};

export { svg };

// The finish used for the live set (see LOOKS).
const LOOK = 'rich';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let chromium;
  try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }
  const tmp = mkdtempSync(join(tmpdir(), 'favicon-'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  async function png(markup, px, file) {
    await page.setViewportSize({ width: px, height: px });
    await page.setContent(`<html><body style="margin:0;background:transparent"><img width="${px}" height="${px}" style="display:block" src="data:image/svg+xml;base64,${Buffer.from(markup).toString('base64')}"></body></html>`);
    await page.waitForFunction(() => document.images[0].complete);
    await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: px, height: px } });
  }

  // Browser tab: adaptive SVG for modern browsers.
  writeFileSync(out('assets/favicon.svg'), svg({ adaptive: true, look: LOOK }));
  // Same icon for on-page use (footer brand), without the dark-mode tab tweak.
  writeFileSync(out('assets/brand-icon.svg'), svg({ look: LOOK }));

  // Small bitmaps get a larger, slightly bolder glyph so it stays readable at 16/32 px,
  // with the baseline and the orange dot snapped to whole pixels (64 grid / px = units per pixel).
  const small = {
    16: { scale: 1.173, embolden: 0.9, dot: { x: 48, y: 44, s: 8 } }, // baseline on px 13
    32: { scale: 1.058, embolden: 0.6, dot: { x: 44, y: 42, s: 8 } }, // baseline on px 25
    48: { scale: 1.04, embolden: 0.3 },
  };
  for (const px of [16, 32, 48]) {
    await png(svg({ ...small[px], look: LOOK }), px, join(tmp, `${px}.png`));
  }
  execFileSync('cp', [join(tmp, '16.png'), out('assets/favicon-16x16.png')]);
  execFileSync('cp', [join(tmp, '32.png'), out('assets/favicon-32x32.png')]);
  execFileSync('convert', [join(tmp, '16.png'), join(tmp, '32.png'), join(tmp, '48.png'), out('favicon.ico')]);

  // Install icons. iOS and Android mask the corners themselves, so those are full-bleed.
  await png(svg({ look: LOOK }), 192, out('assets/icon-192.png'));
  await png(svg({ look: LOOK }), 512, out('assets/icon-512.png'));
  await png(svg({ shape: 'full', scale: 0.9, look: LOOK }), 180, out('apple-touch-icon.png'));
  await png(svg({ shape: 'full', scale: 0.78, look: LOOK }), 512, out('assets/icon-maskable-512.png'));

  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
  console.log('favicon set written');
}
