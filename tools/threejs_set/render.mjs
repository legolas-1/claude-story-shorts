// Renders an exported Blender set (dump.py's scene.json, geo.bin, frames.bin, tex/, sky_*.exr) in headless Chrome
// (WebGPU, Metal) with web/page.js.
// usage: node render.mjs --data <export dir> --out <frames dir> [--query "n=32&frames=0-99"] [--profile <chrome dir>]
//        [--take <take.json>]   the video's take, served as /data/take.json (else <export dir>/take.json when it is
//        there): the page reads cuts and shot sizes from it (sz), and with the query cam=take the camera itself
//        [--web <folder>]       the page's files (index.html, page.js, ...) from another folder, e.g. an older copy's
//                               web/ to compare against; three.js still comes from this folder's node_modules
// Writes fNNNNN.jpg (the set) and sNNNNN.png (the near snow), the files composite.py lays the people over.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = here;   // serves /web and /node_modules; /data is the export dir
const require = createRequire(path.join(here, 'package.json'));
const puppeteer = require('puppeteer-core');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const outDir = path.resolve(arg('out', 'frames'));
const dataDir = path.resolve(arg('data', 'data'));
const query = arg('query', '');
const takeFile = arg('take', '') ? path.resolve(arg('take', '')) : '';
if (takeFile && !fs.existsSync(takeFile)) { console.error(`render.mjs: no take file ${takeFile}`); process.exit(2); }
const webDir = arg('web', '') ? path.resolve(arg('web', '')) : '';
if (webDir && !fs.existsSync(path.join(webDir, 'page.js'))) { console.error(`render.mjs: no page.js in ${webDir}`); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.exr': 'image/x-exr' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'POST' && u.pathname === '/out') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      fs.writeFileSync(path.join(outDir, `${u.searchParams.get('s') ? 's' : 'f'}${String(u.searchParams.get('f')).padStart(5, '0')}.${u.searchParams.get('s') ? 'png' : 'jpg'}`), Buffer.concat(chunks));
      res.end('ok');
    });
    return;
  }
  const rel = u.pathname === '/' ? 'web/index.html' : decodeURIComponent(u.pathname).replace(/^\//, '');
  const other = webDir && rel.startsWith('web/');   // --web: the page's files from another folder
  const base = rel.startsWith('data/') ? dataDir : other ? webDir : root;
  const p = takeFile && rel === 'data/take.json' ? takeFile : path.join(base, rel.startsWith('data/') ? rel.slice(5) : other ? rel.slice(4) : rel);
  if ((!p.startsWith(base) && p !== takeFile) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(p)] || 'application/octet-stream');
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const t0 = Date.now();
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', protocolTimeout: 0, userDataDir: arg('profile', path.join(outDir, '.chrome')),   // keeps compiled shaders between runs
  args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--no-sandbox'],
});
try {
  const page = await browser.newPage();
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/?${query}`);
  const res = await page.evaluate(() => window.start());
  console.log(JSON.stringify({ ...res, wallSecondsIncludingChromeStart: (Date.now() - t0) / 1000 }, null, 1));
} finally {
  await browser.close(); server.close();
}
process.exit(0);   // kept-alive sockets would hold the server open
