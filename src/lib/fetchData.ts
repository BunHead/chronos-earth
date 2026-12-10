/** Retry transient same-origin data reads, never client errors. No new dependencies. */
export const DATA_FAILURE_EVENT = 'chronos:data-unavailable';

export async function fetchData(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
      if (!(response.status >= 500 && response.status < 600) || attempt === 2) {
        if (typeof window !== 'undefined') window.dispatchEvent(new Event(DATA_FAILURE_EVENT));
        return response;
      }
    } catch (error) {
      if (attempt === 2) {
        if (typeof window !== 'undefined') window.dispatchEvent(new Event(DATA_FAILURE_EVENT));
        throw error;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
  }
}
