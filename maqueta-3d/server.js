// Sirve la maqueta y reenvía las lecturas de Monitoreo, para no tener problemas de CORS.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import mqtt from 'mqtt';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT ?? 5180);
const MONITORING = process.env.MONITORING_URL ?? 'http://localhost:3002';
// Cada casa tiene su propio punto de monitoreo: así los datos de una no salen en la otra.
// María (quebrada), Carlos (ladera) y las vecinas Lucía y Rosa.
const POINTS = ['demo-point-1', 'demo-point-2', 'demo-point-3', 'demo-point-4'];
const pointOf = (id) => (POINTS.includes(id) ? id : POINTS[0]);
const APP = process.env.APP_ORIGIN ?? 'http://localhost:8081';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg' };
const FOLDERS = [['/three/', join(ROOT, 'node_modules', 'three', sep)], ['/', join(ROOT, 'public', sep)]];

// ---------- Envío al sistema, igual que el simulador ----------
const SENSORS = ['water_level', 'rain', 'soil_moisture', 'inclination', 'crack'];
const ENV_FILE = process.env.CENTINELA_ENV ?? join(ROOT, '..', '.env');
let conexion = null;

// Usa el usuario MQTT del simulador, leído del .env del proyecto: no se copia a esta carpeta.
// Varias casas envían a la vez: todas comparten una sola conexión.
function connectBroker() {
  conexion ??= abrirBroker().catch((error) => {
    conexion = null;
    throw error;
  });
  return conexion;
}

async function abrirBroker() {
  const env = Object.fromEntries((await readFile(ENV_FILE, 'utf8')).split(/\r?\n/)
    .map((line) => /^\s*([A-Z_]+)\s*=\s*"?([^"#]*?)"?\s*$/.exec(line)).filter(Boolean).map((m) => [m[1], m[2]]));
  const broker = mqtt.connect(process.env.MQTT_URL ?? 'mqtt://localhost:1883', {
    username: env.SIMULATOR_MQTT_USERNAME,
    password: env.SIMULATOR_MQTT_PASSWORD,
    clientId: `centinela-maqueta-${process.pid}`,
  });
  broker.on('error', (error) => console.log(`MQTT: ${error.message}`));
  await new Promise((resolve) => { broker.once('connect', resolve); setTimeout(resolve, 2000); });
  return broker;
}

async function send(req, res) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2000) throw new Error('demasiado grande');
  }
  const values = JSON.parse(body);
  const client = await connectBroker();
  if (!client.connected) throw new Error('sin conexión con Mosquitto');
  const topic = `centinela/points/${pointOf(values.punto)}/readings`;
  const timestamp = new Date().toISOString();
  const readings = SENSORS.filter((type) => Number.isFinite(values[type]))
    .map((type) => ({ sensorId: `${type}-sensor-1`, type, value: values[type], timestamp }));
  await Promise.all(readings.map((reading) => client.publishAsync(topic, JSON.stringify(reading), { qos: 1 })));
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ sent: readings.length }));
}

createServer(async (req, res) => {
  const { pathname: path, searchParams } = new URL(req.url, 'http://localhost');
  try {
    if (path === '/api/enviar') {
      // Exigir JSON impide que otra página web publique sin permiso del navegador.
      if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
        res.writeHead(405);
        return res.end();
      }
      return await send(req, res).catch((error) => {
        console.log(`No se pudo enviar: ${error.message}`);
        res.writeHead(502);
        res.end();
      });
    }
    if (path === '/api/lecturas') {
      const answer = await fetch(`${MONITORING}/monitoring-points/${pointOf(searchParams.get('punto'))}/status?limit=50`, { signal: AbortSignal.timeout(3000) });
      // La app web (Expo, puerto 8081) puede leer estas lecturas para la demo.
      res.writeHead(answer.status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': APP });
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
