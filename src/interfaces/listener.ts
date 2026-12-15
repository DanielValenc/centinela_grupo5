import { parseArgs } from 'node:util';
import { TOPIC_FILTER, isValidReading } from '../domain/reading';
import { connect } from 'mqtt';

/**
 * Se suscribe como lo hará Monitoreo y comprueba cada mensaje.
 * Sirve para verificar que las lecturas del simulador llegan al broker.
 * Termina con código 0 al recibir --count lecturas válidas, o con 1 si vence --timeout.
 */
function run(): void {
  const { values } = parseArgs({
    options: {
      url: { type: 'string' },
      count: { type: 'string', short: 'n' },
      timeout: { type: 'string', short: 't' },
    },
  });
  const url = values.url ?? process.env.MQTT_URL ?? 'mqtt://localhost:1883';
  const target = values.count ? Number(values.count) : Number.POSITIVE_INFINITY;
  const timeoutS = values.timeout ? Number(values.timeout) : Number.POSITIVE_INFINITY;

  const client = connect(url, {
    username: process.env.MQTT_USERNAME || undefined,
    password: process.env.MQTT_PASSWORD || undefined,
  });
  let valid = 0;
  let invalid = 0;

  const finish = (code: number) => {
    console.log(`Resumen: ${valid} lecturas válidas, ${invalid} inválidas`);
    client.end(true, {}, () => process.exit(code));
  };

  client.on('connect', () => {
    console.log(`Conectado a ${url}; escuchando ${TOPIC_FILTER}`);
    client.subscribe(TOPIC_FILTER, { qos: 1 });
  });
  client.on('error', (err: Error) => console.error(`MQTT error: ${err.message}`));
  client.on('message', (topic: string, payload: Buffer) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(payload.toString());
    } catch {
      parsed = undefined;
    }
    if (isValidReading(parsed)) {
      valid++;
      console.log(`OK        ${topic} ${payload.toString()}`);
    } else {
      invalid++;
      console.log(`INVÁLIDA  ${topic} ${payload.toString()}`);
    }
    if (valid >= target) finish(0);
  });
  if (Number.isFinite(timeoutS)) {
    setTimeout(() => {
      console.error('Tiempo agotado sin recibir las lecturas esperadas');
      finish(1);
    }, timeoutS * 1000);
  }
}

run();
