import { RingBuffer } from './ringBuffer';
import { processSignal } from './signalProcessor';
import { Signal } from '../models/types';
import logger from '../config/logger';

const BATCH_SIZE = 200;
const CONSUMER_INTERVAL_MS = 50; // drain every 50ms = ~4000 signals/sec per batch

export class IngestionPipeline {
  private readonly buffer: RingBuffer<Signal>;
  private running = false;
  private intervalHandle?: ReturnType<typeof setInterval>;
  private metricsHandle?: ReturnType<typeof setInterval>;

  // Throughput metrics
  private signalsIngested = 0;
  private signalsDropped = 0;
  private metricsWindowStart = Date.now();

  constructor() {
    this.buffer = new RingBuffer<Signal>(50_000);
  }

  ingest(signal: Signal): boolean {
    const accepted = this.buffer.push(signal);
    if (!accepted) {
      this.signalsDropped++;
      return false;
    }
    this.signalsIngested++;
    return true;
  }

  start(): void {
    if (this.running) return;
    this.running = true;

    // Consumer loop
    this.intervalHandle = setInterval(async () => {
      const batch = this.buffer.drain(BATCH_SIZE);
      if (batch.length === 0) return;

      await Promise.allSettled(batch.map((signal) => processSignal(signal)));
    }, CONSUMER_INTERVAL_MS);

    // Throughput metrics every 5 seconds
    this.metricsHandle = setInterval(() => {
      const elapsed = (Date.now() - this.metricsWindowStart) / 1000;
      const throughput = Math.round(this.signalsIngested / elapsed);
      logger.info(
        `[METRICS] Throughput: ${throughput} signals/sec | ` +
        `Ingested: ${this.signalsIngested} | Dropped: ${this.signalsDropped} | ` +
        `Buffer: ${this.buffer.size}`
      );
      // Reset window
      this.signalsIngested = 0;
      this.signalsDropped = 0;
      this.metricsWindowStart = Date.now();
    }, 5000);
  }

  stop(): void {
    if (this.intervalHandle) clearInterval(this.intervalHandle);
    if (this.metricsHandle) clearInterval(this.metricsHandle);
    this.running = false;
  }

  health() {
    return {
      bufferSize: this.buffer.size,
      bufferFull: this.buffer.isFull,
      running: this.running,
    };
  }
}

export const pipeline = new IngestionPipeline();
