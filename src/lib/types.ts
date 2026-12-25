/**
 * Shared data types for Chronos Earth content (sites, and later battles/eras).
 * These mirror the JSON files in /public/data so TypeScript can check our usage.
 */

export interface ExternalLink {
  label: string;
  url: string;
}

/** A contested / alternative interpretation, kept clearly separate from consensus. */
export interface AlternativeView {
  proponent: string;
  claim: string;
  /** The mainstream reality-check shown alongside the claim. */
  note: string;
  links: ExternalLink[];
}

export type SiteCategory = 'monument' | 'settlement' | 'precursor-hypothesis';

export interface AncientSite {
  id: string;
  name: string;
  /** Other words the search box finds it by (e.g. "Atlantis" for the Richat). */
  aliases?: string[];
  /** What the search row calls it when an alias matched, so it is clear why. */
  aliasLabel?: string;
  category: SiteCategory;
  lat: number;
  lon: number;
  /** Signed calendar year; negative = BCE. The marker appears at/after this date. */
  builtYear: number;
  builtYearLabel: string;
  /** Optional: the marker DISAPPEARS after this year — for one-off events
   * (impacts, deluges) whose fall-out eventually stops being noticeable,
   * unlike monuments that stand forever. */
  fadeYear?: number;
  consensusSummary: string;
  significance: string;
  keyFacts: string[];
  links: ExternalLink[];
  alternative?: AlternativeView;
  /** Optional 3D model type for the monument viewer (e.g. "stonehenge"). */
  model?: string;
  /** The real picture, for sites with no honest 3D model (e.g. a map). */
  realImage?: RealImage;
}

/** A real picture shown in the panel, fetched live from a Wikipedia article's
 * lead image (hosted on Wikimedia Commons), with its licence spelled out. */
export interface RealImage {
  /** Wikipedia article whose lead image is the picture. */
  wikiTitle: string;
  /** What the picture shows, in plain words. */
  caption: string;
  /** The licence / copyright status, e.g. "Public domain (1513)". */
  licence: string;
}

/* ------------------------------------------------------------------ *
 * Battles
 * ------------------------------------------------------------------ */

/** A commanding general/leader on one side of a battle. */
export interface BattleCommander {
  /** Display name, e.g. "Duke of Wellington". */
  name: string;
  /** Which belligerent they led: 1 = side1, 2 = side2. */
  side: 1 | 2;
  /** English Wikipedia article title — used for the portrait image + link. */
  wiki: string;
  /**
   * Skip the portrait download and always show an initials avatar — for
   * commanders whose `wiki` link points at a related article (e.g. the battle
   * itself) whose lead image is not actually them.
   */
  noPortrait?: boolean;
}

export interface Battle {
  id: string;
  name: string;
  /** Signed calendar year; negative = BCE. */
  year: number;
  dateLabel: string;
  lat: number;
  lon: number;
  belligerents: { side1: string; side2: string };
  victor: string;
  outcome: string;
  significance: string;
  casualties: string;
  /** The hour history records the fighting opening (curated where known —
   * D-Day at dawn, El Alamein's night barrage). Unset = seeded sky. */
  timeOfDay?: 'dawn' | 'day' | 'dusk' | 'night';
  links: ExternalLink[];
  commanders?: BattleCommander[];
  /** True if this battle has a phase-by-phase animated battle view (Phase 5/6). */
  hasBattleView?: boolean;
  /** What sort of fighting this was. Unset = a single battle. Sieges, campaigns
   * and whole wars share the layer but are labelled for what they are. */
  kind?: 'battle' | 'siege' | 'campaign' | 'war';
}

/* ------------------------------------------------------------------ *
 * Phase-by-phase battle views (the animated 2D battle maps)
 * ------------------------------------------------------------------ */

export interface BattleSide {
  name: string;
  color: string;
}

