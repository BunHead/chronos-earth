import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();

beforeEach(() => {
  vi.resetModules();
  storage.clear();
  vi.stubGlobal('localStorage', {
    getItem: vi.fn((key: string) => storage.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => storage.set(key, value)),
    removeItem: vi.fn((key: string) => storage.delete(key)),
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('local maker review', () => {
  it('removes the legacy credential without reading it or touching maker settings', async () => {
    storage.set('ce_maker_token', 'obsolete');
    storage.set('ce_maker_local', '1');
    const { removeLegacyMakerToken } = await import('./review');
    removeLegacyMakerToken();
    expect(localStorage.getItem).not.toHaveBeenCalled();
    expect(storage.has('ce_maker_token')).toBe(false);
    expect(storage.get('ce_maker_local')).toBe('1');
  });

  it('loads public review data anonymously and does not apply local verdicts to the live site', async () => {
    const fetch = vi.fn(async () => ({
      ok: true, json: async () => ({ Example: { status: 'rejected' }, 'battle:sample': { status: 'rejected' } }),
    }));
    vi.stubGlobal('fetch', fetch);
    const { saveReviewDraft, loadRejectedModels, isBattleRejected, isModelRejected } = await import('./review');
    saveReviewDraft('Example', { status: 'approved' });
    await loadRejectedModels();
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/^\.\/data\/model-review\.json\?b=/), { cache: 'no-store' });
    expect(isModelRejected('Example')).toBe(true);
    expect(isBattleRejected('sample')).toBe(true);
  });

  it('preserves untouched published and draft fields, including edits from a fresh visit', async () => {
    const { saveReviewDraft } = await import('./review');
    saveReviewDraft('Example', { status: 'allowed', note: 'Early draft' });
    saveReviewDraft('battle:sample', { rework: true });
    vi.resetModules();
    const reopened = await import('./review');
    reopened.saveReviewDraft('Example', { note: undefined });
    expect(reopened.reviewWithDrafts({
      Example: { note: 'Old note', focus: 'roof' },
      untouched: { status: 'approved' },
    })).toEqual({
      Example: { status: 'allowed', focus: 'roof', ts: expect.any(Number) },
      'battle:sample': { rework: true, ts: expect.any(Number) },
      untouched: { status: 'approved' },
    });
  });

  it('downloads only changed fields as JSON, including clears, with no storage or network required', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    });
    const link = { href: '', download: '', click: vi.fn(), remove: vi.fn() };
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:mock');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.stubGlobal('document', { createElement: () => link, body: { append: vi.fn() } });
    vi.stubGlobal('window', { setTimeout: (fn: () => void) => fn() });
    const { saveReviewDraft, downloadReviewDrafts } = await import('./review');
    expect(downloadReviewDrafts()).toBe('No review drafts to download.');
    expect(saveReviewDraft('Example', { note: 'Gōtland', status: undefined })).toBe(false);
    expect(downloadReviewDrafts()).toMatch(/exported/);
    expect(link.download).toBe('model-review-drafts.json');
    expect(link.click).toHaveBeenCalledOnce();
    expect(link.remove).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
    const file = createObjectURL.mock.calls[0][0];
    expect(file.type).toBe('application/json');
    expect(JSON.parse(await file.text())).toEqual({
      Example: { note: 'Gōtland', status: null, ts: expect.any(Number) },
    });
    expect(fetch).not.toHaveBeenCalled();
  });
});
