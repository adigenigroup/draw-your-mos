// Syntax-checks every inline script in the published pages.
import { globSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

let n = 0, bad = 0;
for (const f of globSync('{index.html,contact/**/*.html,rank-ladder/**/*.html,share-your-story/**/*.html}')) {
  for (const m of readFileSync(f, 'utf8').matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/json/i.test(m[1])) continue;
    n++;
    try { new vm.Script(m[2], { filename: f }); } catch (e) { bad++; console.error(`${f}: ${e.message}`); }
  }
}
console.log(`${n} inline scripts checked, ${bad} with errors`);
if (bad || !n) process.exit(1);