/** A unit/formation. `pos` holds its [x,y] location in EACH phase (0..100, 0..70). */
export interface BattleUnit {
  id: string;
  side: 'a' | 'b';
  label: string;
  pos: Array<[number, number]>;
  /** Relative size of the block (default 1). */
  size?: number;
  shape?: 'block' | 'ship' | 'cavalry' | 'vehicle' | 'plane' | 'gun';
  /**
   * Roughly how many MEN (or ships/aircraft) the formation really fielded.
   * When a battle gives these, block sizes are shared out in proportion, so
   * a force outnumbered twenty to one looks outnumbered twenty to one. Views
   * without them keep the older `size`-only look.
   */
  strength?: number;
  /**
   * Headgear the figures wear — armies are recognised by their helmets.
   * Omitted, a helmet fitting the battle's century is chosen.
   */
  helmet?: Helmet;
  /**
   * Whether the formation is on the field in EACH phase (default: always).
   * A force still marching to the battle is absent, not parked at an edge.
   */
  present?: boolean[];
  /** A legend colour of its own (e.g. a third army); defaults to its side's. */
  color?: string;
}

/** The helmets the little figures can wear (see `headgearForYear`). */
export type Helmet =
  | 'crest' // Greek/Corinthian — full helm under a tall transverse crest
  | 'cap' // soft cap or tiara (Persian, Scythian, early levies)
  | 'roman' // legionary galea, cheek flanges and a low crest
  | 'conical' // Norman/Rus spangenhelm with a nasal bar
  | 'greathelm' // flat-topped crusader/knightly great helm
  | 'morion' // crested brim, turned up fore and aft (pike-and-shot)
  | 'tricorne' // three-cornered hat
  | 'shako' // tall cylindrical Napoleonic/Victorian shako
  | 'bearskin' // tall fur cap of Napoleonic grenadiers (the French Imperial Guard)
  | 'casque' // crested metal helmet with a mane (cuirassiers, dragoons, British heavy cavalry)
  | 'czapka' // square-topped lancer cap
  | 'pickelhaube' // spiked Prussian helmet
  | 'dish' // wide flat brim (Brodie, and later steel dishes)
  | 'coal' // flared coal-scuttle Stahlhelm
  | 'ushanka' // Soviet winter cap
  | 'none';

export interface BattleArrow {
  from: [number, number];
  to: [number, number];
  side?: 'a' | 'b';
  /** A colour of its own (a third army's attacks); defaults to its side's. */
  color?: string;
}

export interface BattlePhase {
  name: string;
  narration: string;
  arrows?: BattleArrow[];
}

export interface BattleTerrain {
  type: 'hill' | 'ridge' | 'river' | 'forest' | 'town' | 'sea' | 'road';
  points?: Array<[number, number]>;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  r?: number;
  label?: string;
}

export interface BattleView {
  id: string;
  title: string;
  subtitle?: string;
  sides: { a: BattleSide; b: BattleSide };
  terrain?: BattleTerrain[];
  phases: BattlePhase[];
  units: BattleUnit[];
  /** Flagship battles also offer a full 3D (Three.js) scene. */
  flagship?: boolean;
  /** The beaten side, when the record names one — its ranks thin faster. */
  loser?: 'a' | 'b';
  /** How bloody the day was (from the casualties record, ~0.8–1.35). Scales
   * how fast ranks thin; 1 when unknown. */
  severity?: number;
}

/* ------------------------------------------------------------------ *
 * Story tours — scripted journeys through time and space.
 * ------------------------------------------------------------------ */

export interface TourStep {
  /** Where the camera flies. */
  lon: number;
  lat: number;
  altitude?: number;
  /** WHEN: either a signed calendar year (negative = BCE)... */
  year?: number;
  /** ...or a deep-time moment in millions of years before present. */
  ma?: number;
  title: string;
  /** Spoken/read narration for this stop. */
  text: string;
  /** Optionally open this battle's info panel at this stop. */
  battleId?: string;
  /** Where this stop's facts come from, shown as a link under its text. */
  source?: TourSource;
}

/** A source for a tour or a stop: what it is, where, and its licence. */
export interface TourSource {
  label: string;
  url: string;
  /** e.g. "CC BY-SA 4.0". */
  licence?: string;
}

export interface Tour {
  id: string;
  emoji: string;
  title: string;
  description: string;
  steps: TourStep[];
  /** The journey's sources, listed on its last stop. */
  sources?: TourSource[];
}

/* ------------------------------------------------------------------ *
 * Imported history events (bulk Wikidata import).
 * One lightweight shape for the thousands of dated, located events that
 * populate the illustrated timeline + globe — battles, monuments, city
 * foundings, disasters. Fetched by scripts/fetch-wikidata-events.mjs.
 * ------------------------------------------------------------------ */

export type EventCategory =
  | 'monument'
  | 'city'
  | 'battle'
  | 'disaster'
  | 'invention'
  | 'discovery'
  | 'person'
  | 'event';

