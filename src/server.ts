import { performance } from 'node:perf_hooks';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError } from '@modelcontextprotocol/sdk/types.js';
import { rateLimitConfig } from './config.js';
import { RateLimiter } from './observability/rateLimiter.js';
import { recordToolMetric } from './observability/telemetry.js';
import { getToolDefinition, toolDefinitions } from './tools/index.js';

export function createServer(): Server {
  const server = new Server(
    {
      name: 'dedalus-edu-gateway',
      version: '0.3.0',
    },
    {
      capabilities: {
        tools: {
          listChanged: true,
        },
      },
    },
  );

  const limiter = new RateLimiter(rateLimitConfig.burst, rateLimitConfig.intervalMs);

  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: toolDefinitions.map((tool) => ({
      name: tool.name,
      title: tool.title ?? tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const definition = getToolDefinition(request.params.name);

    if (!definition) {
      throw new McpError(ErrorCode.InvalidParams, `Unknown tool: ${request.params.name}`);
    }

    try {
      limiter.enforce(definition.name);
    } catch (error) {
      throw new McpError(ErrorCode.InvalidRequest, error instanceof Error ? error.message : 'Rate limit exceeded');
    }

    const start = performance.now();

    try {
      const result = await definition.handler((request.params.arguments ?? {}) as never);
      recordToolMetric({
        tool: definition.name,
        operation: (request.params.arguments as { operation?: string })?.operation,
        durationMs: performance.now() - start,
        success: !result.isError,
        timestamp: Date.now(),
      });
      return result;
    } catch (error) {
      recordToolMetric({
        tool: definition.name,
        operation: (request.params.arguments as { operation?: string })?.operation,
        durationMs: performance.now() - start,
        success: false,
        errorCode: error instanceof McpError ? String(error.code) : 'tool_failed',
        timestamp: Date.now(),
      });
      return {
        content: [
          {
            type: 'text',
            text: error instanceof Error ? error.message : 'Tool execution failed',
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

export { generationToolDefinition, researchToolDefinition, graphToolDefinition, orchestratorToolDefinition } from './tools/index.js';
