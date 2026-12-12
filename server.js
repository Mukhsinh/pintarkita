const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.pdf': 'application/pdf',
  '.csv': 'text/csv; charset=utf-8'
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg', '.xml', '.txt', '.csv']);
const LONG_CACHE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf']);

const server = http.createServer((req, res) => {
  let reqUrl = (req.url || '/').split('?')[0];
  if (reqUrl === '/') reqUrl = '/index.html';

  let decodedUrl;
  try {
    decodedUrl = decodeURIComponent(reqUrl);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('400 Bad Request');
    return;
  }

  // Prevent directory traversal outside PUBLIC_DIR
  let filePath = path.normalize(path.join(PUBLIC_DIR, decodedUrl));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback to index.html for SPA routes
      filePath = path.join(PUBLIC_DIR, 'index.html');
      try {
        stats = fs.statSync(filePath);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
        return;
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const etag = `W/"${stats.size}-${stats.mtimeMs.toString(36)}"`;

    // Conditional 304 Not Modified response for instant reloads
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag });
      res.end();
      return;
    }

    let cacheControl = 'no-cache';
    if (LONG_CACHE_EXTS.has(ext)) {
      cacheControl = 'public, max-age=604800, stale-while-revalidate=86400';
    } else if (ext === '.css' || ext === '.js') {
      cacheControl = 'public, max-age=3600, stale-while-revalidate=600';
    }

    const headers = {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'ETag': etag,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Vary': 'Accept-Encoding'
    };

    const acceptEncoding = req.headers['accept-encoding'] || '';
    const stream = fs.createReadStream(filePath);

    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
    });

    if (COMPRESSIBLE_EXTS.has(ext) && stats.size > 512) {
      if (acceptEncoding.includes('br') && zlib.createBrotliCompress) {
        headers['Content-Encoding'] = 'br';
        res.writeHead(200, headers);
        stream.pipe(zlib.createBrotliCompress()).pipe(res);
        return;
      }
      if (acceptEncoding.includes('gzip')) {
        headers['Content-Encoding'] = 'gzip';
        res.writeHead(200, headers);
        stream.pipe(zlib.createGzip({ level: 6 })).pipe(res);
        return;
      }
    }

    headers['Content-Length'] = stats.size;
    res.writeHead(200, headers);
    stream.pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`PINTARKITA server running at http://localhost:${PORT}`);
});
