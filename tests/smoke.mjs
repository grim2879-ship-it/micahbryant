// Browser smoke test: every page at phone and desktop width, outside network blocked, no script errors, no sideways scroll.
// Plus the checks that protect visitors' numbers: the debt planner saves nothing on open, and forms post to the right endpoint.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const posts = [];
const server = createServer(async (req, res) => {
  if (req.method === 'POST') { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { posts.push({ url: req.url, body: b }); res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}'); }); return; }
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
  try { const body = await readFile(join(root, path)); res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end('not found'); }
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const pages = (await readdir(root)).filter((f) => f.endsWith('.html'));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const problems = [];

for (const [w, h] of [[375, 800], [1280, 900]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => problems.push(`${w}px ${pg.url().split('/').pop()}: ${e.message}`));
  for (const p of pages) {
    await pg.goto(base + p, { waitUntil: 'load' }); await pg.waitForTimeout(150);
    if (await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) problems.push(`${w}px ${p}: sideways scroll`);
  }
  await ctx.close();
}

const ctx = await browser.newContext({ viewport: { width: 375, height: 800 } });
await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
const pg = await ctx.newPage();
await pg.goto(base + 'debt-freedom.html'); await pg.waitForTimeout(300);
const saved = await pg.evaluate(() => { const p = (JSON.parse(localStorage.getItem('mb_plan_v1') || '{}').profile) || {}; return p.debts || p.debtPay || null; });
if (saved) problems.push('debt planner saved example numbers on open');
if (!/^Example/.test((await pg.textContent('#whensub')) || '')) problems.push('debt planner example result is not labelled');
const endpoint = await pg.evaluate(() => window.MB && MB.formEndpoint());
if (endpoint !== '/api/forms') problems.push(`form endpoint off Netlify is ${endpoint}, expected /api/forms`);
await ctx.close();

await browser.close(); server.close();
console.log(`${pages.length} pages × 2 widths checked.`);
if (problems.length) { console.error(problems.map((p) => '✗ ' + p).join('\n')); process.exit(1); }
console.log('Smoke test passed.');
