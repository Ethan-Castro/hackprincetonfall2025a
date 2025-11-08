interface RateLimiterBucket {
  timestamps: number[];
}

export class RateLimiter {
  private readonly buckets = new Map<string, RateLimiterBucket>();

  constructor(private readonly limit: number, private readonly intervalMs: number) {}

  enforce(key: string): void {
    const now = Date.now();
    const bucket = this.buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((timestamp) => now - timestamp < this.intervalMs);
    if (bucket.timestamps.length >= this.limit) {
      throw new Error(`Rate limit exceeded for ${key}`);
    }
    bucket.timestamps.push(now);
    this.buckets.set(key, bucket);
  }
}
