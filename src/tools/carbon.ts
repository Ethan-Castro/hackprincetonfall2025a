import { CarbonClient } from '../client/carbon.js';
import type { CarbonImpactArgs, ToolDefinition } from '../types.js';

const carbonClient = new CarbonClient();

export const carbonToolDefinition: ToolDefinition<CarbonImpactArgs> = {
  name: 'carbon_calculate_impact',
  title: 'CarbonScope Impact',
  description: 'Estimates CO₂ emissions for a model run based on token usage.',
  inputSchema: {
    type: 'object',
    properties: {
      tokens: {
        type: 'integer',
        minimum: 1,
        description: 'Total tokens processed during the request.',
      },
      model: {
        type: 'string',
        description: 'Model identifier (used for heuristic multipliers).',
      },
    },
    required: ['tokens', 'model'],
    additionalProperties: false,
  },
  async handler(args) {
    const report = carbonClient.estimateImpact(args);
    const structuredContent = {
      kgCO2: report.kgCO2,
      equivalent: report.equivalent,
    };
    return {
      content: [
        {
          type: 'text',
          text: `Estimated impact: ${report.kgCO2} kg CO₂ (roughly ${report.equivalent}).`,
        },
      ],
      structuredContent,
    };
  },
};
