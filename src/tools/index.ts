import { carbonToolDefinition } from './carbon.js';
import { eduToolDefinition } from './edu.js';
import type { ToolDefinition } from '../types.js';

const registry: Record<string, ToolDefinition<any>> = {
  [eduToolDefinition.name]: eduToolDefinition,
  [carbonToolDefinition.name]: carbonToolDefinition,
};

export { eduToolDefinition, carbonToolDefinition };
export const toolDefinitions: ToolDefinition<any>[] = Object.values(registry);

export function getToolDefinition(name: string): ToolDefinition<any> | undefined {
  return registry[name];
}
