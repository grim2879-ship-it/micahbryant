// Static checks: every .js parses, every local link/script/style points at a real file, no Netlify-only leftovers break other hosts.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = readdirSync(root);
let bad = 0; const fail = (m) => { bad++; console.error('✗ ' + m); };
for (const f of files.filter((f) => f.endsWith('.js'))) { try { execFileSync(process.execPath, ['--check', join(root, f)], { stdio: 'pipe' }); } catch (e) { fail(`${f} does not parse: ${e.stderr}`); } }
const pages = files.filter((f) => f.endsWith('.html'));
for (const p of pages) {
  const html = readFileSync(join(root, p), 'utf8');
  for (const m of html.matchAll(/(?:href|src)=["']([^"'#?]+)(?:[?#][^"']*)?["']/g)) {
    const u = m[1]; if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/.test(u) || u === '' || u === '/') continue;
    if (!existsSync(join(root, u.replace(/^\//, '')))) fail(`${p} links to missing ${u}`);
  }
}
for (const f of ['_headers', '_routes.json', 'functions/api/forms.js']) if (!existsSync(join(root, f))) fail('missing ' + f);
JSON.parse(readFileSync(join(root, '_routes.json'), 'utf8'));
console.log(`${pages.length} pages and their local links checked, ${files.filter((f) => f.endsWith('.js')).length} scripts parsed. ${bad ? bad + ' problem(s)' : 'All good.'}`);
process.exit(bad ? 1 : 0);
