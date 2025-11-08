# Dedalus Education MCP Gateway

Central specification for the education-focused Dedalus MCP gateway that chains research → graph → generation flows for 2–5 leveled textbook pages per request.

## Architecture Overview
- **Gateway ID**: `dedalus-edu-gateway` exposes the following MCP manifests via HTTP + STDIO transports.
- **Tools**: `mcp-cerebras-generation`, `mcp-exa-research`, `mcp-neo4j-graph`, optional `mcp-orchestrator`.
- **Flow**: Orchestrator plans scope → Exa sources (`search_with_contents` first) → Neo4j graph context/prereqs → Cerebras generation/refinement with inline citations → validation.
- **Session State**: `SessionStore` caches research metadata, graph context, and cumulative pages with a 15-minute TTL to avoid redundant research.
- **Observability**: `/healthz` + `/metrics` endpoints stream tool durations, streaming token counts, and rate-limit health for Dedalus ingest.

## MCP Tool Specifications

### mcp-cerebras-generation
- **Operations**: `generate_pages`, `refine_pages`, `generate_outline`, `generate_qa`.
- **Required Args**: `operation`, `topic`, `gradeLevel`, `readingLevel`; `generate_pages` adds `pages` + `pedagogyScope` (min/max defaults 2/5).
- **Outputs**: Markdown (default) or JSON outline/QA plus `structuredContent` `{ citations: string[], outline?: string[] }`.
- **Errors**: `Rate limit exceeded` (HTTP 429 via `RateLimiter`), or tool-level errors bubbled in `isError` payload.
- **Streaming**: `stream: true` switches on AI SDK streaming (token callbacks recorded via `recordStreamTokens`).

### mcp-exa-research
- **Operations**: `search`, `search_with_contents`, `research`.
- **Args**: `query` (string), optional `sessionId`, `topK`, `expectedSources`, `refreshWindowHours` (default 24) to reuse cached sources per session.
- **Outputs**: Ranked `sources` array with `{ id, title, url, snippet, highlights?, confidence, refreshedAt }` persisted to session state.
- **Errors**: API/network failures degrade to cached or stub data while logging telemetry.

### mcp-neo4j-graph
- **Operations**: `upsert_nodes_edges`, `cypher_query`, `graph_context`, `graph_paths`.
- **Args**:
  - Upsert: `nodes` (`Concept`, `Prerequisite`, `Example`, `Misconception`, `Resource`) + `edges` (`RELATES_TO`, `PREREQUISITE_OF`, `HAS_EXAMPLE`, `CLARIFIES`, `CITED_FROM`).
  - Cypher: `cypher` + `params` for ad-hoc GraphRAG lookups.
  - Context: `focusConcepts` returns nearby nodes (≤2 hops) and caches them per session.
  - Paths: `fromConcept`, optional `depth` (default 3) to propose next sections.
- **Outputs**: Structured JSON (counts, node arrays, or human-readable path strings).

### mcp-orchestrator (optional)
- **Operations**: `plan_and_route`, `validate_step`.
- **Plan args**: `topic`, `learnerProfile`, `requestedPages` (2–5) + optional `sessionId`.
- **Validate args**: `producedPages`, `citations[]`, `sessionId`.
- **Behavior**: Produces ordered plan `[research → graph → generation]`, enforces stop conditions (≤5 pages) and citations requirement, reroutes to `refine_pages` when missing.

## Cerebras Provider Profiles (AI SDK)
| Profile | Model | Description | Default Scope |
|---------|-------|-------------|----------------|
| `fast`  | `cerebras/llama-3.1-8b-instruct` | Sub-second streaming for paging UX; temp 0.4 | ≤3 pages |
| `deep`  | `cerebras/llama-3.1-70b-instruct` | Higher rigor + verification passes; temp 0.2 | ≤5 pages |

**Selection Rules**
1. Honor explicit `modelProfile` if provided and allowlisted.
2. Escalate to `deep` when `pages > fast.maxPages`, on validation/refinement passes, or when `escalateForVerification` is true.
3. Default to `fast` with streaming enabled for interactive responses; both surface via the AI SDK-backed `CerebrasClient` so swapping models requires no tool contract changes.

## Test Plan (research → graph → generation)
1. **Topic Selection**: Choose 2–3 seed topics (e.g., “Photosynthesis”, “Quadratic Functions”). For each run a fresh `sessionId`.
2. **Research Stage**: Call `mcp-orchestrator.plan_and_route` then `mcp-exa-research` with `operation = search_with_contents`. Verify ≥5 sources, confidence scores, and `refreshedAt` timestamps.
3. **Graph Stage**: Upsert at least 3 Concepts + 2 Prerequisites, call `graph_context` to ensure cached context, and `graph_paths` to propose the next section.
4. **Generation Stage**: Invoke `mcp-cerebras-generation` `generate_pages` with `pages` between 2–5 and confirm inline `[#{n}]` citations exist matching the Exa results. Validate streamed token metrics (`/metrics`).
5. **Validation Stage**: Run `mcp-orchestrator.validate_step` to confirm stop conditions, reading level, and prerequisite alignment (presence of graph-derived prerequisites in markdown). Re-run with missing citations to confirm `status = needs_refine`.
6. **Regression**: Repeat flow switching to `modelProfile = deep` to ensure selection logic and streaming still work under higher reasoning mode.

## Build Order Checklist
1. **Gateway & Manifests** – Deploy Dedalus server + empty manifests for generation/research/graph/orchestrator with `/healthz` checks.
2. **Cerebras Provider Wiring** – Register AI SDK provider, fast/deep profiles, and confirm streaming generation (TTFB < 1 s) with selector parameter.
3. **Exa Integration** – Enable `search`, `search_with_contents`, `research` endpoints with provenance + caching per session.
4. **Neo4j GraphRAG** – Connect driver, implement `upsert_nodes_edges`, `cypher_query`, `graph_context`, `graph_paths`, and persist Resource provenance.
5. **Orchestrator Policy** – Implement `plan_and_route` → `research → graph → generation → validate` loop with stop conditions + retries.
6. **Ops Hardening** – Add rate limits, retries/fallbacks, telemetry, and run the above test plan on 2–3 topics to record latency/quality metrics.
