import dotenv from 'dotenv';

dotenv.config();

const requiredApiKey = process.env.CEREBRAS_API_KEY;
if (!requiredApiKey) {
  throw new Error('CEREBRAS_API_KEY is required to start instant-mcp');
}

const envPort = process.env.PORT ? Number(process.env.PORT) : undefined;
const parsedPort = envPort && !Number.isNaN(envPort) ? envPort : 8080;

export const apiKey = requiredApiKey;
export const exaApiKey = process.env.EXA_API_KEY;
export const port = parsedPort;
export const isProduction = process.env.NODE_ENV === 'production';
