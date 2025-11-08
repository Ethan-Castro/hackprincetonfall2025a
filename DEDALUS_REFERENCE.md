# Dedalus MCP Reference

Canonical reference for Dedalus Labs documentation provided via IDE context. Contains all supplied guidance verbatim (normalized to Markdown) so future agents can quote, search, and reason about the platform without re-requesting context.

---

## Quickstart

> Get started with the Dedalus SDK.

### Setup and Integration

**Accordion (icon="key"): Get Your API Key**

To use Dedalus Labs:

1. Create an account at [dedaluslabs.ai](https://dedaluslabs.ai).
2. Open your dashboard.
3. Generate a new API key in the settings section.
4. Store it as `DEDALUS_API_KEY` in your environment and keep it private.

**Accordion (icon="code"): Install Our SDK**

SDK installation commands:

```bash
# Python
pip install dedalus-labs
```

```bash
# TypeScript
npm install dedalus-labs
```

**Accordion (icon="hand-wave"): Hello World**

> Basic chat completion using the Dedalus SDK.

```python
import asyncio
from dedalus_labs import AsyncDedalus, DedalusRunner
from dotenv import load_dotenv
from dedalus_labs.utils.streaming import stream_async

load_dotenv()

async def main():
    client = AsyncDedalus()
    runner = DedalusRunner(client)

    response = await runner.run(
        input="What was the score of the 2025 Wimbledon final?",
        model="openai/gpt-5-mini"
    )

    print(response.final_output)

if __name__ == "__main__":
    asyncio.run(main())
```

```typescript
// Coming *Very* Soon
```

**Accordion (icon="hammer"): Basic Tools**

> Demonstration of Dedalus Runner executing simple math tools.

```python
import asyncio
from dedalus_labs import AsyncDedalus, DedalusRunner
from dotenv import load_dotenv
from dedalus_labs.utils.streaming import stream_async

load_dotenv()

def add(a: int, b: int) -> int:
    """Add two numbers."""
    return a + b

def multiply(a: int, b: int) -> int:
    """Multiply two numbers."""
    return a * b

async def main():
    client = AsyncDedalus()
    runner = DedalusRunner(client)

    result = await runner.run(
        input="Calculate (15 + 27) * 2",
        model="openai/gpt-5",
        tools=[add, multiply]
    )

    print(f"Result: {result.final_output}")

if __name__ == "__main__":
    asyncio.run(main())
```

```typescript
// Coming *Very* Soon
```

### Additional Quickstart Links

- Card: **Streaming** → `examples/03-streaming`
- Card: **MCP Integration** → `examples/04-mcp-integration`
- Card: **Model Handoffs** → `examples/06-handoffs`
- Card: **Tool Chaining** → `examples/07-tool-chaining`

### Next Steps

- Card: **View the Examples** (`examples/use-case/travel-agent`)
- Card: **Join Our Community** (Discord invite `https://discord.com/invite/RuDhZKnq5R`)

---

## Introduction

> Dedalus Labs unifies the MCP ecosystem via a single drop-in API endpoint.

### Highlight Cards

1. **Quickstart** – Jump in and start building agents with the SDK (image card referencing docs home `/index`).
2. **Examples** – Explore real-world use cases (`/examples/use-case/travel-agent`).

### Tagline

- Dedalus hosts + manages MCP servers.
- Users mix models from any vendor and tools from the MCP marketplace.
- Teams can build functioning agents within minutes.

---

## Model Providers

Supported providers and required environment variables:

| Provider        | Env Var              |
|-----------------|----------------------|
| OpenAI          | `OPENAI_API_KEY`     |
| Anthropic       | `ANTHROPIC_API_KEY`  |
| Google Gemini   | `GOOGLE_API_KEY`     |
| Fireworks AI    | `FIREWORKS_API_KEY`  |
| xAI             | `XAI_API_KEY`        |
| Perplexity      | `PERPLEXITY_API_KEY` |
| DeepSeek        | `DEEPSEEK_API_KEY`   |
| Groq            | `GROQ_API_KEY`       |
| Cohere          | `COHERE_API_KEY`     |
| Together AI     | `TOGETHERAPI_KEY`    |
| Cerebras        | `CEREBRAS_API_KEY`   |
| Mistral         | `MISTRAL_API_KEY`    |

---

## MCP Server Guidelines

> Ensure compatibility with Dedalus deployment.

- Template availability: TypeScript (`src/index.ts`) and Python (`src/main.py`) servers supported.
- Streamable HTTP transport is required (servers are remotely deployed).
- Authentication currently unavailable; servers must be stateless and not require auth.
- Public templates:
  - TypeScript example: <https://github.com/windsornguyen/brave-search-mcp>
  - Python example: <https://github.com/windsornguyen/ticketmaster-mcp>

### Warning Blocks

- MCP framework to be open-sourced October 2025.
- Until then, adhere to provided templates and streamable HTTP requirement.
- Auth under rapid development; do not rely on it yet.

---

## Full MCP Server Architecture Guide

> Streamable HTTP-centric standard architecture.

### Core Principles

1. Modular architecture.
2. Streamable HTTP first.
3. Type safety.
4. Production-ready (error handling, logging, config).
5. Testable components and dependency injection.

### Recommended Directory Layout

```
project-root/
├── src/
│   ├── index.ts            # Entry point
│   ├── cli.ts              # CLI parser
│   ├── config.ts           # Env + config management
│   ├── server.ts           # Server creation
│   ├── client.ts           # External API client
│   ├── types.ts            # Shared interfaces
│   ├── tools/
│   │   ├── index.ts        # Tool exports
│   │   └── [service].ts    # Tool definitions
│   └── transport/
│       ├── index.ts
│       ├── http.ts
│       └── stdio.ts
├── package.json
├── tsconfig.json
└── .gitignore
```

### Implementation Details

#### `src/index.ts`

- Load env via `dotenv`.
- Parse CLI arguments and choose transport (`--stdio` for stdio, otherwise HTTP).
- Instantiate `[Service]Server` and start transport with error handling.

Code sample demonstrates `main()` that selects transport, handles errors, and exits with non-zero code on failure.

#### `src/config.ts`

- `loadConfig()` validates `[SERVICE]_API_KEY`, port (default `8080`), and `NODE_ENV`.
- Returns `{ apiKey, port, isProduction }`.

#### `src/cli.ts`

Standard CLI parser:

- Flags: `--port`, `--stdio`, `--help`.
- `printHelp()` describes usage, options, and environment variables.

#### `src/types.ts`

- Define tool argument interfaces (e.g., `[Tool]Args`).
- Shape external API responses (`[Service]Response`).

#### `src/client.ts`

- Dedicated API client for `[Service]`.
- Handles HTTP requests, errors, response formatting.
- Uses bearer auth with stored API key.

#### Tool Definitions (`src/tools/[service].ts`)

- Provide tool metadata (`name`, `description`, `inputSchema`).
- Include type guards (e.g., `is[Tool]Args`).
- Handler returns `CallToolResult`; surfaces errors via `isError`.

#### Tool Export Barrel (`src/tools/index.ts`)

- Re-export tool definitions and handlers for server usage.

#### `src/server.ts`

- Instantiate `Server` from `@modelcontextprotocol/sdk`.
- Register capabilities (`tools`).
- Set handlers for `InitializedNotification`, `ListToolsRequestSchema`, and `CallToolRequestSchema`.
- Dispatch tool calls via exported handlers.
- Provide wrapper class `[Service]Server` that exposes configured server.

#### HTTP Transport (`src/transport/http.ts`)

- Use Node HTTP server + `StreamableHTTPServerTransport`.
- Manage sessions via random UUIDs.
- Support `/mcp`, `/sse`, `/health` routes.
- Maintain `sessions` map, log creation/closure.
- Provide health checks and helpful local dev logs.

#### STDIO Transport (`src/transport/stdio.ts`)

- Minimal wrapper around `StdioServerTransport`.

### Configuration Files

#### `package.json`

Key points from provided JSON:

- Name `[service]-mcp-server`, version `0.2.0`, `type: "module"`.
- `main` + `bin` target `dist/index.js`.
- Scripts for `build`, `prepare`, `watch`, `start`, `start:stdio`, `dev`, `dev:stdio`.
- Dependencies include `@modelcontextprotocol/sdk@^1.17.3`.

#### `tsconfig.json`

Recommended options:

- Target `ES2015`.
- Module `ESNext`.
- `outDir: ./dist`, `rootDir: .`.
- `strict`, `esModuleInterop`, `forceConsistentCasingInFileNames`, `skipLibCheck`, `moduleResolution: node`.
- Include `src/**/*.ts`, exclude `node_modules` + `dist`.

#### `.gitignore`

```
node_modules/
dist/
npm-debug.log
yarn-error.log
.env
*.env
.vscode/
.idea/
*.swp
*.swo
.DS_Store
Thumbs.db
```

### Best Practices

1. **Error Handling** – wrap API calls, sanitize logs.
2. **Type Safety** – use interfaces, type guards, strict TS.
3. **Session Management** – cleanup and monitor memory.
4. **Production Readiness** – env-based config, health checks, logging, rate limiting.
5. **Testing** – isolate components, mock external clients, test HTTP + STDIO.

### Migration Checklist

- [ ] Adopt `src/` layout with `index.ts`.
- [ ] Externalize config (`src/config.ts`) + CLI (`src/cli.ts`).
- [ ] Create API client + type definitions.
- [ ] Use server factory + tool modules.
- [ ] Implement streamable HTTP transport.
- [ ] Update package + tsconfig + gitignore.
- [ ] Add health checks, error handling, tests for transports.

---

## FAQ

**Q: Why use Dedalus?**  
- Build complex agents in ~5 lines.  
- Agents can access any marketplace MCP, switch models, run local tools.  
- Missing MCP? Upload your own; Dedalus will host for free.

**Q: How do I get an API key?**  
- Log into the [dashboard](https://dedaluslabs.ai) and open “API Keys”.

**Q: Can I bring my own API key?**  
- Yes, but not necessary when `DEDALUS_API_KEY` is set. Dedalus routes across providers and supports cross-model handoffs (see [handoffs example](https://docs.dedaluslabs.ai/examples/06-handoffs)).

**Q: Language support?**  
- SDK: Python + TypeScript (beta); Go planned.  
- MCP servers accepted in Python or TypeScript (see server guidelines).

**Q: Is authentication supported?**  
- Not yet—ensure servers are stateless and auth-free.

**Q: How do I send feedback?**  
- Email [support@dedaluslabs.ai](mailto:support@dedaluslabs.ai) or post in [Discord](https://discord.gg/K3SjuFXZJw).

---

## Example Gallery

### Hello World

> Basic chat completion (Python code identical to Quickstart; TypeScript “Coming Very Soon”).

### Basic Tools

> Clean tool execution with Dedalus Runner (same Python sample as earlier; TypeScript coming soon). Tool performance tip: GPT‑5 / GPT‑4.1 models excel at tool calling.

### Streaming

> Stream agent output using Agent system.

```python
# Async streaming
import asyncio
from dedalus_labs import AsyncDedalus, DedalusRunner
from dotenv import load_dotenv
from dedalus_labs.utils.streaming import stream_async

load_dotenv()

async def main():
    client = AsyncDedalus()
    runner = DedalusRunner(client)

    result = runner.run(
        input="What do you think of Mulligan?",
        model="openai/gpt-5-mini",
        stream=True
    )

    await stream_async(result)

if __name__ == "__main__":
    asyncio.run(main())
```

```python
# Sync streaming
from dedalus_labs import Dedalus, DedalusRunner
from dotenv import load_dotenv
from dedalus_labs.utils.streaming import stream_sync

load_dotenv()

def main():
    client = Dedalus()
    runner = DedalusRunner(client)

    result = runner.run(
        input="What do you think of Mulligan?",
        model="openai/gpt-5-mini",
        stream=True
    )

    stream_sync(result)

if __name__ == "__main__":
    main()
```

```typescript
// Coming *Very* Soon
```

### MCP Integration

> Call remote MCP servers from Dedalus.

```python
import asyncio
from dedalus_labs import AsyncDedalus, DedalusRunner
from dotenv import load_dotenv
from dedalus_labs.utils.streaming import stream_async

load_dotenv()

async def main():
    client = AsyncDedalus()
    runner = DedalusRunner(client)

    result = await runner.run(
        input="Who won Wimbledon 2025?",
        model="openai/gpt-5-mini",
        mcp_servers=["windsor/brave-search-mcp"],
        stream=False
    )

    print(result.final_output)

if __name__ == "__main__":
    asyncio.run(main())
```

```typescript
// Coming *Very* Soon
```

### Model Handoffs

> Multi-model routing with intelligent selection.

```python
import os
from dedalus_labs import AsyncDedalus, DedalusRunner
from dotenv import load_dotenv
from dedalus_labs.utils.streaming import stream_async
import asyncio

load_dotenv()

async def main():
    client = AsyncDedalus()
    runner = DedalusRunner(client)

    result = await runner.run(
        input="Find the year GPT-5 released, and handoff to Claude to write a haiku about Elon Musk. Output this haiku. Use your tools.",
        model=["openai/gpt-5", "claude-sonnet-4-20250514"],
        mcp_servers=["windsor/brave-search-mcp"],
        stream=False
    )

    print(result.final_output)

if __name__ == "__main__":
    asyncio.run(main())
```

```typescript
// Coming *Very* Soon
```

### Tool Chaining

> Advanced workflows executing multiple tools sequentially.

```python
import asyncio
from dedalus_labs import AsyncDedalus, DedalusRunner
from dotenv import load_dotenv
from dedalus_labs.utils.streaming import stream_async

load_dotenv()

def celsius_to_fahrenheit(celsius: float) -> float:
    """Convert temperature from Celsius to Fahrenheit."""
    return (celsius * 9/5) + 32

def get_clothing_recommendation(temp_f: float) -> str:
    """Recommend clothing based on temperature in Fahrenheit."""
    if temp_f < 32:
        return "Heavy winter coat, gloves, hat, and warm boots"
    elif temp_f < 50:
        return "Warm jacket or coat, long pants, closed shoes"
    elif temp_f < 65:
        return "Light jacket or sweater, long pants"
    elif temp_f < 80:
        return "T-shirt or light shirt, comfortable pants or shorts"
    else:
        return "Lightweight clothing, shorts, sandals, and sun protection"

def plan_activity(temp_f: float, clothing: str) -> str:
    """Suggest outdoor activities based on temperature and clothing."""
    if temp_f < 32:
        return f"Great weather for skiing, ice skating, or cozy indoor activities. Dress in: {clothing}"
    elif temp_f < 50:
        return f"Perfect for hiking, jogging, or outdoor photography. Dress in: {clothing}"
    elif temp_f < 80:
        return f"Ideal for picnics, outdoor sports, or walking in the park. Dress in: {clothing}"
    else:
        return f"Excellent for swimming, beach activities, or water sports. Dress in: {clothing}"

async def main():
    client = AsyncDedalus()
    runner = DedalusRunner(client)

    result = await runner.run(
        input="It's 22 degrees Celsius today in Paris. Convert this to Fahrenheit, recommend what I should wear, suggest outdoor activities, and search for current weather conditions in Paris to confirm.",
        model=["openai/gpt-5"],
        tools=[celsius_to_fahrenheit, get_clothing_recommendation, plan_activity],
        mcp_servers=["joerup/open-meteo-mcp", "windsor/brave-search-mcp"],
        stream=False
    )

    print(result.final_output)

if __name__ == "__main__":
    asyncio.run(main())
```

```typescript
// Coming *Very* Soon
```

---

*End of Dedalus reference file. Update this document if new official context is provided so MCP development remains aligned with Dedalus specifications.*
