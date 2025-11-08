import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { Server as McpServer } from '@modelcontextprotocol/sdk/server/index.js';

export async function runStdioTransport(server: McpServer): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  await transport.start();
}
