export interface CliOptions {
  port?: number;
  stdio: boolean;
  help: boolean;
}

const HELP_TEXT = `instant-mcp options:\n  --port <number>    Port for HTTP transport (default 8080 or PORT env)\n  --stdio            Use stdio transport instead of HTTP\n  --help             Show this message`;

export function parseArgs(argv: string[] = process.argv.slice(2)): CliOptions {
  const options: CliOptions = { stdio: false, help: false };

  for (let i = 0; i < argv.length; i += 1) {
    const current = argv[i];

    if (current === '--stdio') {
      options.stdio = true;
      continue;
    }

    if (current === '--help' || current === '-h') {
      options.help = true;
      continue;
    }

    if (current.startsWith('--port')) {
      const value = current.includes('=') ? current.split('=')[1] : argv[++i];
      if (!value) {
        throw new Error('Missing value for --port');
      }
      const parsed = Number(value);
      if (Number.isNaN(parsed) || parsed <= 0) {
        throw new Error(`Invalid port: ${value}`);
      }
      options.port = parsed;
      continue;
    }

    throw new Error(`Unknown argument: ${current}`);
  }

  if (options.help) {
    console.log(HELP_TEXT);
  }

  return options;
}
