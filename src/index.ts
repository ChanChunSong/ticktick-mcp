#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { DEFAULT_BASE_URL, TickTickClient } from './ticktick-client.js';
import { createTickTickServer } from './server.js';
import { runAuthCli } from './auth.js';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args[0] === 'auth') {
    await runAuthCli(args.slice(1));
    return;
  }

  const accessToken = process.env.TICKTICK_ACCESS_TOKEN;
  if (!accessToken) {
    console.error(
      'Missing TICKTICK_ACCESS_TOKEN environment variable. Run `ticktick-mcp auth` or set TICKTICK_ACCESS_TOKEN.',
    );
    process.exit(1);
  }

  const baseUrl = process.env.TICKTICK_BASE_URL ?? DEFAULT_BASE_URL;
  const client = new TickTickClient(accessToken, { baseUrl });
  const server = createTickTickServer(client);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
