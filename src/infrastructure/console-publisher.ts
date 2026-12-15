import { ReadingPublisher } from '../application/simulator';

/** Imprime las lecturas en la consola en vez de enviarlas al broker (--dry-run). */
export class ConsolePublisher implements ReadingPublisher {
  constructor(private readonly write: (line: string) => void = (line) => console.log(line)) {}

  async publish(topic: string, payload: string): Promise<void> {
    this.write(`${topic} ${payload}`);
  }

  async close(): Promise<void> {}
}
