// Start the opening while the deferred Cesium script downloads.
import './opening';

let started = false;
const start = () => {
  if (started) return;
  started = true;
  void import('./main').catch(() => import('./startupText'));
};
const cesium = document.querySelector<HTMLScriptElement>('script[src$="/Cesium.js"]');
if (cesium && !('Cesium' in window) && document.readyState !== 'complete') {
  const timeout = window.setTimeout(() => {
    // Cesium is external in production. If it cannot load, the app's
    // existing text history route still has a usable startup entry.
    if (!('Cesium' in window)) {
      started = true;
      void import('./startupText');
    } else start();
  }, 12_000);
  const ready = () => {
    if (!('Cesium' in window)) return;
    clearTimeout(timeout);
    start();
  };
  cesium.addEventListener('load', ready, { once: true });
  document.addEventListener('DOMContentLoaded', ready, { once: true });
} else {
  start();
}
