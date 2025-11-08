import { sessionTtlMs } from '../config.js';
import type { GraphNode, ResearchSource } from '../types.js';

interface SessionArtifacts {
  id: string;
  createdAt: number;
  expiresAt: number;
  sources: Record<string, ResearchSource>;
  pageCount: number;
  lastGraphContext?: GraphNode[];
}

export class SessionStore {
  private readonly store = new Map<string, SessionArtifacts>();

  get(sessionId: string): SessionArtifacts | undefined {
    const session = this.store.get(sessionId);
    if (session && session.expiresAt > Date.now()) {
      return session;
    }
    if (session) {
      this.store.delete(sessionId);
    }
    return undefined;
  }

  touch(sessionId: string): SessionArtifacts {
    const existing = this.get(sessionId);
    if (existing) {
      existing.expiresAt = Date.now() + sessionTtlMs;
      return existing;
    }
    const fresh: SessionArtifacts = {
      id: sessionId,
      createdAt: Date.now(),
      expiresAt: Date.now() + sessionTtlMs,
      sources: {},
      pageCount: 0,
    };
    this.store.set(sessionId, fresh);
    return fresh;
  }

  upsertSources(sessionId: string, sources: ResearchSource[]): ResearchSource[] {
    const session = this.touch(sessionId);
    sources.forEach((source) => {
      session.sources[source.id] = source;
    });
    return Object.values(session.sources);
  }

  recordGraphContext(sessionId: string, nodes: GraphNode[]): void {
    const session = this.touch(sessionId);
    session.lastGraphContext = nodes;
  }

  incrementPageCount(sessionId: string, pages: number): number {
    const session = this.touch(sessionId);
    session.pageCount += pages;
    return session.pageCount;
  }
}

export const sessionStore = new SessionStore();
