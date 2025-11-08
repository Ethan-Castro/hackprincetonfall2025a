import neo4j, { auth, type Driver, type Node, type Path } from 'neo4j-driver';
import { neo4jConfig } from '../config.js';
import { sessionStore } from '../state/session-store.js';
import type {
  CypherQueryArgs,
  GraphContextArgs,
  GraphNode,
  GraphPathsArgs,
  GraphToolArgs,
  GraphEdge,
  UpsertGraphArgs,
} from '../types.js';

export class Neo4jGraphClient {
  private readonly driver: Driver;

  constructor(
    private readonly config = neo4jConfig,
    driver: Driver = neo4j.driver(config.uri, auth.basic(config.username, config.password)),
  ) {
    this.driver = driver;
  }

  async dispatch(args: GraphToolArgs): Promise<unknown> {
    switch (args.operation) {
      case 'upsert_nodes_edges':
        return this.upsert(args);
      case 'cypher_query':
        return this.cypher(args);
      case 'graph_context':
        return this.graphContext(args);
      case 'graph_paths':
        return this.graphPaths(args);
      default:
        throw new Error(`Unsupported graph operation: ${(args as GraphToolArgs).operation}`);
    }
  }

  private async upsert(args: UpsertGraphArgs): Promise<{ nodes: number; edges: number }> {
    const session = this.driver.session({ database: this.config.database });
    try {
      for (const node of args.nodes) {
        await session.run(
          `MERGE (n:${node.label} {id: $id})
           SET n += $properties
           RETURN n`,
          { id: node.id, properties: node.properties },
        );
      }
      for (const edge of args.edges) {
        await session.run(
          `MATCH (a {id: $from})
           MATCH (b {id: $to})
           MERGE (a)-[r:${edge.type}]->(b)
           SET r += $properties
           RETURN r`,
          { from: edge.from, to: edge.to, properties: edge.properties ?? {} },
        );
      }
      return { nodes: args.nodes.length, edges: args.edges.length };
    } finally {
      await session.close();
    }
  }

  private async cypher(args: CypherQueryArgs): Promise<unknown[]> {
    const session = this.driver.session({ database: this.config.database });
    try {
      const result = await session.run(args.cypher, args.params ?? {});
      return result.records.map((record) => record.toObject());
    } finally {
      await session.close();
    }
  }

  private async graphContext(args: GraphContextArgs): Promise<{ nodes: GraphNode[] }> {
    const session = this.driver.session({ database: this.config.database });
    try {
      const result = await session.run(
        `MATCH (c:Concept)-[r*0..2]-(related)
         WHERE c.id IN $ids
         RETURN DISTINCT related`,
        { ids: args.focusConcepts },
      );
      const nodes = result.records
        .map((record) => record.get('related') as Node | null)
        .filter((node): node is Node => Boolean(node))
        .map((node) => ({
          id: String(node.properties.id),
          label: node.labels[0] as GraphNode['label'],
          properties: node.properties,
        }));
      if (args.sessionId) {
        sessionStore.recordGraphContext(args.sessionId, nodes);
      }
      return { nodes };
    } finally {
      await session.close();
    }
  }

  private async graphPaths(args: GraphPathsArgs): Promise<{ paths: string[] }> {
    const session = this.driver.session({ database: this.config.database });
    try {
      const depth = args.depth ?? 3;
      const result = await session.run(
        `MATCH p=shortestPath((start:Concept {id: $from})-[:RELATES_TO|PREREQUISITE_OF*..$depth]->(target))
         WHERE target:Concept
         RETURN p LIMIT 5`,
        { from: args.fromConcept, depth },
      );
      const paths = result.records.map((record) => {
        const path = record.get('p') as Path;
        const segmentIds = path.segments.map((segment) => String(segment.start.properties.id));
        if (path.end) {
          segmentIds.push(String(path.end.properties.id));
        }
        return segmentIds;
      });
      return { paths: paths.map((segments) => segments.join(' -> ')) };
    } finally {
      await session.close();
    }
  }
}
