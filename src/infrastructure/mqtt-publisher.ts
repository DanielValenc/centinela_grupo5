import { connect } from 'mqtt';
import { ReadingPublisher } from '../application/simulator';

/** Parte del cliente MQTT que usamos; permite probar sin broker. */
export interface MqttClientLike {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(event: string, listener: (...args: any[]) => void): unknown;
  publish(topic: string, message: string, opts: { qos: 0 | 1 | 2 }, cb: (err?: Error | null) => void): unknown;
  end(force: boolean, opts: object, cb: () => void): unknown;
}

export type ConnectFn = (url: string, options: Record<string, unknown>) => MqttClientLike;

export interface MqttPublisherOptions {
  url: string;
  username?: string;
  password?: string;
  clientId?: string;
  qos?: 0 | 1 | 2;
  connectTimeoutMs?: number;
}

const defaultConnect: ConnectFn = (url, options) => connect(url, options as Parameters<typeof connect>[1]) as unknown as MqttClientLike;

export class MqttReadingPublisher implements ReadingPublisher {
  private constructor(
    private readonly client: MqttClientLike,
    private readonly qos: 0 | 1 | 2,
  ) {}

  /** Conecta al broker; falla si no conecta a tiempo. Después, el cliente se reconecta solo. */
  static connect(
    options: MqttPublisherOptions,
    log: (message: string) => void = () => {},
    connectFn: ConnectFn = defaultConnect,
  ): Promise<MqttReadingPublisher> {
    const timeoutMs = options.connectTimeoutMs ?? 10_000;
    return new Promise((resolve, reject) => {
      let settled = false;
      const client = connectFn(options.url, {
        username: options.username || undefined,
        password: options.password || undefined,
        clientId: options.clientId || undefined,
        reconnectPeriod: 2000,
        connectTimeout: timeoutMs,
      });
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        client.end(true, {}, () => {});
        reject(new Error(`No se pudo conectar al broker ${options.url} en ${timeoutMs} ms`));
      }, timeoutMs);

      client.on('connect', () => {
        log('MQTT: conectado al broker');
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(new MqttReadingPublisher(client, options.qos ?? 1));
      });
      client.on('error', (err: Error) => log(`MQTT error: ${err.message}`));
      client.on('reconnect', () => log('MQTT: reconectando...'));
      client.on('offline', () => log('MQTT: sin conexión con el broker'));
    });
  }

  publish(topic: string, payload: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client.publish(topic, payload, { qos: this.qos }, (err) => (err ? reject(err) : resolve()));
    });
  }

  close(): Promise<void> {
    return new Promise((resolve) => {
      this.client.end(false, {}, () => resolve());
    });
  }
}
