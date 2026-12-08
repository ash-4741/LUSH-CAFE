import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const BLOCKED_PREFIXES = ['/scripts/', '/tests/', '/.github/', '/.aistudio/', '/.git/'];

async function resolveFilePath(urlPathname) {
  let cleanPath = decodeURIComponent(urlPathname.split('?')[0]);
  if (cleanPath === '/' || cleanPath === '') {
    cleanPath = '/index.html';
  }

  for (const prefix of BLOCKED_PREFIXES) {
    if (cleanPath.startsWith(prefix)) {
      return null;
    }
  }

  const normalized = path.posix.normalize(cleanPath);
  if (normalized.includes('..')) {
    return null;
  }

  const candidates = [normalized];
  if (!path.posix.extname(normalized)) {
    const trimmed = normalized.replace(/\/+$/, '');
    candidates.push(`${trimmed}.html`, `${trimmed}/index.html`);
  }

  for (const candidate of candidates) {
    const fullPath = path.resolve(ROOT_DIR, `.${candidate}`);
    if (!fullPath.startsWith(ROOT_DIR + path.sep) && fullPath !== ROOT_DIR) {
      continue;
    }
    try {
      const stat = await fs.stat(fullPath);
      if (stat.isFile()) {
        return fullPath;
      }
    } catch {
      // Try next candidate
    }
  }

  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const filePath = await resolveFilePath(reqUrl.pathname);

    if (!filePath) {
      const notFoundPath = path.join(ROOT_DIR, '404.html');
      try {
        const html = await fs.readFile(notFoundPath);
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
      }
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const data = await fs.readFile(filePath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(data);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Lush Garden & Cafe static site running at http://${HOST}:${PORT}`);
});
