export interface SearchResult {
  url: string;
  title: string;
  snippet: string;
}

export class ExaClient {
  constructor(private readonly apiKey?: string) {}

  async searchWeb(query: string): Promise<SearchResult[]> {
    if (!this.apiKey) {
      return [];
    }

    return [
      {
        url: 'https://example.com/instant-mcp',
        title: 'Instant MCP Reference',
        snippet: `Placeholder search result for "${query}"`,
      },
    ];
  }
}
