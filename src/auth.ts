import http from 'node:http';
import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import { execFile } from 'node:child_process';

function openBrowser(url: string): void {
  const cmd =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'cmd'
        : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  execFile(cmd, args, () => {
    // Ignore errors; the URL is printed to the console as a fallback.
  });
}

async function promptIfMissing(label: string, current?: string): Promise<string> {
  if (current && current.trim()) {
    return current.trim();
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(`${label}: `);
    return answer.trim();
  } finally {
    rl.close();
  }
}

/**
 * Interactive OAuth2 helper to obtain a TickTick (or Dida365) access token.
 */
export async function runAuthCli(args: string[]): Promise<void> {
  const useDida = args.includes('--dida');
  const host = useDida ? 'https://dida365.com' : 'https://ticktick.com';
  const port = Number(process.env.TICKTICK_OAUTH_PORT ?? '8787');
  const redirectUri = process.env.TICKTICK_REDIRECT_URI ?? `http://127.0.0.1:${port}/callback`;

  const clientId = await promptIfMissing('TickTick Client ID', process.env.TICKTICK_CLIENT_ID);
  const clientSecret = await promptIfMissing(
    'TickTick Client Secret',
    process.env.TICKTICK_CLIENT_SECRET,
  );

  if (!clientId || !clientSecret) {
    console.error('Error: Client ID and Client Secret are required.');
    process.exitCode = 1;
    return;
  }

  const state = crypto.randomBytes(16).toString('hex');
  const authUrl = new URL(`${host}/oauth/authorize`);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'tasks:read tasks:write');
  authUrl.searchParams.set('state', state);

  const code = await new Promise<string>((resolve, reject) => {
    const server = http.createServer((req, res) => {
      if (!req.url) {
        res.writeHead(400).end('Missing URL');
        return;
      }
      const reqUrl = new URL(req.url, `http://127.0.0.1:${port}`);
      if (reqUrl.pathname !== '/callback') {
        res.writeHead(404).end('Not found');
        return;
      }

      const returnedState = reqUrl.searchParams.get('state');
      const authCode = reqUrl.searchParams.get('code');
      const errParam = reqUrl.searchParams.get('error');

      if (errParam) {
        res.writeHead(400, { 'Content-Type': 'text/plain' }).end(`Authorization failed: ${errParam}`);
        server.close();
        reject(new Error(`Authorization failed: ${errParam}`));
        return;
      }
      if (returnedState !== state || !authCode) {
        res.writeHead(400, { 'Content-Type': 'text/plain' }).end('Invalid state or missing code.');
        server.close();
        reject(new Error('Invalid OAuth state or missing authorization code.'));
        return;
      }

      res
        .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        .end('<h2>TickTick authorization successful!</h2><p>You can close this tab and return to your terminal.</p>');
      server.close();
      resolve(authCode);
    });

    server.listen(port, '127.0.0.1', () => {
      console.log(`\nListening on ${redirectUri}`);
      console.log(`Open this URL in your browser to authorize:\n\n  ${authUrl.toString()}\n`);
      openBrowser(authUrl.toString());
    });

    server.on('error', reject);
  });

  const tokenParams = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
  });

  const tokenRes = await fetch(`${host}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenParams.toString(),
  });

  const bodyText = await tokenRes.text();
  if (!tokenRes.ok) {
    console.error(`Token exchange failed (${tokenRes.status}): ${bodyText}`);
    process.exitCode = 1;
    return;
  }

  const parsed = JSON.parse(bodyText) as { access_token?: string; expires_in?: number };
  if (!parsed.access_token) {
    console.error(`Unexpected token response: ${bodyText}`);
    process.exitCode = 1;
    return;
  }

  console.log('\nSuccess! Add this to your MCP config env:\n');
  console.log(`  TICKTICK_ACCESS_TOKEN=${parsed.access_token}`);
  if (useDida) {
    console.log('  TICKTICK_BASE_URL=https://api.dida365.com/open/v1');
  }
  console.log('');
}
