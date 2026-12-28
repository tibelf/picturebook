import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bookDir = path.resolve(__dirname, '..');
const distDir = path.join(bookDir, 'dist');
fs.mkdirSync(distDir, { recursive: true });

let html = fs.readFileSync(path.join(bookDir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(bookDir, 'style.css'), 'utf8');
const js = fs.readFileSync(path.join(bookDir, 'viewer.min.js'), 'utf8');
const faviconB64 = fs
  .readFileSync(path.join(bookDir, 'assets/favicon.svg'))
  .toString('base64');

const audioMap = {};
for (const idx of [1, 2, 3]) {
  const rel = `assets/narration-${idx}.mp3`;
  const b64 = fs.readFileSync(path.join(bookDir, rel)).toString('base64');
  audioMap[rel] = `data:audio/mpeg;base64,${b64}`;
}

html = html.replace(
  /<link rel="icon" href="assets\/favicon\.svg" \/>/,
  () => `<link rel="icon" href="data:image/svg+xml;base64,${faviconB64}" />`
);
html = html.replace(
  /<img src="assets\/favicon\.svg"/,
  () => `<img src="data:image/svg+xml;base64,${faviconB64}"`
);
html = html.replace(
  /<link rel="stylesheet" href="style\.css" \/>/,
  () => `<style>\n${css}\n</style>`
);
html = html.replace(
  /<script src="viewer\.min\.js"><\/script>/,
  () =>
    `<script>window.__INLINE_AUDIO__ = ${JSON.stringify(
      audioMap
    )};</script>\n<script>\n${js}\n</script>`
);

const outFile = path.join(distDir, 'The-Folded.html');
fs.writeFileSync(outFile, html, 'utf8');
console.log(`Standalone bundle written to ${outFile} (${(html.length / 1024).toFixed(1)} KB)`);
