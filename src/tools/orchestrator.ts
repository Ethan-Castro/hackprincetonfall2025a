import { maxPagesPerRequest } from '../config.js';
import { sessionStore } from '../state/session-store.js';
import type { OrchestratorToolArgs, PlanAndRouteArgs, ToolDefinition, ValidateStepArgs } from '../types.js';

const MIN_PAGES = 2;

export const orchestratorToolDefinition: ToolDefinition<OrchestratorToolArgs> = {
  name: 'mcp-orchestrator',
  title: 'Education Orchestrator',
  description: 'Plans and validates multi-tool flows for 2–5 page lessons.',
  inputSchema: {
    type: 'object',
    properties: {
      operation: { type: 'string', enum: ['plan_and_route', 'validate_step'] },
      topic: { type: 'string' },
      learnerProfile: { type: 'string' },
      requestedPages: { type: 'number', minimum: MIN_PAGES, maximum: maxPagesPerRequest },
      sessionId: { type: 'string' },
      producedPages: { type: 'number', minimum: 1, maximum: maxPagesPerRequest },
      citations: { type: 'array', items: { type: 'object' } },
    },
    required: ['operation'],
  },
  async handler(args) {
    switch (args.operation) {
      case 'plan_and_route':
        return handlePlan(args);
      case 'validate_step':
        return handleValidation(args);
      default:
        throw new Error(`Unsupported orchestrator operation: ${(args as OrchestratorToolArgs).operation}`);
    }
  },
};

function handlePlan(args: PlanAndRouteArgs) {
  const scope = clampScope(args.requestedPages);
  const plan = [
    { order: 1, tool: 'mcp-exa-research', operation: 'search_with_contents' },
    { order: 2, tool: 'mcp-neo4j-graph', operation: 'graph_context' },
    { order: 3, tool: 'mcp-cerebras-generation', operation: 'generate_pages' },
  ];
  if (args.sessionId) {
    sessionStore.touch(args.sessionId);
  }
  return {
    content: [
      {
        type: 'text' as const,
        text: `Plan established for ${scope.minPages}-${scope.maxPages} pages. Next: ${plan[0].tool}`,
      },
    ],
    structuredContent: {
      scope,
      plan,
      stopCondition: `${scope.maxPages} pages or validation fail`,
    } as Record<string, unknown>,
  };
}

function handleValidation(args: ValidateStepArgs) {
  const totalPages = args.sessionId ? sessionStore.get(args.sessionId)?.pageCount ?? args.producedPages : args.producedPages;
  const withinScope = totalPages <= maxPagesPerRequest && totalPages >= MIN_PAGES;
  const hasCitations = Boolean(args.citations?.length);
  const status = withinScope && hasCitations ? 'ready' : 'needs_refine';

  return {
    content: [
      {
        type: 'text' as const,
        text: `Validation status: ${status}. Pages: ${totalPages}. Citations: ${args.citations?.length ?? 0}.`,
      },
    ],
    structuredContent: {
      status,
      next: status === 'ready' ? null : 'mcp-cerebras-generation.refine_pages',
      checks: {
        withinScope,
        hasCitations,
      },
    } as Record<string, unknown>,
  };
}

function clampScope(requestedPages?: number) {
  const desired = requestedPages ?? MIN_PAGES;
  const bounded = Math.min(Math.max(desired, MIN_PAGES), maxPagesPerRequest);
  return { minPages: MIN_PAGES, maxPages: bounded };
}
