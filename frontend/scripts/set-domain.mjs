// Usage: node scripts/set-domain.mjs www.example.com.au
// Changes the site's address everywhere it is written down. Rebuild afterwards.
import { readFileSync, writeFileSync } from 'node:fs';

const bare = host => host.replace(/^www\./, '');
const next = process.argv[2]?.trim().toLowerCase();
if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(next ?? '')) {
  console.error('Usage: node scripts/set-domain.mjs www.example.com.au   (no https://, no slash)');
  process.exit(1);
}
const file = path => new URL(`../${path}`, import.meta.url);
const current = readFileSync(file('src/app/core/seo/pages.ts'), 'utf8').match(/SITE_URL = 'https:\/\/([^']+)'/)[1];

for (const path of ['src/app/core/seo/pages.ts', 'src/index.html', 'public/robots.txt', 'public/sitemap.xml', '../deploy/Caddyfile', '../deploy/fanus.env.example']) {
  const before = readFileSync(file(path), 'utf8');
  const after = before.replaceAll(current, '\0').replaceAll(bare(current), bare(next)).replaceAll('\0', next);
  writeFileSync(file(path), after);
  console.log(`${after === before ? 'unchanged' : 'updated  '} ${path}`);
}
console.log(`\n${current} -> ${next}. Now run: npm run build`);