export interface TimelineEvent {
  id: string;
  name: string;
  /** Signed calendar year; negative = BCE. When the event happened / began. */
  startYear: number;
  /** If present, the event is a SPAN (e.g. a monument's construction period). */
  endYear?: number;
  lat: number;
  lon: number;
  category: EventCategory;
  /** Battles: belligerent names auto-enriched from Wikidata (P710). */
  sides?: string[];
  /** Battles: the war this battle belongs to (P361). */
  partOf?: string;
  /** Battles: recorded death toll (P1120). */
  deaths?: number;
  /** Battles: a hand-checked one-paragraph summary (scripts/data/battle-panels.json). */
  summary?: string;
  /** Battles: the outcome, e.g. "Soviet victory" (battle-panels.json). */
  result?: string;
  /** Where the hand-checked summary/sides/result were taken from. */
  sourceUrl?: string;
  /** Wikidata Q-id, e.g. "Q243". */
  wikidataId?: string;
  /** English Wikipedia article title — for links + image/summary fetching. */
  wikiTitle?: string;
  /** Pleiades rows: the gazetteer's own description of the place, when it is
   * real prose (scripts/fetch-pleiades.mjs pleiadesProse). Leads the panel. */
  description?: string;
  /** Pleiades rows: the English Wikipedia article Wikidata links to this
   * Pleiades id (P1584). Used only by the panel (extract, photo, link) — not
   * `wikiTitle`, which drives the harvest's dedupe and the data-quality rules. */
  wikiArticle?: string;
  /** Cached thumbnail filename under data/events/img/ (added by a later pass). */
  image?: string;
  /** Notability proxy (Wikipedia sitelink count) — used to declutter by zoom. */
  notability?: number;
  /**
   * How well attested this figure is. Absent = ordinary documented history.
   *
   * The globe carries people whose existence is not established the way a
   * charter or a coin establishes a king's, and it must say so rather than
   * quietly present them as the same kind of fact:
   *
   *   • 'legendary'   — a figure of legend or literature (Robin Hood, Arthur,
   *     Achilles). Set BY HAND only, in scripts/add-legends.mjs.
   *   • 'traditional' — known from scripture and later tradition rather than
   *     from contemporary record (Moses, David, the Apostles). Applied by the
   *     harvest to figures Wikidata does not class as human.
   *
   * Both are claims about the EVIDENCE, never about whether the person lived
   * or what anyone should believe — the house rule is to present history
   * neutrally, and that cuts both ways.
   */
  attestation?: 'legendary' | 'traditional';
  /** Why the date is uncertain, in one plain sentence, shown wherever the date
   * is. Required alongside `attestation` — a traditional date with no
   * explanation is exactly the quiet false precision we are avoiding. */
  dateNote?: string;
  /**
   * The start (and end) year is approximate, and on what basis:
   *   • 'period'      — the start of the earliest period Pleiades lists;
   *   • 'description' — read by hand from the words in `dateBasis`, which are
   *     quoted from the place's own Pleiades description.
   * Set by scripts/fetch-pleiades.mjs; the panel always says so.
   */
  dateApprox?: 'period' | 'description';
  /** The words an approximate year was read from ("fifth century BCE"). */
  dateBasis?: string;
  /** Rows merged into this pin (scripts/dedupe-places.mjs — "one pin for all
   * duplicates", the Captain, 11 Oct 2026): each keeps its own name, dates,
   * position, article and source, so the panel can list and fly to them. */
  merged?: MergedRecord[];
  /**
   * Why this event is pinned HERE, when it did not happen at a single point.
   *
   * A pandemic has no coordinates — the Black Death has none in Wikidata,
   * which is precisely why it could never be harvested. To put it on a globe at
   * all is to choose a spot, and choosing one silently would be a small lie:
   * the marker would claim a precision the history does not have. So anything
   * placed by choice rather than by record says so here, and the panel shows it.
   */
  placeNote?: string;
  /**
   * A person's birth and death IN WORDS, from Wikidata (P569/P19, P570/P20),
   * e.g. "19 May 1925, Omaha, Nebraska". The pin is where they were born, but
   * a pin alone made the reader guess the place from the map — so the panel
   * says it. Written by scripts/factcheck-people.mjs, which also checks the
   * pin is within 50 km of that birthplace.
   */
  born?: string;
  died?: string;
  /**
   * Set when Wikidata gives only a region as the birthplace (a country,
   * province, historic region), so the pin is the middle of that region, not
   * the town. Holds the region's name; the panel says "born somewhere in …".
   * From scripts/data/region-birthplaces.json; never set on a hand-fixed pin.
   */
  birthplaceApprox?: string;
  /** Spatial grid key stamped by the core index (scripts/build-core-index.mjs).
   * Present = skeleton-loaded; names the detail/<cell>.json file with the rest. */
  cell?: string;
}

