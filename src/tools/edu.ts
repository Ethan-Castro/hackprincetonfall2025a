import { CerebrasClient } from '../client/cerebras.js';
import { ExaClient } from '../client/exa.js';
import { apiKey, exaApiKey } from '../config.js';
import type { EduChapterArgs, ToolDefinition } from '../types.js';

const cerebrasClient = new CerebrasClient(apiKey);
const searchClient = new ExaClient(exaApiKey);

export const eduToolDefinition: ToolDefinition<EduChapterArgs> = {
  name: 'edu_generate_chapter',
  title: 'InstantEdu Chapter Draft',
  description: 'Generates a themed learning chapter stub for K-12 lessons.',
  inputSchema: {
    type: 'object',
    properties: {
      topic: { type: 'string', description: 'Subject focus for the generated chapter.' },
      gradeLevel: { type: 'integer', minimum: 1, maximum: 12, description: 'Target grade level for the content.' },
      interests: {
        type: 'array',
        items: { type: 'string' },
        description: 'Student interests to personalize the tone.',
      },
    },
    required: ['topic', 'gradeLevel', 'interests'],
    additionalProperties: false,
  },
  async handler(args) {
    const { topic, gradeLevel, interests } = args;
    const references = await searchClient.searchWeb(topic);
    const body = await cerebrasClient.generateContent(topic, gradeLevel, interests);
    const appendix = references.length
      ? `\n\nReferences:\n${references.map((item) => `- ${item.title} (${item.url})`).join('\n')}`
      : '';

    return {
      content: [
        {
          type: 'text',
          text: `${body}${appendix}`,
        },
      ],
    };
  },
};
