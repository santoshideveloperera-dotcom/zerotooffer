// Builds a static copy of the site (no server) into dist/ for free static hosts such as GitHub Pages.
// Usage: node scripts/build-static.mjs https://user.github.io/repo
// Without the server the site runs in "local" mode: everything works and progress is kept in the browser;
// accounts, discussions and AI features stay hidden until the server is deployed.
import { cpSync, rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const base = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https?:\/\//.test(base)) { console.error('Give the public URL, e.g. https://user.github.io/repo'); process.exit(1); }
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
cpSync('public', 'dist', { recursive: true });
const html = readFileSync('dist/index.html', 'utf8').replaceAll('%APP_URL%', base)
  .replace('<head>', '<head>\n<meta name="zto-static" content="1">');
writeFileSync('dist/index.html', html);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
const pages = ['', 'privacy.html', 'terms.html'];
writeFileSync('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map(p => `  <url><loc>${base}/${p}</loc></url>`).join('\n') + '\n</urlset>\n');
writeFileSync('dist/.nojekyll', '');
console.log('Static site written to dist/ for', base);
