# Dedalus Education MCP Gateway

Unified Dedalus gateway that exposes the education research → graph → generation toolchain under the Model Context Protocol. Tools are surfaced as:

- `mcp-cerebras-generation` – AI SDK Cerebras provider (fast/deep profiles) for generating, refining, outlining, and QA’ing 2–5 textbook pages with inline citations.
- `mcp-exa-research` – Exa search/research wrapper that returns structured sources with provenance and session-level caching.
- `mcp-neo4j-graph` – GraphRAG helper for storing/updating Concept/Prerequisite/Resource nodes plus Cypher queries and learning paths.
- `mcp-orchestrator` – Optional planner enforcing scope, ordering, and validation (citations + prerequisites) between tools.

Observability: `/healthz` (readiness snapshot) and `/metrics` (recent tool durations + streaming token counts) help Dedalus agents choose fallbacks.

## Getting Started

```bash
npm install
npm run dev -- --port 8080
# or stdio transport
npm run dev -- --stdio
```

Environment variables (all required):

```
CEREBRAS_API_KEY=...
EXA_API_KEY=...
NEO4J_URI=...
NEO4J_USERNAME=...
NEO4J_PASSWORD=...
# optional overrides: CEREBRAS_BASE_URL, EXA_BASE_URL, NEO4J_DATABASE, MAX_PAGES_PER_REQUEST, SESSION_TTL_MS
```

## Tool Discovery Example

```bash
curl -X POST http://localhost:8080/mcp \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": "1",
    "method": "list_tools"
  }'
```

## Docs

- Detailed specs, provider profiles, and the end-to-end test plan live in [`docs/education-mcp.md`](docs/education-mcp.md).
