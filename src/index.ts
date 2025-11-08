import { parseArgs } from './cli.js';
import { port as configPort } from './config.js';
import { createServer } from './server.js';
import { runHttpTransport } from './transport/http.js';
import { runStdioTransport } from './transport/stdio.js';

async function main() {
  const options = parseArgs();

  if (options.help) {
    return;
  }

  const server = createServer();

  if (options.stdio) {
    await runStdioTransport(server);
    return;
  }

  const port = options.port ?? configPort ?? 8080;
  await runHttpTransport(server, port);
}

main().catch((error) => {
  console.error('instant-mcp failed to start', error);
  process.exitCode = 1;
});
