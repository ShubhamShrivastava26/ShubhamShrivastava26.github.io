// Builds the site into docs/. Run: node build.mjs
// No packages needed. The address and contact links live in site.json.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(dirname(fileURLToPath(import.meta.url)));
const read = (file) => readFileSync(file, 'utf8');
const site = JSON.parse(read('site.json'));
site.url = site.url.replace(/\/+$/, '');

rmSync('docs', { recursive: true, force: true });
cpSync('src/static', 'docs', { recursive: true });

// A short fingerprint in each address, so a new version is never hidden by a cache.
const asset = (file) => {
  const hash = createHash('sha256').update(readFileSync(join('docs', file))).digest('hex');
  return `/${file}?v=${hash.slice(0, 8)}`;
};

// Each app has one drawing, used on the main page and on its own page.
const withArt = (text) => text.replace(/\{\{art:(\w+)\}\}/g, (_, name) => read(`src/art/${name}.html`).trim());

const layout = read('src/layout.html');
const addresses = [];
for (const file of readdirSync('src/pages').filter((name) => name.endsWith('.html'))) {
  const [, head, body] = read(`src/pages/${file}`).match(/^<!--([\s\S]*?)-->([\s\S]*)$/);
  const page = JSON.parse(head);
  const values = { ...site, ...page, css: asset('site.css'), body: withArt(body) };
  let html = layout;
  // Twice, because a page can use the same values as the layout.
  for (let pass = 0; pass < 2; pass++) {
    html = html.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!(key in values)) throw new Error(`${file}: nothing called {{${key}}}`);
      return values[key];
    });
  }
  html = html.replace(/\{\{asset:([^}]+)\}\}/g, (_, name) => asset(name));
  const out = join('docs', page.path.endsWith('/') ? `${page.path}index.html` : page.path);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  if (page.robots === 'index') addresses.push(site.url + page.path);
}

writeFileSync('docs/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${addresses.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`);
writeFileSync('docs/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
writeFileSync('docs/.nojekyll', '');

// GitHub Pages reads this file when the site has its own domain.
const host = new URL(site.url).hostname;
if (!host.endsWith('.github.io')) writeFileSync('docs/CNAME', `${host}\n`);

console.log(`Built ${site.url} into docs/`);
