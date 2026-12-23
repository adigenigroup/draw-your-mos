// Copies only the public pages into dist/, plus the two PDF libraries at their locked versions.
// Anything not listed here (docs, server functions, tests) is never published.
import { cpSync, rmSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';

const PAGES = ['index.html', 'contact', 'rank-ladder', 'share-your-story'];
const LIBS = {
  'node_modules/jspdf/dist/jspdf.umd.min.js': 'vendor-jspdf.umd.min.js',
  'node_modules/html2canvas/dist/html2canvas.min.js': 'vendor-html2canvas.min.js',
};
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const p of PAGES) cpSync(p, `dist/${p}`, { recursive: true });
for (const [from, to] of Object.entries(LIBS)) {
  if (!existsSync(from)) throw new Error(`${from} is missing. Run npm ci first.`);
  copyFileSync(from, `dist/${to}`);
}
console.log('Built dist/');
