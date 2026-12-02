import test from 'node:test';
import assert from 'node:assert/strict';
import { TickTickApiError, TickTickClient } from '../ticktick-client.js';

test('listProjects calls GET /project with Bearer token', async () => {
  let capturedUrl = '';
  let capturedAuth = '';

  const mockFetch = (async (input: string | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedAuth = (init?.headers as Record<string, string>)['Authorization'];
    return new Response(JSON.stringify([{ id: 'p1', name: 'Inbox' }]), { status: 200 });
  }) as typeof fetch;

  const client = new TickTickClient('secret-token', { fetchFn: mockFetch });
  const projects = await client.listProjects();

  assert.equal(capturedUrl, 'https://api.ticktick.com/open/v1/project');
  assert.equal(capturedAuth, 'Bearer secret-token');
  assert.deepEqual(projects, [{ id: 'p1', name: 'Inbox' }]);
});

test('createTask posts JSON payload and returns created task', async () => {
  let capturedMethod = '';
  let capturedBody = '';

  const mockFetch = (async (_input: string | URL, init?: RequestInit) => {
    capturedMethod = init?.method ?? '';
    capturedBody = String(init?.body ?? '');
    return new Response(JSON.stringify({ id: 't1', projectId: 'inbox', title: 'Buy milk' }), {
      status: 200,
    });
  }) as typeof fetch;

  const client = new TickTickClient('secret-token', { fetchFn: mockFetch });
  const task = await client.createTask({ title: 'Buy milk', priority: 5 });

  assert.equal(capturedMethod, 'POST');
  assert.deepEqual(JSON.parse(capturedBody), { title: 'Buy milk', priority: 5 });
  assert.equal(task.id, 't1');
  assert.equal(task.title, 'Buy milk');
});

test('completeTask handles empty 200 response', async () => {
  let capturedUrl = '';
  const mockFetch = (async (input: string | URL) => {
    capturedUrl = String(input);
    return new Response('', { status: 200 });
  }) as typeof fetch;

  const client = new TickTickClient('secret-token', { fetchFn: mockFetch });
  await client.completeTask('p1', 't1');

  assert.equal(capturedUrl, 'https://api.ticktick.com/open/v1/project/p1/task/t1/complete');
});

test('throws TickTickApiError on non-2xx response', async () => {
  const mockFetch = (async () => {
    return new Response('Unauthorized', { status: 401 });
  }) as typeof fetch;

  const client = new TickTickClient('bad-token', { fetchFn: mockFetch });
  await assert.rejects(
    () => client.listProjects(),
    (err: unknown) => err instanceof TickTickApiError && err.status === 401,
  );
});
