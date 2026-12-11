// Runs after `ng build`. Prerendering needs the API: if it was down, Angular still
// exits 0 and writes pages with no menu or hours, so fail the build here instead.
import { existsSync, readFileSync } from 'node:fs';

const dist = new URL('../dist/frontend/browser/', import.meta.url);
const pages = { '/': 'index.html', '/menu': 'menu/index.html', '/book': 'book/index.html', '/visit': 'visit/index.html' };
const siteUrl = readFileSync(new URL('../src/app/core/seo/pages.ts', import.meta.url), 'utf8').match(/SITE_URL = '([^']+)'/)[1];
const errors = [];
const titles = new Set();

for (const [route, file] of Object.entries(pages)) {
  const url = new URL(file, dist);
  const fail = message => errors.push(`${route}: ${message}`);
  if (!existsSync(url)) {
    fail(`${file} was not generated`);
    continue;
  }
  const html = readFileSync(url, 'utf8');

  titles.add(html.match(/<title>(.*?)<\/title>/)?.[1]);
  const h1s = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1s !== 1) fail(`expected one <h1>, found ${h1s}`);
  if (!html.includes(`rel="canonical" href="${siteUrl}${route}"`)) fail('wrong or missing canonical');
  if (/(src|href|srcset)="[^"]*(localhost|127\.0\.0\.1)/.test(html)) fail('contains a localhost URL');

  const jsonLd = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/)?.[1];
  const blocks = jsonLd ? JSON.parse(jsonLd) : [];
  if (!blocks[0]?.openingHoursSpecification) fail('no opening hours in structured data (was the API running?)');
  if (route === '/menu' && !blocks[1]?.hasMenuSection?.length) fail('no Menu structured data (was the API running?)');
  if ((route === '/' || route === '/menu') && !/class="card-name"/.test(html)) fail('no menu items (was the API running?)');
}
if (titles.size !== Object.keys(pages).length) errors.push('page titles are not unique');

if (errors.length) {
  console.error('\nPrerender check failed:\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log(`Prerender check passed for ${Object.keys(pages).join(', ')}`);
