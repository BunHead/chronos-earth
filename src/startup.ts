// Run the small canvas entry while the deferred Cesium script downloads.
import './opening';

const cesium = document.querySelector<HTMLScriptElement>('script[src$="/Cesium.js"]');
if (cesium && !('Cesium' in window) && document.readyState !== 'complete') {
  // The production plugin externalises Cesium. The development build imports
  // it normally. DOMContentLoaded also releases us if the script fails.
  document.addEventListener('DOMContentLoaded', () => { void import('./main'); }, { once: true });
  window.addEventListener('load', () => { void import('./main'); }, { once: true });
} else {
  void import('./main');
}
