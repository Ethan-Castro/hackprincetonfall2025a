import { ExaClient } from '../client/exa.js';
import type { ResearchToolArgs, ToolDefinition } from '../types.js';

const exaClient = new ExaClient();

export const researchToolDefinition: ToolDefinition<ResearchToolArgs> = {
  name: 'mcp-exa-research',
  title: 'Exa Research Tool',
  description: 'Searches and synthesizes sources with provenance for grounding.',
  inputSchema: {
    type: 'object',
    properties: {
      operation: {
        type: 'string',
        enum: ['search', 'search_with_contents', 'research'],
      },
      query: { type: 'string' },
      sessionId: { type: 'string' },
      topK: { type: 'number', minimum: 1, maximum: 10 },
      expectedSources: { type: 'number', minimum: 3, maximum: 10 },
      learnerProfile: { type: 'string' },
      refreshWindowHours: { type: 'number', minimum: 1, maximum: 168 },
    },
    required: ['operation', 'query'],
  },
  async handler(args) {
    const sources = await exaClient.dispatch(args);
    return {
      content: [
        {
          type: 'text' as const,
          text: formatSources(sources),
        },
      ],
      structuredContent: {
        sources,
        operation: args.operation,
      },
    };
  },
};

function formatSources(sources: { title: string; url: string; snippet: string }[]): string {
  if (!sources.length) {
    return 'No sources found.';
  }
  return sources
    .map((source, index) => `[#${index + 1}] ${source.title}\n${source.url}\n${source.snippet}`)
    .join('\n\n');
}
