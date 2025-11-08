import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { CerebrasModelProfileId } from './providers/cerebras.js';

export type GenerationOperation = 'generate_pages' | 'refine_pages' | 'generate_outline' | 'generate_qa';

export interface BaseGenerationArgs {
  sessionId?: string;
  topic: string;
  gradeLevel: string;
  readingLevel: string;
  interests?: string[];
  prerequisites?: string[];
  citations?: ResearchSource[];
  modelProfile?: CerebrasModelProfileId;
  stream?: boolean;
}

export interface GeneratePagesArgs extends BaseGenerationArgs {
  operation: 'generate_pages';
  pages: number;
  pedagogyScope: { minPages: number; maxPages: number };
}

export interface RefinePagesArgs extends BaseGenerationArgs {
  operation: 'refine_pages';
  draftMarkdown: string;
  feedback: string[];
}

export interface GenerateOutlineArgs extends BaseGenerationArgs {
  operation: 'generate_outline';
  focusQuestions?: string[];
}

export interface GenerateQaArgs extends BaseGenerationArgs {
  operation: 'generate_qa';
  pageMarkdown: string;
  minQuestions?: number;
  maxQuestions?: number;
}

export type GenerationToolArgs =
  | GeneratePagesArgs
  | RefinePagesArgs
  | GenerateOutlineArgs
  | GenerateQaArgs;

export type ResearchOperation = 'search' | 'search_with_contents' | 'research';

export interface ResearchArgsBase {
  sessionId?: string;
  query: string;
  learnerProfile?: string;
  refreshWindowHours?: number;
}

export interface SearchArgs extends ResearchArgsBase {
  operation: 'search';
  topK?: number;
}

export interface SearchWithContentsArgs extends ResearchArgsBase {
  operation: 'search_with_contents';
  topK?: number;
}

export interface ResearchSynthesisArgs extends ResearchArgsBase {
  operation: 'research';
  expectedSources?: number;
}

export type ResearchToolArgs = SearchArgs | SearchWithContentsArgs | ResearchSynthesisArgs;

export interface ResearchSource {
  id: string;
  title: string;
  url: string;
  snippet: string;
  highlights?: string[];
  confidence: number;
  refreshedAt: string;
}

export type GraphOperation = 'upsert_nodes_edges' | 'cypher_query' | 'graph_context' | 'graph_paths';

export interface GraphNode {
  id: string;
  label: 'Concept' | 'Prerequisite' | 'Example' | 'Misconception' | 'Resource';
  properties: Record<string, unknown>;
}

export interface GraphEdge {
  from: string;
  to: string;
  type: 'RELATES_TO' | 'PREREQUISITE_OF' | 'HAS_EXAMPLE' | 'CLARIFIES' | 'CITED_FROM';
  properties?: Record<string, unknown>;
}

export interface GraphArgsBase {
  sessionId?: string;
  topic: string;
}

export interface UpsertGraphArgs extends GraphArgsBase {
  operation: 'upsert_nodes_edges';
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface CypherQueryArgs extends GraphArgsBase {
  operation: 'cypher_query';
  cypher: string;
  params?: Record<string, unknown>;
}

export interface GraphContextArgs extends GraphArgsBase {
  operation: 'graph_context';
  focusConcepts: string[];
}

export interface GraphPathsArgs extends GraphArgsBase {
  operation: 'graph_paths';
  fromConcept: string;
  depth?: number;
}

export type GraphToolArgs = UpsertGraphArgs | CypherQueryArgs | GraphContextArgs | GraphPathsArgs;

export type OrchestratorOperation = 'plan_and_route' | 'validate_step';

export interface PlanAndRouteArgs {
  operation: 'plan_and_route';
  topic: string;
  learnerProfile: string;
  requestedPages?: number;
  sessionId?: string;
}

export interface ValidateStepArgs {
  operation: 'validate_step';
  sessionId?: string;
  producedPages: number;
  citations: ResearchSource[];
}

export type OrchestratorToolArgs = PlanAndRouteArgs | ValidateStepArgs;

export type StreamingCallback = (token: string) => void;

export interface ToolDefinition<TArgs> {
  name: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (args: TArgs) => Promise<CallToolResult>;
}
