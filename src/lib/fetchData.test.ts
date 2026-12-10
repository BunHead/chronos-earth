import { afterEach, describe, expect, it, vi } from 'vitest';
import { DATA_FAILURE_EVENT, fetchData } from './fetchData';
import { getDetail } from './detail';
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
    const dispatch = vi.fn();
    vi.stubGlobal('window', { dispatchEvent: dispatch });
    expect((await fetchData('/data/test.json')).status).toBe(404);
    expect(dispatch).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('caches a missing detail cell without announcing a failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    const dispatch = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { dispatchEvent: dispatch });
    expect(await getDetail('first', 'missing|detail')).toBeNull();
    expect(await getDetail('second', 'missing|detail')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('announces an offline network failure without waiting to retry', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('offline'));
    const dispatch = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('navigator', { onLine: false });
    vi.stubGlobal('window', { dispatchEvent: dispatch });
    await expect(fetchData('/data/test.json')).rejects.toThrow('offline');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch.mock.calls[0][0].type).toBe(DATA_FAILURE_EVENT);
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
