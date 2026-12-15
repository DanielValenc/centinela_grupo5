import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { MODES, Mode, SensorConfig, SensorSimulator, ReadingPublisher, validateOptions } from '../application/simulator';
import { createRng } from '../domain/rng';
import { ConsolePublisher } from '../infrastructure/console-publisher';
import { MqttReadingPublisher } from '../infrastructure/mqtt-publisher';

export interface CliConfig {
  mode: Mode;
  intervalMs: number;
  anomalyRate: number;
  count: number;
  sensorsFile: string;
  url: string;
  seed: number;
  dryRun: boolean;
  help: boolean;
}

export const HELP = `Simulador de sensores de Testigo (publica lecturas por MQTT)

Uso: npm run simular -- [opciones]

  -m, --mode <normal|anomalous|mixed>  Tipo de lecturas (por defecto: mixed)
  -i, --interval <ms>                  Milisegundos entre rondas (por defecto: 2000)
      --anomaly-rate <0..1>            Probabilidad de lectura anómala en modo mixed (por defecto: 0.1)
  -n, --count <rondas>                 Rondas a publicar; sin valor, hasta Ctrl+C
      --sensors <archivo.json>         Sensores a simular (por defecto: config/sensores.json)
      --url <mqtt://host:puerto>       Broker (por defecto: MQTT_URL o mqtt://localhost:1883)
      --seed <entero>                  Semilla para repetir la misma secuencia
      --dry-run                        Imprime las lecturas en la consola, sin broker
  -h, --help                           Muestra esta ayuda

Variables de entorno: MQTT_URL, MQTT_USERNAME, MQTT_PASSWORD, MQTT_CLIENT_ID`;

function toNumber(name: string, raw: string | undefined, fallback: number): number {
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (Number.isNaN(n)) throw new Error(`El valor de --${name} no es un número: "${raw}"`);
  return n;
}

export function parseCli(argv: string[], env: NodeJS.ProcessEnv = {}): CliConfig {
  const { values } = parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      mode: { type: 'string', short: 'm' },
      interval: { type: 'string', short: 'i' },
      'anomaly-rate': { type: 'string' },
      count: { type: 'string', short: 'n' },
      sensors: { type: 'string' },
      url: { type: 'string' },
      seed: { type: 'string' },
      'dry-run': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const mode = (values.mode ?? 'mixed') as Mode;
  if (!MODES.includes(mode)) throw new Error(`Modo inválido: "${values.mode}". Use normal, anomalous o mixed`);
  return {
    mode,
    intervalMs: toNumber('interval', values.interval, 2000),
    anomalyRate: toNumber('anomaly-rate', values['anomaly-rate'], 0.1),
    count: toNumber('count', values.count, Number.POSITIVE_INFINITY),
    sensorsFile: values.sensors ?? 'config/sensores.json',
    url: values.url ?? env.MQTT_URL ?? 'mqtt://localhost:1883',
    seed: toNumber('seed', values.seed, Date.now()),
    dryRun: values['dry-run'] ?? false,
    help: values.help ?? false,
  };
}

export function loadSensors(path: string): SensorConfig[] {
  const parsed = JSON.parse(readFileSync(path, 'utf8')) as { sensors?: SensorConfig[] };
  if (!Array.isArray(parsed.sensors)) throw new Error(`El archivo ${path} debe tener una lista "sensors"`);
  return parsed.sensors;
}

export async function main(argv: string[], env: NodeJS.ProcessEnv): Promise<number> {
  const config = parseCli(argv, env);
  if (config.help) {
    console.log(HELP);
    return 0;
  }
  const sensors = loadSensors(config.sensorsFile);
  const options = { sensors, mode: config.mode, anomalyRate: config.anomalyRate, intervalMs: config.intervalMs };
  validateOptions(options);

  const log = (message: string) => console.error(message);
  const publisher: ReadingPublisher = config.dryRun
    ? new ConsolePublisher()
    : await MqttReadingPublisher.connect(
        { url: config.url, username: env.MQTT_USERNAME, password: env.MQTT_PASSWORD, clientId: env.MQTT_CLIENT_ID },
        log,
      );

  const simulator = new SensorSimulator(options, { publisher, random: createRng(config.seed), log });
  const onSignal = () => simulator.stop();
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  log(`Simulando ${sensors.length} sensores en modo ${config.mode} (semilla ${config.seed})`);
  const ticks = await simulator.run(config.count);
  await publisher.close();
  log(`Listo: ${ticks} rondas publicadas`);
  return 0;
}

if (require.main === module) {
  main(process.argv.slice(2), process.env).then(
    (code) => process.exit(code),
    (err: Error) => {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    },
  );
}
