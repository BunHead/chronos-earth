/**
 * eclipseGeometry.ts — the parts of the eclipse shadow that need no ephemeris:
 * plain spherical geometry on a ShadowState somebody else computed.
 *
 * Kept apart from lib/eclipseShadow.ts so the monument dimmer
 * (lib/eclipseDim.ts), which is in the first download, does not bring
 * astronomy-engine with it. vite.config.ts fails the build if it ever does.
 */
const DEG = Math.PI / 180;

export interface ShadowState {
  /** Centre of the shadow on the ground — the point of greatest eclipse when
   * the axis strikes Earth, otherwise the ground point nearest the axis. */
  lat: number;
  lon: number;
  /** Umbral radius across the axis, km. Zero when the cone tip falls short. */
  umbraKm: number;
  /** Penumbral radius across the axis, km — always much the larger. */
  penumbraKm: number;
  /** True when the cone has already converged to its tip before reaching the
   * ground: the moon is too far to cover the sun, so the "umbra" is really the
   * ANTUMBRA and the eclipse is annular — a ring, not a blackout. */
  annular: boolean;
  /** Does the axis actually strike Earth? False for a purely glancing eclipse
   * where only the penumbra ever touches — there is no track to follow. */
  central: boolean;
  /** Cosine of the angle between the shadow axis and the local vertical. 1 is
   * the axis straight down (a round shadow); small values are the long smeared
   * ellipse of a shadow near the limb. */
  incidenceCos: number;
  /** The point the sun is directly overhead. The shadow smears along the line
   * joining it to the shadow centre, so this gives the ellipse its bearing. */
  subSolar: { lat: number; lon: number };
}

/** Compass bearing (degrees clockwise from north) from one place to another —
 * the direction the shadow's long axis lies along. */
export function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const p1 = lat1 * DEG;
  const p2 = lat2 * DEG;
  const dl = (lon2 - lon1) * DEG;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return ((Math.atan2(y, x) / DEG) + 360) % 360;
}

/**
 * How much of the sun a given place has covered at an instant, 0..1, judged
 * purely from the shadow geometry — cheap enough to call every animation frame
 * for the site the camera is standing on (item 8's `findSolarEclipse` is the
 * accurate-but-costly search, and is what the panel quotes).
 *
 * Between the penumbra's edge and the umbra the coverage ramps up; inside the
 * umbra it is total (or, for an annular eclipse, the ring's maximum).
 */
export function obscurationAt(s: ShadowState, latDeg: number, lonDeg: number): number {
  // FIRST, THE HORIZON. You cannot have your sun eaten if your sun has set.
  // Without this the penumbra's thousands of kilometres — stretched further
  // still near the limb — reach clean over the terminator and darken the night
  // side of the planet: a live test had Stonehenge 71% eclipsed, at midnight,
  // during an eclipse over Canada. The sun's altitude is 90° minus the angular
  // distance to the point it stands overhead.
  const sunAngle = greatCircleKm(s.subSolar.lat, s.subSolar.lon, latDeg, lonDeg) / 6371 / DEG;
  const sunAltitude = 90 - sunAngle;
  if (sunAltitude <= 0) return 0;

  const dKm = greatCircleKm(s.lat, s.lon, latDeg, lonDeg);
  // Shadows land as ellipses; the mean stretch across the footprint is a fair
  // single number for "how far out does this reach on the ground". Capped —
  // the true figure runs away to infinity at the limb, and an unbounded reach
  // is what let the shadow leak round the planet in the first place.
  const stretch = Math.min(2.5, 1 / Math.max(0.25, s.incidenceCos));
  const pen = s.penumbraKm * stretch;
  const umb = s.umbraKm * stretch;
  if (dKm >= pen) return 0;

  const full = s.annular ? 0.9 : 1;
  const core = dKm <= umb ? full : full * ((pen - dKm) / Math.max(1, pen - umb));
  // Fade out over the last few degrees above the horizon: a sun sitting on the
  // horizon is half-hidden by the Earth itself, so the darkening eases in
  // rather than switching on at the terminator.
  const horizon = Math.min(1, sunAltitude / 5);
  return Math.max(0, Math.min(1, core * horizon));
}

/** Great-circle distance in km on a spherical Earth — ample for shading. */
export function greatCircleKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const p1 = lat1 * DEG;
  const p2 = lat2 * DEG;
  const dp = (lat2 - lat1) * DEG;
  const dl = (lon2 - lon1) * DEG;
  const a =
    Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
