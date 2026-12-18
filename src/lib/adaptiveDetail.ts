// Sample continuous rendering only. Idle gaps in Cesium's on-demand mode
// aren't slow frames. Separate thresholds prevent oscillation near 30 FPS.
export function detailSampler(nativeScale: number) {
  let start = 0, previous = 0, frames = 0, reduced = false;
  return (now: number, visible: boolean) => {
    if (!visible || !previous || now - previous > 250) {
      start = now;
      previous = visible ? now : 0;
      frames = 0;
      return;
    }
    previous = now;
    frames++;
    const elapsed = now - start;
    if (elapsed < 4000) return;
    const fps = frames * 1000 / elapsed;
    start = now;
    frames = 0;
    if (!reduced && fps < 25) {
      reduced = true;
      return nativeScale * 0.85;
    }
    if (reduced && fps > 35) {
      reduced = false;
      return nativeScale;
    }
  };
}
