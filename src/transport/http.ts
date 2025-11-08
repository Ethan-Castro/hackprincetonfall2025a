import http, { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { Server as McpServer } from '@modelcontextprotocol/sdk/server/index.js';
import { collectHealthSnapshot, listRecentMetrics } from '../observability/telemetry.js';

const MCP_PATH = '/mcp';
const HEALTH_PATH = '/healthz';
const METRICS_PATH = '/metrics';

export async function runHttpTransport(server: McpServer, port: number): Promise<void> {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => randomUUID(),
  });

  await server.connect(transport);

  const listener = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!req.url) {
      res.statusCode = 404;
      res.end('Not Found');
      return;
    }

    if (req.url === HEALTH_PATH && req.method === 'GET') {
      const snapshot = collectHealthSnapshot();
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(snapshot));
      return;
    }

    if (req.url === METRICS_PATH && req.method === 'GET') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(listRecentMetrics()));
      return;
    }

    if (!req.url.startsWith(MCP_PATH)) {
      res.statusCode = 404;
      res.end('Not Found');
      return;
    }

    try {
      const parsedBody = await readRequestBody(req);
      await transport.handleRequest(req, res, parsedBody);
    } catch (error) {
      console.error('Streamable HTTP handling failed', error);
      if (!res.headersSent) {
        res.writeHead(500, { 'content-type': 'application/json' });
        res.end(
          JSON.stringify({
            jsonrpc: '2.0',
            error: { code: -32603, message: 'Internal server error' },
            id: null,
          }),
        );
      }
    }
  };

  const httpServer = http.createServer((req, res) => {
    listener(req, res).catch((error) => {
      console.error('Unexpected HTTP listener error', error);
    });
  });

  await new Promise<void>((resolve, reject) => {
    httpServer.listen(port, () => {
      console.log(`instant-mcp listening on http://localhost:${port}${MCP_PATH}`);
      resolve();
    });
    httpServer.on('error', reject);
  });

  const shutdown = async () => {
    httpServer.close();
    await transport.close();
    await server.close();
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

async function readRequestBody(req: IncomingMessage): Promise<unknown> {
  if (req.method !== 'POST') {
    return undefined;
  }

  const contentType = req.headers['content-type'];
  const isJson = contentType?.includes('application/json');
  const chunks: Buffer[] = [];

  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  if (!chunks.length || !isJson) {
    return undefined;
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf-8'));
  } catch {
    return undefined;
  }
}