/** A prehistoric creature (public/data/fauna.json). Lives on the timeline while
 * inside its [toMa, fromMa] range; `track` rides the drifting continents. */
export interface Fauna {
  id: string;
  name: string;
  emoji: string;
  lon: number;
  lat: number;
  /** Older bound, in millions of years before present. */
  fromMa: number;
  /** Younger bound, in millions of years before present. */
  toMa: number;
  region: string;
  blurb: string;
  wiki: string;
  track: Array<{ ma: number; lon: number; lat: number }>;
}

/* ------------------------------------------------------------------ *
 * Generic info-panel content. Sites, polities and battles all get
 * converted into this shape so a single panel component can render them.
 * ------------------------------------------------------------------ */

export interface PanelSection {
  heading: string;
  body?: string;
  bullets?: string[];
}

/** A clickable row in a panel — e.g. a nearby event in the place+time dossier. */
export interface MergedRecord {
  id: string;
  name: string;
  startYear: number;
  endYear?: number;
  lat: number;
  lon: number;
  wikiTitle?: string;
  source: string;
}

export interface RelatedItem {
  label: string;
  sublabel?: string;
  onClick: () => void;
}

export interface PanelContent {
  feature?: import('./sceneState').FeatureKey;
  /** Small label above the title, e.g. "Ancient monument" or "Battle". */
  kicker: string;
  title: string;
  date?: string;
  summary?: string;
  /** The summary was checked by hand (battle-panels.json), or is the source's
   * own description (a Pleiades place): show it instead of the live Wikipedia
   * extract, which still supplies the photo. */
  summaryChecked?: boolean;
  /** Where the hand-checked text came from, shown as "Source" under it. */
  sourceUrl?: string;
  /** How sure the record is (Fact / Well supported / Debated / Theory /
   * Legend), why, how exact its date and point are, and a source to check
   * (lib/evidence.ts). Shown under the date as a small label. */
  evidence?: import('./evidence').Evidence;
  /** A licensed source credited in a small line under the text (a Pleiades
   * place: "Pleiades gazetteer · CC-BY 3.0"), not in the panel's body. */
  credit?: { label: string; url: string; licence: string };
  /** If present, InfoPanel live-fetches the Wikipedia summary + thumbnail for this title. */
  wikiTitle?: string;
  /** The ruling polity's flag banner (drawn from the flag registry, time-aware).
   * Click it in the panel to fetch that flag's own story. */
  flag?: { name: string; year: number };
  sections?: PanelSection[];
  links?: ExternalLink[];
  alternative?: AlternativeView;
  /** If present, the panel shows a "Fly here" button. */
  fly?: { lon: number; lat: number; altitude: number };
  /** Battles can offer a "Zoom to battle" view. */
  battleId?: string;
  /** Battle commanders, shown as a portrait face-off. */
  commanders?: BattleCommander[];
  /** Belligerent names for the two sides of the face-off. */
  sideNames?: [string, string];
  /** Monuments can be visited standing on the globe itself (builtYear lets
   * the timeline nudge to an era where the monument exists). */
  monument3d?: { model: string; title: string; lat: number; lon: number; builtYear?: number };
  /** The event this panel shows — "Fly here" makes sure its pin is drawn. */
  event?: TimelineEvent;
  /** A real picture (map, photo) shown instead of a 3D model. */
  realImage?: RealImage;
  /** Clickable "nearby in this era" rows for the on-the-fly place+time dossier. */
  related?: RelatedItem[];
  /** Other records of the same place merged into this pin — listed with a
   * picture each and a "Zoom to" button for its own position. */
  records?: MergedRecord[];
  /** Skeleton-loaded events: the source event, so InfoPanel can lazy-fetch its
   * detail (lib/detail.ts) and rebuild the panel once the flesh arrives. */
  hydrate?: TimelineEvent;
}
