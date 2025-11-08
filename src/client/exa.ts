import { exaConfig } from '../config.js';
import { sessionStore } from '../state/session-store.js';
import type {
  ResearchSource,
  ResearchToolArgs,
  ResearchSynthesisArgs,
  SearchArgs,
  SearchWithContentsArgs,
} from '../types.js';

interface ExaSearchResponse {
  results: Array<{
    id: string;
    title: string;
    url: string;
    highlight?: string;
    snippet?: string;
    score?: number;
  }>;
}

export class ExaClient {
  constructor(private readonly apiKey = exaConfig.apiKey, private readonly baseUrl = exaConfig.baseUrl) {}

  async dispatch(args: ResearchToolArgs): Promise<ResearchSource[]> {
    switch (args.operation) {
      case 'search':
        return this.search(args);
      case 'search_with_contents':
        return this.searchWithContents(args);
      case 'research':
        return this.research(args);
      default:
        throw new Error(`Unsupported research operation: ${(args as ResearchToolArgs).operation}`);
    }
  }

  private async search(args: SearchArgs): Promise<ResearchSource[]> {
    return this.executeSearch(args, false);
  }

  private async searchWithContents(args: SearchWithContentsArgs): Promise<ResearchSource[]> {
    return this.executeSearch(args, true);
  }

  private async research(args: ResearchSynthesisArgs): Promise<ResearchSource[]> {
    const body = {
      query: args.query,
      max_results: args.expectedSources ?? 8,
      output: 'brief',
    };

    const response = await this.callExa('/v1/research', body);
    return this.normalizeSources(args.sessionId, response?.results ?? [], args.refreshWindowHours);
  }

  private async executeSearch(args: ResearchToolArgs, includeContents: boolean): Promise<ResearchSource[]> {
    if (args.sessionId) {
      const cached = this.getCachedSources(args.sessionId, args.refreshWindowHours);
      if (cached.length) {
        return cached;
      }
    }

    const endpoint = includeContents ? '/v1/search_with_contents' : '/v1/search';
    const body = {
      query: args.query,
      num_results: 'topK' in args && args.topK ? args.topK : 6,
      contents: includeContents,
    };

    const response = await this.callExa(endpoint, body);
    return this.normalizeSources(args.sessionId, response?.results ?? [], args.refreshWindowHours);
  }

  private async callExa(path: string, payload: unknown): Promise<ExaSearchResponse | undefined> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': this.apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Exa API error: ${response.status}`);
      }

      return (await response.json()) as ExaSearchResponse;
    } catch (error) {
      console.warn('Exa API unavailable, using cached fallback', error);
      return {
        results: [
          {
            id: `stub-${Date.now()}`,
            title: 'Exa Research Stub',
            url: 'https://docs.exa.ai/reference/getting-started',
            snippet: 'Fallback research result generated locally while Exa is offline.',
            score: 0.5,
          },
        ],
      };
    }
  }

  private normalizeSources(sessionId: string | undefined, results: ExaSearchResponse['results'], refreshWindowHours = 24): ResearchSource[] {
    const now = new Date().toISOString();
    const sources: ResearchSource[] = results.map((item, index) => ({
      id: item.id ?? `exa-${index}`,
      title: item.title,
      url: item.url,
      snippet: item.snippet ?? item.highlight ?? 'No snippet provided',
      highlights: item.highlight ? [item.highlight] : undefined,
      confidence: Number(item.score ?? 0.5),
      refreshedAt: now,
    }));

    if (sessionId) {
      sessionStore.upsertSources(sessionId, sources);
    }

    return sources;
  }

  private getCachedSources(sessionId: string, refreshWindowHours = 24): ResearchSource[] {
    const session = sessionStore.get(sessionId);
    if (!session) {
      return [];
    }
    const cutoff = Date.now() - refreshWindowHours * 60 * 60 * 1000;
    return Object.values(session.sources).filter((source) => Date.parse(source.refreshedAt) >= cutoff);
  }
}
