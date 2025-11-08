import type { ToolDefinition } from '../types.js';
import { generationToolDefinition } from './generation.js';
import { researchToolDefinition } from './research.js';
import { graphToolDefinition } from './graph.js';
import { orchestratorToolDefinition } from './orchestrator.js';

const registry: Record<string, ToolDefinition<any>> = {
  [generationToolDefinition.name]: generationToolDefinition,
  [researchToolDefinition.name]: researchToolDefinition,
  [graphToolDefinition.name]: graphToolDefinition,
  [orchestratorToolDefinition.name]: orchestratorToolDefinition,
};

export { generationToolDefinition, researchToolDefinition, graphToolDefinition, orchestratorToolDefinition };
export const toolDefinitions: ToolDefinition<any>[] = Object.values(registry);

export function getToolDefinition(name: string): ToolDefinition<any> | undefined {
  return registry[name];
}
