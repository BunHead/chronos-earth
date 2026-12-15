import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Scene } from 'cesium';
import { DATA_FAILURE_EVENT, fetchData } from './fetchData';
import { openModalDialog } from './modalDialog';
import { bindRenderLease, holdContinuousRender, releaseBootLease, requestFrame, unbindRenderLease } from './renderLease';
import { waterAt, type WaterReport } from './satPatch';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('fallback and idle rendering contracts', () => {
  it('reports the final server failure once, after exhausting both retry waits', async () => {
    vi.useFakeTimers();
    const events = new EventTarget();
    const report = vi.fn();
    events.addEventListener(DATA_FAILURE_EVENT, report);
    const fetch = vi.fn(async () => new Response(null, { status: 503 }));
    vi.stubGlobal('window', events);
    vi.stubGlobal('fetch', fetch);

    const pending = fetchData('/data/sample.json');
    await vi.advanceTimersByTimeAsync(749);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(report).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).status).toBe(503);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(report).toHaveBeenCalledOnce();
  });

  it('stays continuous until the final render lease is released and detaches cleanly', () => {
    vi.stubGlobal('window', { clearInterval });
    const scene = { requestRenderMode: true, requestRender: vi.fn() };
    bindRenderLease(scene as unknown as Scene);
    try {
      const animation = holdContinuousRender();
      const secondAnimation = holdContinuousRender();
      releaseBootLease();
      releaseBootLease();
      animation();
      animation();
      expect(scene.requestRenderMode).toBe(false);
      expect(scene.requestRender).not.toHaveBeenCalled();
      secondAnimation();
      expect(scene.requestRenderMode).toBe(true);
      expect(scene.requestRender).toHaveBeenCalledOnce();
    } finally {
      unbindRenderLease();
    }
    requestFrame();
    expect(scene.requestRender).toHaveBeenCalledOnce();
  });

  it('looks up water with north-to-south row order and clamps off-patch coordinates', () => {
    const grid = new Uint8Array(48 * 48);
    grid[47] = 1;
    const patch: WaterReport = { frac: 1 / grid.length, landC: [0, 0], waterC: [59, -44], grid };
    expect(waterAt(patch, 59, -44)).toBe(true);
    expect(waterAt(patch, 999, -999)).toBe(true);
    expect(waterAt(patch, -59, 44)).toBe(false);
  });
});

describe('modal focus contract', () => {
  it('wraps Tab, calls the Escape dismiss handler and restores focus to the opener', () => {
    class Control {
      isConnected = true;
      tabIndex = 0;
      matches = () => false;
      closest = () => null;
      getClientRects = () => [{}];
      focus = () => { doc.activeElement = this; };
    }
    class Dialog extends EventTarget {
      open = false;
      showModal = () => { this.open = true; };
      close = () => { this.open = false; };
      querySelector = () => first;
      querySelectorAll = () => [first, last];
    }
    const opener = new Control();
    const first = new Control();
    const last = new Control();
    const doc = { activeElement: opener };
    vi.stubGlobal('HTMLElement', Control);
    vi.stubGlobal('document', doc);
    vi.stubGlobal('getComputedStyle', () => ({ visibility: 'visible' }));
    const dialog = new Dialog();
    const dismiss = vi.fn();
    const close = openModalDialog(dialog as unknown as HTMLDialogElement, dismiss, '#fallback');
    const tab = (shiftKey = false) => {
      const event = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Tab', shiftKey });
      dialog.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    };
    expect(doc.activeElement).toBe(first);
    tab(true);
    expect(doc.activeElement).toBe(last);
    tab();
    expect(doc.activeElement).toBe(first);
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(dismiss).toHaveBeenCalledOnce();
    close();
    expect(dialog.open).toBe(false);
    expect(doc.activeElement).toBe(opener);
  });
});
