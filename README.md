# Instant MCP Server

Backend-only Dedalus-compliant MCP server that offers both the InstantEdu and CarbonScope tools under a single transport.

## Run locally
```bash
npm install
npm run dev -- --port 8080
```

## Curl test
```bash
curl -X POST http://localhost:8080/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "method": "call_tool",
    "params": {
      "name": "carbon_calculate_impact",
      "arguments": {"tokens": 2000, "model": "llama-3.1-70B"}
    }
  }'
```
