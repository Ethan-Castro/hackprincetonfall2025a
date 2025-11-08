import dotenv from 'dotenv';

dotenv.config();

const requireEnv = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`${key} is required to start the Dedalus education MCP gateway`);
  }
  return value;
};

const envPort = process.env.PORT ? Number(process.env.PORT) : undefined;
const parsedPort = envPort && !Number.isNaN(envPort) ? envPort : 8080;

export const port = parsedPort;
export const isProduction = process.env.NODE_ENV === 'production';

export const cerebrasConfig = {
  apiKey: requireEnv('CEREBRAS_API_KEY'),
  baseUrl: process.env.CEREBRAS_BASE_URL ?? 'https://api.cerebras.ai/v1',
};

export const exaConfig = {
  apiKey: requireEnv('EXA_API_KEY'),
  baseUrl: process.env.EXA_BASE_URL ?? 'https://api.exa.ai',
};

export const neo4jConfig = {
  uri: requireEnv('NEO4J_URI'),
  username: requireEnv('NEO4J_USERNAME'),
  password: requireEnv('NEO4J_PASSWORD'),
  database: process.env.NEO4J_DATABASE,
};

export const dedalusGatewayId = process.env.DEDALUS_GATEWAY_ID ?? 'dedalus-edu-gateway';
export const sessionTtlMs = Number(process.env.SESSION_TTL_MS ?? 1000 * 60 * 15);
export const maxPagesPerRequest = Number(process.env.MAX_PAGES_PER_REQUEST ?? 5);

export const rateLimitConfig = {
  burst: Number(process.env.RATE_LIMIT_BURST ?? 8),
  intervalMs: Number(process.env.RATE_LIMIT_INTERVAL_MS ?? 1000),
};
