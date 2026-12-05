import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const assets = new Map([
  ['/', ['./index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['./style.css', 'text/css; charset=utf-8']],
  ['/app.mjs', ['./app.mjs', 'text/javascript; charset=utf-8']],
  ['/model.mjs', ['./model.mjs', 'text/javascript; charset=utf-8']],
  ['/logo.png', ['../../public/email/akhoo-logo.png', 'image/png']],
  ['/regular.ttf', ['../home-motion/activity/assets/arabic-regular.ttf', 'font/ttf']],
  ['/bold.ttf', ['../home-motion/assets/arabic-bold.ttf', 'font/ttf']],
]);
const port = Number(process.env.PORT || 4192);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Use a port between 1024 and 65535.');
const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405); response.end(); return; }
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const asset = assets.get(pathname);
  if (!asset) { response.writeHead(404); response.end('Not found'); return; }
  try {
    const body = await readFile(new URL(asset[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': asset[1], 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(500); response.end('Local asset unavailable');
  }
});
server.on('error', error => { console.error(`Preview could not start: ${error.code}`); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`AKHOO local matching lab: http://localhost:${port}/`));
