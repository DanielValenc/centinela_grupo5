/**
 * Publishes one reading per measurement type for a monitoring point, with values
 * inside the requested traffic light band.
 *
 * Usage: npm run publish:test-readings -- <pointId> [green|yellow|red]
 * Needs MQTT_HOST, MQTT_PORT, MQTT_USERNAME, MQTT_PASSWORD and the THRESHOLD_* variables
 * (read from .env if present).
 */
import { connectAsync } from 'mqtt';
import { MEASUREMENT_TYPES } from '../src/domain/value-objects/measurement-type';
import { Threshold } from '../src/domain/value-objects/traffic-light-thresholds';
import { loadMqttConfig, loadThresholds } from '../src/infrastructure/config/monitoring.config';
import { readingsTopic } from '../src/interfaces/mqtt/reading.consumer';

const VALUE_IN_BAND = {
  green: ({ yellow }: Threshold) => yellow / 2,
  yellow: ({ yellow, red }: Threshold) => (yellow + red) / 2,
  red: ({ red }: Threshold) => red * 1.5,
};

type Band = keyof typeof VALUE_IN_BAND;

async function main(): Promise<void> {
  const [pointId, band = 'green'] = process.argv.slice(2);
  if (!pointId || !(band in VALUE_IN_BAND)) {
    throw new Error('Usage: publish-test-readings <pointId> [green|yellow|red]');
  }

  const thresholds = loadThresholds();
  const { url, username, password } = loadMqttConfig();
  const client = await connectAsync(url, { username, password });

  for (const type of MEASUREMENT_TYPES) {
    const reading = {
      sensorId: `${type}-sensor-1`,
      type,
      value: Number(VALUE_IN_BAND[band as Band](thresholds[type]).toFixed(3)),
      timestamp: new Date().toISOString(),
    };
    await client.publishAsync(readingsTopic(pointId), JSON.stringify(reading), { qos: 1 });
    console.log(`Published to ${readingsTopic(pointId)}:`, reading);
  }

  await client.endAsync();
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
