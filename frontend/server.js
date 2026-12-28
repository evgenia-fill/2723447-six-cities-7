import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.FRONTEND_PORT || 3000);
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'};
createServer(async (req, res) => {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  const requested = pathname === '/' || !extname(pathname) ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const filename = resolve(root, requested);
  if (filename !== root && !filename.startsWith(root.endsWith(sep) ? root : root + sep)) {
    res.writeHead(403);
    res.end();
    return;
  }
  try {
    const content = await readFile(filename);
    res.writeHead(200, {'Content-Type': types[extname(filename)] || 'application/octet-stream'});
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, () => process.stdout.write(`Six Cities frontend: http://localhost:${port}\n`));
