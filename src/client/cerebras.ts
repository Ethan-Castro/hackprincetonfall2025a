import { streamText } from 'ai';
import { createCerebras } from '@ai-sdk/cerebras';
import { cerebrasConfig } from '../config.js';
import { selectModelProfile } from '../providers/cerebras.js';
import { recordStreamTokens } from '../observability/telemetry.js';
import type {
  GenerateOutlineArgs,
  GeneratePagesArgs,
  GenerateQaArgs,
  GenerationToolArgs,
  RefinePagesArgs,
  StreamingCallback,
} from '../types.js';

interface ModelCallOptions {
  prompt: string;
  model: string;
  temperature: number;
  streamCallback?: StreamingCallback;
  format?: 'markdown' | 'json';
}

export interface GenerationResult {
  markdown: string;
  citations?: string[];
  outline?: string[];
}

const cerebrasProvider = createCerebras({
  apiKey: cerebrasConfig.apiKey,
  baseURL: cerebrasConfig.baseUrl,
});

export class CerebrasClient {
  // All configuration handled via provider factory above; class kept for parity with other clients.
  constructor() {}

  async dispatch(args: GenerationToolArgs): Promise<GenerationResult> {
    switch (args.operation) {
      case 'generate_pages':
        return this.generatePages(args);
      case 'refine_pages':
        return this.refinePages(args);
      case 'generate_outline':
        return this.generateOutline(args);
      case 'generate_qa':
        return this.generateQa(args);
      default:
        throw new Error(`Unsupported generation operation: ${(args as GenerationToolArgs).operation}`);
    }
  }

  private async generatePages(args: GeneratePagesArgs): Promise<GenerationResult> {
    const profile = selectModelProfile({ requestedProfile: args.modelProfile, requestedPages: args.pages });
    const prompt = this.buildGenerationPrompt(args);
    const streamCallback = args.stream ? ((token: string) => undefined) : undefined;
    const markdown = await this.callModel({
      prompt,
      model: profile.model,
      temperature: profile.temperature,
      streamCallback,
    });
    return { markdown, citations: args.citations?.map((source) => source.id) };
  }

  private async refinePages(args: RefinePagesArgs): Promise<GenerationResult> {
    const profile = selectModelProfile({ requestedProfile: args.modelProfile, escalateForVerification: true });
    const prompt = this.buildRefinePrompt(args);
    const streamCallback = args.stream ? ((token: string) => undefined) : undefined;
    const markdown = await this.callModel({
      prompt,
      model: profile.model,
      temperature: profile.temperature,
      streamCallback,
    });
    return { markdown };
  }

  private async generateOutline(args: GenerateOutlineArgs): Promise<GenerationResult> {
    const profile = selectModelProfile({ requestedProfile: args.modelProfile });
    const prompt = this.buildOutlinePrompt(args);
    const markdown = await this.callModel({
      prompt,
      format: 'json',
      model: profile.model,
      temperature: profile.temperature,
    });
    const outline = markdown.split('\n').filter(Boolean);
    return { markdown, outline };
  }

  private async generateQa(args: GenerateQaArgs): Promise<GenerationResult> {
    const profile = selectModelProfile({ requestedProfile: args.modelProfile });
    const prompt = this.buildQaPrompt(args);
    const markdown = await this.callModel({
      prompt,
      format: 'json',
      model: profile.model,
      temperature: profile.temperature,
    });
    return { markdown };
  }

  private async callModel(options: ModelCallOptions): Promise<string> {
    const { prompt, streamCallback, format = 'markdown', model, temperature } = options;

    try {
      const result = await streamText({
        model: cerebrasProvider(model),
        temperature,
        messages: [
          { role: 'system', content: 'You are a pedagogical content generator. Maintain citations and clear scaffolding.' },
          { role: 'user', content: format === 'json' ? `${prompt}\nReturn valid JSON.` : prompt },
        ],
      });

      let aggregated = '';
      let emitted = 0;
      for await (const delta of result.textStream) {
        aggregated += delta;
        if (streamCallback) {
          streamCallback(delta);
        }
        emitted += delta.trim() ? delta.trim().split(/\s+/).length : 0;
      }
      if (emitted > 0) {
        recordStreamTokens('mcp-cerebras-generation', emitted);
      }

      return aggregated;
    } catch (error) {
      console.warn('Cerebras AI SDK unavailable, using local stub', error);
      const fallback = `## Draft Content\n${prompt.slice(0, 300)}...`;
      if (streamCallback) {
        let emitted = 0;
        fallback.split(/\s+/).forEach((token) => {
          emitted += 1;
          streamCallback(`${token} `);
        });
        recordStreamTokens('mcp-cerebras-generation', emitted);
      }
      return fallback;
    }
  }

  private buildGenerationPrompt(args: GeneratePagesArgs): string {
    const interestLine = args.interests?.length ? `Interests: ${args.interests.join(', ')}` : 'Interests: general curiosity';
    const prereqLine = args.prerequisites?.length ? `Prerequisites: ${args.prerequisites.join(', ')}` : 'Prerequisites: infer from topic';
    const citations = args.citations?.length ? `Citations: ${args.citations.map((c) => `[${c.id}] ${c.url}`).join('\n')}` : 'Citations: research tool will provide';
    return `Generate ${args.pages} pages (scope ${args.pedagogyScope.minPages}-${args.pedagogyScope.maxPages}) for grade ${args.gradeLevel} ${args.readingLevel} readers. ${interestLine}. ${prereqLine}. ${citations}.`;
  }

  private buildRefinePrompt(args: RefinePagesArgs): string {
    return `Refine the following markdown for grade ${args.gradeLevel} readers. Apply feedback: ${args.feedback.join('; ')}.\n\n${args.draftMarkdown}`;
  }

  private buildOutlinePrompt(args: GenerateOutlineArgs): string {
    const focus = args.focusQuestions?.length ? `Focus: ${args.focusQuestions.join(', ')}` : 'Focus: main concept mastery';
    return `Provide a JSON outline for ${args.topic} at grade ${args.gradeLevel}. ${focus}. Include prerequisites if missing.`;
  }

  private buildQaPrompt(args: GenerateQaArgs): string {
    return `Create comprehension Q&A pairs (min ${args.minQuestions ?? 3}) for grade ${args.gradeLevel}. Base them on:\n${args.pageMarkdown}`;
  }
}
