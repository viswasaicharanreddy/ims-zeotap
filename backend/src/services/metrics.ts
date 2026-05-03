// Metrics collector for monitoring
export interface Metric {
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  tags?: Record<string, string>;
}

export class MetricsCollector {
  private metrics: Map<string, Metric[]> = new Map();
  private counters: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();

  // Counter metric (incremental)
  counter(name: string, increment = 1, tags?: Record<string, string>) {
    const key = tags ? `${name}:${JSON.stringify(tags)}` : name;
    this.counters.set(key, (this.counters.get(key) || 0) + increment);
  }

  // Gauge metric (point-in-time value)
  gauge(name: string, value: number, unit = '', tags?: Record<string, string>) {
    const metric: Metric = { name, value, unit, timestamp: new Date(), tags };
    const key = tags ? `${name}:${JSON.stringify(tags)}` : name;
    
    if (!this.metrics.has(key)) {
      this.metrics.set(key, []);
    }
    this.metrics.get(key)!.push(metric);
  }

  // Histogram metric (distribution)
  histogram(name: string, value: number, tags?: Record<string, string>) {
    const key = tags ? `${name}:${JSON.stringify(tags)}` : name;
    if (!this.histograms.has(key)) {
      this.histograms.set(key, []);
    }
    this.histograms.get(key)!.push(value);
  }

  // Get summary statistics
  getMetrics() {
    return {
      counters: Object.fromEntries(this.counters),
      gauges: Array.from(this.metrics.entries()).map(([key, values]) => ({
        key,
        latest: values[values.length - 1],
        count: values.length,
      })),
      histograms: Array.from(this.histograms.entries()).map(([key, values]) => {
        const sorted = [...values].sort((a, b) => a - b);
        return {
          key,
          min: sorted[0],
          max: sorted[sorted.length - 1],
          avg: values.reduce((a, b) => a + b) / values.length,
          p50: sorted[Math.floor(sorted.length * 0.5)],
          p95: sorted[Math.floor(sorted.length * 0.95)],
          p99: sorted[Math.floor(sorted.length * 0.99)],
          count: values.length,
        };
      }),
    };
  }

  // Reset metrics
  reset() {
    this.metrics.clear();
    this.counters.clear();
    this.histograms.clear();
  }
}

export const metricsCollector = new MetricsCollector();
