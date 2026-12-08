/** Public review data is read from the site. Maker changes stay on this device
 * until someone submits the exported records through a pull request. */
const LOCAL_MAKER_KEY = 'ce_maker_local';
const DRAFT_KEY = 'ce_review_drafts';

export type ReviewStatus = 'approved' | 'allowed' | 'rejected';

/** The maker's hand-tuned placement for one monument ON THE GLOBE — the
 * Captain's eyeball is the calibration instrument, these are his reins.
 * All fields are deltas on the computed placement. */
export interface ModelTransform {
  /** Extra heading, degrees clockwise seen from above. */
  headingDeg?: number;
  /** Scale multiplier (1 = as computed from the fit table). */
  scale?: number;
  /** Nudge east/north in metres. */
  eastM?: number;
  northM?: number;
  /** Lift above the clamped ground in metres (rescues terrain swallowing). */
  upM?: number;
}

export interface ReviewRecord {
  status?: ReviewStatus;
  note?: string;
  rework?: boolean; // Captain flagged it for a rework / bake-off
  focus?: string; // what to focus the rework on (roof / colour / …)
  /** Globe placement trim, keyed per site (see globeModels.transformKey). */
  transform?: ModelTransform;
  /** A traced site composition (see sitePlan.ts), under "siteplan:<key>" keys.
   * Typed loosely here so review.ts stays dependency-free; sitePlan.parseSitePlan
   * validates on read. */
  siteplan?: unknown;
  ts?: number; // last change, ms epoch
}

export type ReviewData = Record<string, ReviewRecord>;

/** One-way migration from the previous publishing workflow. */
export function removeLegacyMakerToken(): void {
  try {
    localStorage.removeItem('ce_maker_token');
  } catch {
    // Storage access can be disabled.
  }
}

export function getLocalMaker(): boolean {
  try {
    return localStorage.getItem(LOCAL_MAKER_KEY) === '1';
  } catch {
    return false;
  }
}
export function setLocalMaker(on: boolean): void {
  try {
    if (on) localStorage.setItem(LOCAL_MAKER_KEY, '1');
    else localStorage.removeItem(LOCAL_MAKER_KEY);
  } catch {
    /* storage blocked — the switch just can't stick */
  }
}

// ── device-local placement trims (no key needed) ────────────────────────────
const LOCAL_PLACE_KEY = 'ce_local_place';
export function loadLocalTransforms(): Record<string, ModelTransform> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PLACE_KEY) ?? '{}') as Record<string, ModelTransform>;
  } catch {
    return {};
  }
}
export function saveLocalTransform(key: string, t: ModelTransform | undefined): void {
  try {
    const all = loadLocalTransforms();
    if (t && Object.keys(t).length) all[key] = t;
    else delete all[key];
    localStorage.setItem(LOCAL_PLACE_KEY, JSON.stringify(all));
  } catch {
    /* storage blocked */
  }
}

/** The published file is available to every visitor. */
export async function loadReview(): Promise<ReviewData> {
  try {
    const r = await fetch(`./data/model-review.json?b=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return {};
    return (await r.json()) as ReviewData;
  } catch {
    return {};
  }
}

// Keep edits available for export during this visit even with storage blocked.
type ReviewPatch = { [Field in keyof ReviewRecord]?: ReviewRecord[Field] | null };
type ReviewDrafts = Record<string, ReviewPatch>;
let unsavedDrafts: ReviewDrafts = {};

function loadReviewDrafts(): ReviewDrafts {
  try {
    return { ...JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}'), ...unsavedDrafts };
  } catch {
    return { ...unsavedDrafts };
  }
}

/** Apply device-local fields only. A null value explicitly clears a field. */
export function reviewWithDrafts(published: ReviewData): ReviewData {
  const merged = { ...published };
  for (const [key, patch] of Object.entries(loadReviewDrafts())) {
    const fields = Object.entries({ ...published[key], ...patch });
    merged[key] = Object.fromEntries(fields.filter(([, value]) => value !== null));
  }
  return merged;
}

export function saveReviewDraft(key: string, change: Partial<ReviewRecord>): boolean {
  const drafts = loadReviewDrafts();
  const fields = Object.entries(change).map(([name, value]) => [name, value ?? null]);
  const record = { ...drafts[key], ...Object.fromEntries(fields), ts: Date.now() };
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...drafts, [key]: record }));
    unsavedDrafts = {};
    return true;
  } catch {
    unsavedDrafts = { ...unsavedDrafts, [key]: record };
    return false;
  }
}

export function downloadReviewDrafts(): string {
  const drafts = loadReviewDrafts();
  if (!Object.keys(drafts).length) return 'No review drafts to download.';
  const file = new Blob([JSON.stringify(drafts, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'model-review-drafts.json';
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return 'Review drafts exported. Submit the edited fields through a pull request.';
}

// ── app-side rejection (data-driven NO_3D) ─────────────────────────────────
// A model the Captain has Rejected shows the real photo instead of a wrong 3D,
// exactly like the hand-maintained NO_3D_NAMES list — but chosen from the
// Workshop, no code change. Battle reviews live in the SAME file under
// "battle:{id}" keys; a Rejected battle loses its 3D-battlefield button.
// The sets start empty (so the parity tests, which never call the loader,
// see the pure name→model logic unchanged).
const rejectedModels = new Set<string>();
const rejectedBattles = new Set<string>();

/** Fetch the review file and mark every Rejected item for suppression. */
export async function loadRejectedModels(): Promise<void> {
  const data = await loadReview();
  rejectedModels.clear();
  rejectedBattles.clear();
  for (const [key, rec] of Object.entries(data)) {
    if (rec.status !== 'rejected') continue;
    if (key.startsWith('battle:')) rejectedBattles.add(key.slice(7));
    else rejectedModels.add(key);
  }
}

export function isModelRejected(model: string | null | undefined): boolean {
  return !!model && rejectedModels.has(model);
}

export function isBattleRejected(id: string | null | undefined): boolean {
  return !!id && rejectedBattles.has(id);
}
