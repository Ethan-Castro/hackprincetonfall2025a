interface ToolMetric {
  tool: string;
  operation?: string;
  durationMs: number;
  success: boolean;
  errorCode?: string;
  timestamp: number;
}

interface StreamMetric {
  tool: string;
  tokens: number;
  timestamp: number;
}

const toolMetrics: ToolMetric[] = [];
const streamMetrics: StreamMetric[] = [];

export function recordToolMetric(metric: ToolMetric): void {
  toolMetrics.push(metric);
  if (toolMetrics.length > 200) {
    toolMetrics.shift();
  }
}

export function recordStreamTokens(tool: string, tokens: number): void {
  streamMetrics.push({ tool, tokens, timestamp: Date.now() });
  if (streamMetrics.length > 200) {
    streamMetrics.shift();
  }
}

export function collectHealthSnapshot() {
  const now = Date.now();
  const oneMinuteAgo = now - 60 * 1000;
  const recent = toolMetrics.filter((metric) => metric.timestamp >= oneMinuteAgo);
  const streams = streamMetrics.filter((metric) => metric.timestamp >= oneMinuteAgo);

  return {
    status: 'ok',
    uptimeSeconds: process.uptime(),
    recentToolInvocations: recent.length,
    averageDurationMs: recent.length ? recent.reduce((sum, metric) => sum + metric.durationMs, 0) / recent.length : 0,
    streamedTokens: streams.reduce((sum, metric) => sum + metric.tokens, 0),
  };
}

export function listRecentMetrics() {
  return toolMetrics.slice(-50);
}
