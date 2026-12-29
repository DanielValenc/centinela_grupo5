// Sirve la maqueta y reenvía las lecturas de Monitoreo, para no tener problemas de CORS.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT ?? 5180);
const MONITORING = process.env.MONITORING_URL ?? 'http://localhost:3002';
const POINT = process.env.POINT_ID ?? 'demo-point-1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const FOLDERS = [['/three/', join(ROOT, 'node_modules', 'three', sep)], ['/', join(ROOT, 'public', sep)]];

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if (path === '/api/lecturas') {
      const answer = await fetch(`${MONITORING}/monitoring-points/${POINT}/status?limit=50`, { signal: AbortSignal.timeout(3000) });
      res.writeHead(answer.status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(await answer.text());
    }
    const [prefix, folder] = FOLDERS.find(([p]) => path.startsWith(p));
    const file = normalize(join(folder, path === '/' ? 'index.html' : path.slice(prefix.length)));
    if (!file.startsWith(folder)) throw new Error('fuera de la carpeta');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(path === '/api/lecturas' ? 502 : 404);
    res.end();
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Maqueta en http://localhost:${PORT}`));
