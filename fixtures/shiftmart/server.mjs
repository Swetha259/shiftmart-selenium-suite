// ShiftMart static server. Planted bugs are switched on with SHIFTMART_BUG=M1[,M2...].
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('./public/', import.meta.url)));
const KNOWN_BUGS = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'];
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

const port = Number(process.env.SHIFTMART_PORT ?? 4173);
const bugs = (process.env.SHIFTMART_BUG ?? '')
  .split(',')
  .map((id) => id.trim().toUpperCase())
  .filter(Boolean);

const unknown = bugs.filter((id) => !KNOWN_BUGS.includes(id));
if (unknown.length > 0) {
  console.error(`Unknown planted bug id(s): ${unknown.join(', ')}. Known: ${KNOWN_BUGS.join(', ')}`);
  process.exit(1);
}

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

const server = createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    send(res, 400, 'text/plain; charset=utf-8', 'Bad request');
    return;
  }
  if (pathname === '/') pathname = '/index.html';

  if (pathname === '/bugs.js') {
    send(res, 200, TYPES['.js'], `window.__SHIFTMART_BUGS__ = ${JSON.stringify(bugs)};\n`);
    return;
  }
  if (pathname === '/__health' || pathname === '/health.json') {
    send(res, 200, TYPES['.json'], JSON.stringify({ ok: true, bugs }));
    return;
  }

  const file = resolve(ROOT, `.${pathname}`);
  if (!file.startsWith(ROOT + sep)) {
    send(res, 404, 'text/plain; charset=utf-8', 'Not found');
    return;
  }
  try {
    const body = await readFile(file);
    send(res, 200, TYPES[extname(file)] ?? 'application/octet-stream', body);
  } catch {
    send(res, 404, 'text/plain; charset=utf-8', 'Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  const active = bugs.length > 0 ? bugs.join(', ') : 'none (clean app)';
  console.log(`ShiftMart on http://127.0.0.1:${port}  planted bugs: ${active}`);
});
