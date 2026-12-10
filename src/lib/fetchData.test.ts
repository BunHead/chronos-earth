import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchData } from './fetchData';
import { loadTile } from './coreTiles';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('bounded data requests', () => {
  it('retries transient errors with 250ms then 500ms backoff', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    const result = fetchData('/data/test.json');
    await vi.advanceTimersByTimeAsync(249);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(499);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect((await result).ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('does not retry a 404', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    vi.stubGlobal('fetch', fetchMock);
    expect((await fetchData('/data/test.json')).status).toBe(404);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports a failed tile separately from an empty tile', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('offline'));
    vi.stubGlobal('fetch', fetchMock);
    const failed = vi.fn();
    const result = loadTile('/', '5|0', 18, failed);
    await vi.runAllTimersAsync();
    expect(await result).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(failed).toHaveBeenCalledTimes(1);
  });
});
