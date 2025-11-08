import { Neo4jGraphClient } from '../client/neo4j.js';
import type { GraphToolArgs, ToolDefinition } from '../types.js';

const graphClient = new Neo4jGraphClient();

export const graphToolDefinition: ToolDefinition<GraphToolArgs> = {
  name: 'mcp-neo4j-graph',
  title: 'Neo4j Graph Tool',
  description: 'Stores and retrieves education graph context for GraphRAG flows.',
  inputSchema: {
    type: 'object',
    properties: {
      operation: {
        type: 'string',
        enum: ['upsert_nodes_edges', 'cypher_query', 'graph_context', 'graph_paths'],
      },
      sessionId: { type: 'string' },
      topic: { type: 'string' },
      nodes: { type: 'array', items: { type: 'object' } },
      edges: { type: 'array', items: { type: 'object' } },
      cypher: { type: 'string' },
      params: { type: 'object' },
      focusConcepts: { type: 'array', items: { type: 'string' } },
      fromConcept: { type: 'string' },
      depth: { type: 'number', minimum: 1, maximum: 6 },
    },
    required: ['operation', 'topic'],
  },
  async handler(args) {
    const payload = await graphClient.dispatch(args);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(payload, null, 2),
        },
      ],
      structuredContent: payload as Record<string, unknown>,
    };
  },
};
