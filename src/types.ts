import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

export interface EduChapterArgs {
  topic: string;
  gradeLevel: number;
  interests: string[];
}

export interface CarbonImpactArgs {
  tokens: number;
  model: string;
}

export interface CarbonReport {
  kgCO2: number;
  equivalent: string;
}

export interface ToolDefinition<TArgs> {
  name: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (args: TArgs) => Promise<CallToolResult>;
}
