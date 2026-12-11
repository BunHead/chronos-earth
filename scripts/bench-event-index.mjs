/**
 * Node-only data baseline. Run on Node 22.17+:
 * node --experimental-strip-types scripts/bench-event-index.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { availableParallelism, cpus, platform, arch } from 'node:os';
import { performance } from 'node:perf_hooks';
import { buildEventIndex } from '../src/lib/eventIndex.ts';

const input = 'public/data/imported/events.json';
const raw = readFileSync(new URL(`../${input}`, import.meta.url), 'utf8');
const queryCount = 1000;
const seed = 0x7eafb129;
const measuredRuns = 7;
let state = seed;
function random() {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return (state >>> 0) / 0x100000000;
}

function timed(fn) {
  const start = performance.now();
  const result = fn();
  return { result, ms: performance.now() - start };
}

const { events: initialEvents } = JSON.parse(raw);
const timeQueries = Array.from({ length: queryCount }, () => {
  const { startYear } = initialEvents[Math.floor(random() * initialEvents.length)];
  const halfWidth = 10 + Math.floor(random() * 500);
  return [startYear - halfWidth, startYear + halfWidth];
});
const spatialQueries = Array.from({ length: queryCount }, () => {
  const w = random() * 360 - 180;
  const s = random() * 160 - 80;
  const right = w + 2 + random() * 28;
  const e = right > 180 ? right - 360 : right;
  return { w, s, e, n: Math.min(90, s + 2 + random() * 18) };
});

function run() {
  const parsed = timed(() => JSON.parse(raw).events);
  const indexed = timed(() => buildEventIndex(parsed.result));
  const time = timed(() => {
    let count = 0;
    for (const [lo, hi] of timeQueries) count += indexed.result.window(lo, hi).length;
    return count;
  });
  const spatial = timed(() => {
    let count = 0;
    for (const rect of spatialQueries) count += indexed.result.inView(rect, 2, 2).size;
    return count;
  });
  return {
    parseMs: parsed.ms,
    indexMs: indexed.ms,
    timeQueriesMs: time.ms,
    spatialQueriesMs: spatial.ms,
    timeMatches: time.result,
    spatialCandidates: spatial.result,
  };
}

run(); // Warm the code paths once without counting the result.
const runs = Array.from({ length: measuredRuns }, run);
const medianMs = Object.fromEntries(
  Object.keys(runs[0]).filter((key) => key.endsWith('Ms')).map((key) => {
    const measurements = runs.map((sample) => sample[key]).sort((a, b) => a - b);
    return [key, Number(measurements[Math.floor(measurements.length / 2)].toFixed(3))];
  }),
);
console.log(JSON.stringify({
  date: new Date().toISOString().slice(0, 10),
  environment: {
    description: 'Node-only runner. Browser frame times on the HP OmniBook (Radeon 840M) are not measured.',
    node: process.version,
    platform: platform(),
    architecture: arch(),
    cpu: cpus()[0]?.model ?? 'unknown',
    availableParallelism: availableParallelism(),
  },
  input: {
    file: input,
    sha256: createHash('sha256').update(raw).digest('hex'),
    events: initialEvents.length,
    bytes: Buffer.byteLength(raw),
  },
  workload: { seed, warmupRuns: 1, measuredRuns, timeQueries: queryCount, spatialQueries: queryCount },
  medianMs,
  resultCounts: { timeMatches: runs[0].timeMatches, spatialCandidates: runs[0].spatialCandidates },
}, null, 2));
