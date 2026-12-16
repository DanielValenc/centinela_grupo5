import { Logger } from '@nestjs/common';
import { connect, MqttClient } from 'mqtt';
import { MqttConfig } from '../config/monitoring.config';

export type MqttMessageHandler = (topic: string, payload: Buffer) => Promise<void>;

export class MqttReadingSubscriber {
  private readonly logger = new Logger(MqttReadingSubscriber.name);
  private client?: MqttClient;

  constructor(private readonly config: MqttConfig) {}

  subscribe(topicFilter: string, handler: MqttMessageHandler): void {
    // connect() keeps retrying, so the service starts even if the broker is not up yet.
    const client = connect(this.config.url, { resubscribe: false });

    client.on('connect', () => {
      client.subscribe(topicFilter, { qos: 1 }, (error) => {
        if (error) this.logger.error(`Subscription to ${topicFilter} failed: ${error.message}`);
        else this.logger.log(`Subscribed to ${topicFilter}`);
      });
    });
    client.on('error', (error) => this.logger.error(`MQTT error: ${error.message}`));
    client.on('message', (topic, payload) => void handler(topic, payload));

    this.client = client;
  }

  async close(): Promise<void> {
    await this.client?.endAsync();
  }
}
