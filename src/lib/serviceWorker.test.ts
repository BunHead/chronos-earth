import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

it('keeps the last successful navigation on 404, 503 and offline', async () => {
  const url = 'https://example.test/chronos/';
  const request = { method: 'GET', url, mode: 'navigate' };
  const handlers = new Map<string, (event: unknown) => void>();
  let saved: Response | undefined;
  const put = vi.fn(async (_request: unknown, response: Response) => { saved = response; });
  const fetch = vi.fn();
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    URL, Response, fetch,
    self: { location: new URL(url + 'sw.js?v=1'), registration: { scope: url },
      addEventListener: (name: string, fn: (event: unknown) => void) => handlers.set(name, fn) },
    caches: { open: async () => ({ put, match: async () => saved?.clone() }) },
  });
  let writes!: Promise<unknown>;
  const navigate = () => {
    let result!: Promise<Response>;
    handlers.get('fetch')!({
      request,
      respondWith: (p: Promise<Response>) => { result = p; },
      waitUntil: (p: Promise<unknown>) => { writes = p; },
    });
    return result;
  };
  fetch.mockResolvedValueOnce(new Response('good', { status: 200 }));
  expect(await (await navigate()).text()).toBe('good');
  await writes;
  for (const status of [404, 503]) {
    fetch.mockResolvedValueOnce(new Response('bad', { status }));
    expect((await navigate()).status).toBe(status);
  }
  fetch.mockRejectedValueOnce(new TypeError('offline'));
  expect(await (await navigate()).text()).toBe('good');
  expect(put).toHaveBeenCalledTimes(1);
});
