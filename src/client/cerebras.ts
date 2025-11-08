export class CerebrasClient {
  constructor(private readonly apiKey: string) {}

  async generateContent(topic: string, gradeLevel: number, interests: string[]): Promise<string> {
    const flavor = interests.length ? interests.join(', ') : 'general curiosity';
    return `# ${topic}\n\nDraft chapter for grade ${gradeLevel} learners who enjoy ${flavor}.`;
  }
}
