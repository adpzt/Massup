// Navigateur de test SANS RÉSEAU : seul 127.0.0.1 répond, donc le CDN Supabase ne charge pas,
// les apps démarrent en mode local et un test ne peut JAMAIS écrire dans le cloud réel.
const fs = require('fs'), path = require('path'), http = require('http');
// PW_CORE = autre copie de playwright-core ; sinon la copie du SSD, puis celle du Mac
const PW = process.env.PW_CORE || ['/Volumes/Adrien SSD/x_ia/IA Creative Space/node_modules/playwright-core',
  '/Users/Adrien/01_ia/IA Creative Space/node_modules/playwright-core', '/Users/Adrien/01_ia/Création Design/IA Creative Space/node_modules/playwright-core'].find(p => fs.existsSync(p));
// WebKit (02/11) = le moteur de Safari iOS : il voit les bugs propres à l'iPhone que Chromium rate
// (ex. sommeil v2 : enfants d'un <button> en flex non étirés). Installé par `node <PW>/cli.js install webkit`.
const { chromium, webkit } = require(PW);
const ROOT = path.join(__dirname, '..', '..');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };

// Mini serveur statique sur massup/ (port libre choisi par l'OS)
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res({ srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }));
  });
}

async function newPage(browser, base, { scheme = 'dark', width = 390, height = 844, dsf = 2, seed = null, errors = [], iphone = false } = {}) {
  if (iphone) dsf = 3;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf, isMobile: true, hasTouch: true, userAgent: UA, colorScheme: scheme, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
  // iPhone 12 en app installée : encoche 47 px, barre du bas 34 px (Playwright ne connaît pas env(safe-area-inset-*))
  if (iphone) await page.route(/\.(css|html)(\?|$)/, async r => {
    if (!r.request().url().startsWith(base)) return r.abort();
    const x = await r.fetch(); const t = (await x.text()).replace(/env\(\s*safe-area-inset-(top|bottom|left|right)\s*(,[^()]*)?\)/g, (m, d) => ({ top: '47px', bottom: '34px' }[d] || '0px'));
    await r.fulfill({ response: x, body: t });
  });
  page.on('pageerror', e => errors.push('JS : ' + e.message.slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::/.test(m.text())) errors.push('console : ' + m.text().slice(0, 200)); });
  if (seed) await page.addInitScript(seed);
  return { ctx, page };
}

const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = { chromium, webkit, serve, newPage, wait, ROOT };
