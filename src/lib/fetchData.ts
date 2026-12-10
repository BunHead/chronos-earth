/** Retry transient same-origin data reads, never client errors. No new dependencies. */
export const DATA_FAILURE_EVENT = 'chronos:data-unavailable';

function reportDataFailure() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DATA_FAILURE_EVENT));
}

export async function fetchData(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok || !(response.status >= 500 && response.status < 600)) return response;
      if (attempt === 2) {
        reportDataFailure();
        return response;
      }
    } catch (error) {
      if (attempt === 2 || globalThis.navigator?.onLine === false) {
        reportDataFailure();
        throw error;
      }
    }
    if (globalThis.navigator?.onLine !== false) {
      await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
    }
  }
}
