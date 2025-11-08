import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { maxPagesPerRequest } from '../config.js';
import { CerebrasClient } from '../client/cerebras.js';
import { sessionStore } from '../state/session-store.js';
import type { GeneratePagesArgs, GenerationToolArgs, ToolDefinition } from '../types.js';

const client = new CerebrasClient();

export const generationToolDefinition: ToolDefinition<GenerationToolArgs> = {
  name: 'mcp-cerebras-generation',
  title: 'Cerebras Generation Tool',
  description: 'Generates and refines leveled textbook pages with inline citations.',
  inputSchema: {
    type: 'object',
    properties: {
      operation: {
        type: 'string',
        description: 'Which generation sub-tool to invoke.',
        enum: ['generate_pages', 'refine_pages', 'generate_outline', 'generate_qa'],
      },
      sessionId: { type: 'string', description: 'Session identifier for caching and pagination.' },
      topic: { type: 'string' },
      gradeLevel: { type: 'string' },
      readingLevel: { type: 'string' },
      pages: { type: 'number', minimum: 2, maximum: maxPagesPerRequest },
      pedagogyScope: {
        type: 'object',
        properties: {
          minPages: { type: 'number', minimum: 1, maximum: maxPagesPerRequest },
          maxPages: { type: 'number', minimum: 1, maximum: maxPagesPerRequest },
        },
      },
      interests: { type: 'array', items: { type: 'string' } },
      prerequisites: { type: 'array', items: { type: 'string' } },
      citations: { type: 'array', items: { type: 'object' } },
      draftMarkdown: { type: 'string' },
      feedback: { type: 'array', items: { type: 'string' } },
      focusQuestions: { type: 'array', items: { type: 'string' } },
      pageMarkdown: { type: 'string' },
      minQuestions: { type: 'number' },
      maxQuestions: { type: 'number' },
      modelProfile: { type: 'string', enum: ['fast', 'deep'] },
      stream: { type: 'boolean' },
    },
    required: ['operation', 'topic', 'gradeLevel', 'readingLevel'],
  },
  async handler(args) {
    const normalized = normalizeScope(args);
    const result = await client.dispatch(normalized);

    if (normalized.operation === 'generate_pages' && normalized.sessionId) {
      sessionStore.incrementPageCount(normalized.sessionId, normalized.pages);
    }

    return formatGenerationResult(normalized.operation, result.markdown, result);
  },
};

function normalizeScope(args: GenerationToolArgs): GenerationToolArgs {
  if (args.operation !== 'generate_pages') {
    return args;
  }
  const scope = {
    minPages: args.pedagogyScope?.minPages ?? 2,
    maxPages: args.pedagogyScope?.maxPages ?? maxPagesPerRequest,
  };
  const bounded: GeneratePagesArgs = {
    ...args,
    pedagogyScope: scope,
    pages: Math.min(Math.max(args.pages, scope.minPages), scope.maxPages),
  };
  return bounded;
}

function formatGenerationResult(operation: string, markdown: string, extra: { citations?: string[]; outline?: string[] }): CallToolResult {
  return {
    content: [{ type: 'text' as const, text: markdown }],
    structuredContent: {
      operation,
      citations: extra.citations ?? [],
      outline: extra.outline ?? [],
    },
  };
}
