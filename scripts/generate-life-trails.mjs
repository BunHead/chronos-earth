#!/usr/bin/env node
// Generate sourced Life Trails for deceased people from free Wikidata and Wikipedia data.
// No API keys, paid services or AI calls. See src/data/trails/README.md.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const THRESHOLD_KM = 160.9344;
const UA = process.env.LIFE_TRAILS_USER_AGENT || 'ChronosEarthLifeTrails/1.0 (https://github.com/BunHead/chronos-earth; free historical globe)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const readJSON = (p, fallback) => fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback;
const writeJSON = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n'); };
// One record per line: compact, but still reviewable in a diff.
const rows = list => list.length ? '[\n' + list.map(x => JSON.stringify(x)).join(',\n') + '\n]' : '[]';
const writeText = (p, text) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
const norm = s => String(s ?? '').normalize('NFKC').replace(/_/g, ' ').trim().toLowerCase();

export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function claims(e, p, preferred = false) {
  const all = (e?.claims?.[p] ?? []).filter(c => c.rank !== 'deprecated');
  const top = all.filter(c => c.rank === 'preferred');
  return preferred && top.length ? top : all;
}
const value = s => s?.datavalue?.value;
const item = s => { const v = value(s); return v && typeof v === 'object' && v.id ? v.id : null; };
const items = (e, p, preferred = false) => [...new Set(claims(e, p, preferred).map(c => item(c.mainsnak)).filter(Boolean))];
export const label = e => e?.labels?.en?.value ?? e?.labels?.mul?.value ?? e?.sitelinks?.enwiki?.title ?? e?.id ?? '';

export function timeOf(snak) {
  const v = value(snak);
  if (!v?.time) return null;
  const m = /^([+-])(\d+)-/.exec(v.time);
  if (!m) return null;
  return { year: (m[1] === '-' ? -1 : 1) * Number(m[2]), precision: v.precision, before: v.before ?? 0, after: v.after ?? 0 };
}

export function cleanWiki(text) {
  let s = String(text ?? '').replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<ref\b[^>]*\/\s*>/gi, '').replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '');
  // Keep simple date templates; remove other templates, including nested infoboxes.
  for (let n = 0; n < 30 && s.includes('{{'); n++) {
    const next = s.replace(/\{\{([^{}]*)\}\}/g, (_, body) => {
      const parts = body.split('|').map(x => x.trim());
      const key = parts[0].toLowerCase();
      if (['circa', 'c.', 'ca', 'circa.'].includes(key)) return 'c. ' + (parts[1] ?? '');
      if (['snd', 'spaced ndash', 'ndash', '–'].includes(key)) return ' – ';
      if (['nowrap', 'nobr', 'small', 'lang'].includes(key)) return key === 'lang' ? (parts[2] ?? '') : (parts[1] ?? '');
      if (key === 'ill' || key === 'interlanguage link') return parts[1] ? '[[' + parts[1] + ']]' : '';
      return '';
    });
    if (next === s) break;
    s = next;
  }
  s = s.replace(/\{\|[\s\S]*?\|\}/g, '');
  s = s.replace(/\[\[(?:File|Image|Category|media):[^\[\]]*(?:\[\[[^\]]*\]\][^\[\]]*)*\]\]/gi, '');
  s = s.replace(/<[^>]+>/g, '').replace(/'{2,}/g, '');
  s = s.replace(/&nbsp;/g, ' ').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/&amp;/g, '&');
  const out = [];
  for (const line of s.split('\n')) {
    const h = /^(=+)\s*(.*?)\s*=+\s*$/.exec(line);
    if (h) {
      if (/^(legacy|references|notes|see also|external links|further reading|bibliography|works|selected works|publications|honou?rs|awards|memorials?|commemoration|in popular culture|cultural depictions|depictions|influence|reception|historiography|gallery|sources|citations|footnotes)\b/i.test(h[2])) {
        // Skip this section; a later top-level biographical section may still follow.
        out.push('\u0000SKIP' + h[1].length);
      } else out.push('\u0000SECTION' + h[1].length + ':' + h[2]);
      continue;
    }
    out.push(line);
  }
  const kept = [];
  let skip = 0;
  for (const line of out) {
    const m = /^\u0000(SKIP|SECTION)(\d+)/.exec(line);
    if (m) {
      const level = Number(m[2]);
      if (m[1] === 'SKIP') { if (!skip || level <= skip) skip = level; }
      else if (!skip || level <= skip) skip = 0;
      continue;
    }
    if (!skip) kept.push(line);
  }
  return kept.join('\n');
}

const plain = s => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b ?? a).replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1').replace(/\s+/g, ' ').trim();

export function yearsIn(text, birth, death) {
  const result = [];
  const re = /(?<![\w.])(\d{1,4})\s*(BCE|BC|CE|AD)?(?!\w)/gi;
  let m;
  while ((m = re.exec(text))) {
    const raw = m[1], suffix = (m[2] ?? '').toUpperCase();
    const before = text.slice(Math.max(0, m.index - 5), m.index);
    const ad = /\bAD\s*$/i.test(before);
    if (!suffix && !ad && raw.length < 3 && !(birth < 1000 && /\b(?:in|by|from|until|of|c\.)\s*$/i.test(before))) continue;
    if (!suffix && !ad && raw.length === 3 && birth > 1000) continue;
    // Ignore ages, distances and counts.
    const after = text.slice(m.index + m[0].length);
    if (/^\s*(?:years? old|miles|km|kilometres|kilometers|metres|meters|people|men|soldiers|%|books|days|months)\b/i.test(after)) continue;
    if (/\bage(?:d)?\s*$/i.test(text.slice(Math.max(0, m.index - 8), m.index))) continue;
    // "the 1911 Revolution" names an event; it does not date the journey.
    if (/\bthe\s+$/i.test(before) && /^\s+\p{L}/u.test(after) && !suffix) continue;
    let year = Number(raw);
    if (suffix === 'BC' || suffix === 'BCE') year = -year;
    else if (!suffix && !ad && death < 0) year = -year;
    else if (!suffix && !ad && birth < 0 && year >= -birth && year <= -birth + 200) {
      // Ambiguous era around the BCE/CE boundary: do not guess.
      if (year < birth || year > death) continue;
    }
    if (year === 0 || year < birth || year > death) continue;
    const context = text.slice(Math.max(0, m.index - 16), m.index);
    result.push({ year, index: m.index, approximate: /(?:c\.|ca\.|circa|about|around|approximately|possibly|probably)\s*$/i.test(context) });
  }
  return result;
}

const VERBS = "was visiting|was living in|was staying in|was in|moved(?: back| on)? to|travel(?:l)?ed to|journeyed to|returned to|arrived (?:in|at)|fled to|went to|came to|settled in|emigrated to|immigrated to|relocated to|sailed to|marched (?:to|on)|escaped to|retired to|left for|set off for|reached|visited|lived in|resided in|stayed in|remained in|studied (?:at|in)|worked in|taught (?:at|in)|was exiled to|were exiled to|was sent to|was imprisoned (?:in|at)|was transferred to|was taken to|enrolled (?:at|in)|entered|attended|was born (?:in|at)|died (?:in|at)";
const MOVE = new RegExp(String.raw`\b(` + VERBS + String.raw`)\s+(?:(?:the|city of|town of|island of|court of)\s+)*(?:\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]|([\p{Lu}][\p{L}\p{M}'’.-]*(?:\s+(?:(?:de|del|di|da)\s+)?[\p{Lu}][\p{L}\p{M}'’.-]*){0,3}))`, "giu");

function subjectKind(prefix, names) {
  // Examine the clause immediately before the verb.
  const clause = prefix.split(/[;:]|\.\s/).pop().trim();
  const tail = clause.replace(/\[\[[^\]]+\]\]/g, x => plain(x));
  const words = tail.split(/\s+/).filter(Boolean);
  const end = words.slice(-9).join(' ').replace(/[,()]/g, ' ').replace(/\s+/g, ' ').trim();
  const lower = end.toLowerCase();
  if (/\b(never|not|didn't|did not|would|could|might|planned to|wanted to|hoped to|intended to|refused to|failed to|tried to|unable to|before he could)\b[^.]*$/i.test(lower)) return 'reject';
  const cleaned = lower.replace(/\s+(?:then|later|also|soon|eventually|finally|subsequently|briefly|again|first|himself|herself|now|quickly|secretly|temporarily|permanently|had|has|have|already|afterwards|thereafter|recently|once|twice|possibly|probably|reportedly|allegedly)$/g, '');
  let subject = cleaned;
  for (let i = 0; i < 3; i++) subject = subject.replace(/\s+(?:then|later|also|soon|eventually|finally|subsequently|briefly|again|first|now|quickly|secretly|temporarily|permanently|had|has|already|afterwards|thereafter|recently|possibly|probably|reportedly|allegedly)$/g, '');
  if (/(?:^|\s)(?:he|she)$/.test(subject)) return 'direct';
  for (const n of names) {
    const x = n.toLowerCase();
    if (subject === x || subject.endsWith(' ' + x)) {
      // Possessive or another person's relationship should not match.
      return 'direct';
    }
  }
  if (/(?:^|\s)(?:his|her|the) family$/.test(subject)) return 'family';
  if (/(?:^|\s)(?:and|then|before|after which)$/.test(subject)) return 'continued';
  if (!subject || /^(?:in|by|during|after|from)?\s*[\d\s–-]*(?:bc|bce|ad|ce)?$/i.test(subject)) return 'fragment';
  return 'other';
}

const TITLES = /^(?:(?:President|Pope|King|Queen|Emperor|Empress|Prince|Princess|Lord|Lady|Sir|Dame|Saint|St\.?|Dr\.?|Mr\.?|Mrs\.?|Captain|General|Admiral|Colonel|Professor|Chairman|Father|Sultan|Tsar|Count|Duke)\s+)+/;
const OPENERS = /^(?:In|On|At|After|Before|During|From|When|While|By|As|Despite|Although|Following|Until|Since|With|For|Upon|Under|Around|About|Between|Throughout|Because|If|Though|Once)\b[^,]{0,120},\s*/;
const NOT_NAMES = /^(?:The|A|An|He|She|His|Her|They|Their|It|Its|This|That|These|Those|There|Here|Then|Later|Soon|Eventually|Finally|Both|Some|Many|Most|One|Two|Another|Other|However|Early|Late|In|On|At|After|Before|During|From|When|While|By|As|Despite|Although|Following|Until|Since|With|For|What|Who|Such|Only|Also|Yet|But|And|So|Not|No|To|Of|All|Upon|Under|Around|About|Between|Throughout|Because|If|Though|Once|January|February|March|April|May|June|July|August|September|October|November|December)$/;
// The person or thing a sentence opens with, or null if it opens another way.
export function leadingName(text) {
  const m = /^((?:\p{Lu}[\p{L}\p{M}'’.-]*)(?:\s+(?:(?:of|de|van|von|da|di|al|ibn|the)\s+)?\p{Lu}[\p{L}\p{M}'’.-]*){0,4})\s+(?=\p{Ll}|\()/u.exec(text.replace(OPENERS, '').replace(TITLES, ''));
  if (!m || NOT_NAMES.test(m[1].split(/\s+/)[0]) || /['’]s?$/.test(m[1])) return null;
  return m[1];
}

export function extractWikipedia(text, person, birth, death) {
  const cleaned = cleanWiki(text);
  const full = [...new Set([person.name, person.wikiTitle, person.label, ...(person.aliases ?? [])].filter(Boolean).map(n => n.replace(/\s*\([^)]*\)/g, '')))];
  const names = new Set(full);
  for (const n of full) {
    const parts = n.split(/\s+/);
    if (parts.length > 1) {
      names.add(parts[parts.length - 1]);
      if (parts[0].length > 3) names.add(parts[0]);
    }
  }
  const found = [];
  for (const paragraph of cleaned.split(/\n+/)) {
    if (!paragraph.trim() || /^\s*[|!*#]/.test(paragraph) && !paragraph.includes('[[')) continue;
    const sentences = paragraph.split(/(?<=[.!?])\s+(?=[A-Z\u00c0-\u024f\[(])/u);
    let othersParagraph = false;
    for (const sentence of sentences) {
      // "He" after a sentence about someone else, such as a son, is not this person.
      const subject = leadingName(plain(sentence));
      const aboutOther = othersParagraph;
      if (subject) othersParagraph = ![...names].some(n => n.toLowerCase() === subject.toLowerCase());
      if (sentence.length > 1400) continue;
      const textPlain = plain(sentence);
      MOVE.lastIndex = 0;
      let m;
      while ((m = MOVE.exec(sentence))) {
        const verb = m[1].toLowerCase();
        const unlinked = !m[2];
        let title = (m[2] ?? m[4] ?? '').trim();
        let matched = m[0];
        if (unlinked) {
          if (!/^\p{Lu}/u.test(title)) continue;
          const parts = title.split(/\s+/);
          const kept = [parts[0]];
          for (let i = 1; i < parts.length; i++) {
            if (/^(de|del|di|da)$/.test(parts[i]) && parts[i + 1] && /^\p{Lu}/u.test(parts[i + 1])) { kept.push(parts[i]); continue; }
            if (!/^\p{Lu}/u.test(parts[i]) || /^(In|On|At|And|The|From|With|Where|During)$/.test(parts[i])) break;
            kept.push(parts[i]);
          }
          title = kept.join(' ');
          title = title.replace(/\.+$/, '').replace(/['’]s$/, '');
          // The pattern can run on past the name, into the next clause.
          matched = m[0].slice(0, m[0].length - m[4].length + m[4].indexOf(kept[kept.length - 1], title.lastIndexOf(' ') + 1) + kept[kept.length - 1].length);
          MOVE.lastIndex = m.index + matched.length;
          if (/^(January|February|March|April|May|June|July|August|September|October|November|December|God|Christmas|Easter|Parliament|Congress|War|World|Europe)$/i.test(title)) continue;
        }
        if (!title) continue;
        if (/^(file|image|category|wikipedia|help|wikt):/i.test(title)) continue;
        // A journey interrupted in transit does not establish a visit.
        if (person.commanderBattles && /\b(?:while|whilst) in transit\b|\bnever (?:reached|arrived|visited)\b/i.test(textPlain)) continue;
        // An unlinked place often repeats an earlier, more specific link in the
        // same paragraph: [[Alexandria, Louisiana]] ... arrived at Alexandria.
        if (unlinked && person.commanderBattles) {
          const before = paragraph.slice(0, Math.max(0, paragraph.indexOf(sentence)) + m.index);
          const matches = new Set();
          for (const link of before.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g)) {
            const target = link[1].trim();
            const display = (link[2] ?? target.split(',')[0]).trim();
            if (norm(display) === norm(title) || norm(target.split(',')[0]) === norm(title)) matches.add(target);
          }
          if (matches.size === 1) title = [...matches][0];
        }
        const prefix = sentence.slice(0, m.index);
        let kind = subjectKind(prefix, [...names]);
        // Parenthetical remarks often describe another person.
        if (prefix.lastIndexOf('(') > prefix.lastIndexOf(')')) continue;
        const pronoun = plain(prefix).trim().toLowerCase().replace(/\s+(?:then|later|also|soon|eventually|finally|subsequently|briefly|again|first)$/g, '').split(/\s+/).pop();
        if ((person.gender === 'female' && pronoun === 'he') || (person.gender === 'male' && pronoun === 'she')) continue;
        if (kind === 'continued') {
          // Accept coordinated actions only if the sentence starts with this person.
          const start = plain(prefix).replace(/^(?:in|by|during|from)\s+[^,]+,\s*/i, '').toLowerCase();
          const own = /^(he|she)\b/.test(start) || [...names].some(n => start.startsWith(n.toLowerCase() + ' '));
          kind = own ? 'direct' : 'other';
        }
        if (kind === 'reject' || kind === 'other' || kind === 'fragment') continue;
        if (aboutOther && ![...names].some(n => new RegExp('(?<![\\p{L}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'iu').test(plain(prefix)))) continue;
        // Keep dates tied to the clause describing this journey.
        const beforeParts = prefix.split(/;|,\s+(?=(?:where|which|while|when|who|whose)\b)/i);
        const localPrefix = beforeParts[beforeParts.length - 1];
        const localSuffix = sentence.slice(m.index + matched.length)
          .split(/;|,\s+(?=(?:where|which|while|when|who|whose|whom|but|and then)\b)|\s+but\s+(?=(?:was|were|had)\b)|,?\s+and\s+(?=(?:then|later|in|on|by|from|during)\b)/i)[0];
        let ys = yearsIn(plain(localPrefix + matched + localSuffix), birth, death);
        if (!ys.length) {
          const leadingText = /^(?:(?:in|by|during|on|from|early in|late in)\s+)?[^,]{0,45},/i.exec(textPlain)?.[0] ?? '';
          ys = yearsIn(leadingText, birth, death);
        }
        // A relative expression such as "a year after ... in 336 BC" does not date the journey itself.
        const relative = /\b(?:a|an|one|two|three|four|five|several|few|many|\d+)\s+(?:years?|months?|days?|decades?)\s+(?:after|before|later|earlier)\b/i.test(plain(localPrefix + matched + localSuffix));
        let chosen = null;
        const unique = [...new Set(ys.map(y => y.year))];
        if (unique.length === 1) chosen = ys[0];
        else if (unique.length > 1) {
          const beforePlain = plain(prefix);
          const lead = /^(?:in|by|during|around|about|c\.)\s+(?:c\.\s*)?(?:\d{1,2}\s+\p{L}+\s+|\p{L}+\s+)?(?:\d{1,4})/iu.exec(beforePlain);
          const leading = lead ? yearsIn(lead[0], birth, death) : [];
          const suffix = plain(sentence.slice(m.index + matched.length)).split(/[;,]/)[0];
          const following = /^\s*(?:in|during|by|around|c\.)\s+[^]{0,30}/i.exec(suffix);
          const after = following ? yearsIn(following[0], birth, death) : [];
          if (after.length) chosen = after[0];
          else if (leading.length) chosen = leading[0];
          else if (/^from\b/i.test(beforePlain)) chosen = ys[0];
        }
        if (relative) chosen = null;
        // A pronoun can refer to someone else introduced earlier in the same sentence.
        const plainPrefix = plain(prefix);
        const usesPronoun = /\b(?:he|she)(?:\s+(?:then|later|also|soon|eventually|finally|subsequently|briefly|again|first|now|had|already))*$/i.test(plainPrefix.trim());
        const otherNames = (plainPrefix.match(/\b\p{Lu}[\p{L}'’-]+/gu) ?? [])
          .map(w => w.replace(/['’]s$/, ''))
          .filter(w => !/^(In|On|At|After|Before|During|From|When|While|By|The|He|She|His|Her|As|Despite|Although|Following|Early|Late|Later|Then|That|This|These|There|Here|January|February|March|April|May|June|July|August|September|October|November|December|Spring|Summer|Autumn|Winter|BC|BCE|AD|CE)$/.test(w))
          .filter(w => ![...names].some(n => n.toLowerCase().split(/\s+/).includes(w.toLowerCase())));
        const ambiguousPronoun = usesPronoun && otherNames.length > 0 &&
          /^\p{Lu}/u.test(plainPrefix.trim()) &&
          ![...names].some(n => plainPrefix.toLowerCase().startsWith(n.toLowerCase()));
        const uncertain = ambiguousPronoun || kind === 'family' || /\b(possibly|probably|perhaps|reportedly|allegedly|may have|might have|is said to|according to|legend|legendary|uncertain|disputed|believed to|speculative|claims?|tradition)\b/i.test(textPlain);
        let category = 'travel';
        if (verb.startsWith('was born')) category = 'birth';
        else if (verb.startsWith('died')) category = 'death';
        else if (/studied|enrolled|attended/.test(verb)) category = 'education';
        else if (/worked|taught/.test(verb)) category = 'work';
        else if (/lived|resided|settled|retired|stayed|remained/.test(verb)) category = 'home';
        found.push({
          title: title[0].toUpperCase() + title.slice(1), display: m[3] ?? title,
          year: chosen?.year ?? null, approximate: chosen?.approximate ?? false,
          uncertain, category, verb, unlinked, evidenceText: textPlain.slice(0, 500),
        });
      }
    }
  }
  return found;
}

// Wikipedia infoboxes can supply a missing birthplace or place of death.
export function extractInfobox(text) {
  const found = [];
  for (const line of String(text ?? '').split('\n')) {
    const m = /^\s*\|\s*(birth_place|death_place)\s*=\s*(.+)$/.exec(line);
    if (!m) continue;
    const content = m[2].replace(/<ref\b[^>]*\/\s*>/gi, '').replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '');
    const link = /\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/.exec(content);
    if (!link) continue;
    const category = m[1] === 'birth_place' ? 'birth' : 'death';
    found.push({ title: link[1][0].toUpperCase() + link[1].slice(1), display: link[2] ?? link[1], year: null,
      approximate: false, uncertain: /possibly|probably|uncertain|disputed|unknown/i.test(content),
      category, verb: category === 'birth' ? 'was born in' : 'died in', evidenceText: plain(content).slice(0, 300) });
  }
  return found;
}

// Famous people carry hundreds of kilobytes of unrelated claims. Keep only what
// the generator reads, so thousands of records fit in memory and in the cache.
const USED_PROPERTIES = ['P19','P20','P21','P31','P39','P69','P108','P131','P276','P551','P569','P570','P580','P582','P585','P607','P625','P793','P937','P1344','P2046','P2632','P4791'];
export function slimEntity(e) {
  if (!e) return null;
  return {
    id: e.id, lastrevid: e.lastrevid, labels: e.labels, descriptions: e.descriptions, aliases: e.aliases,
    ...(e.sitelinks?.enwiki ? { sitelinks: { enwiki: { title: e.sitelinks.enwiki.title } } } : {}),
    claims: Object.fromEntries(USED_PROPERTIES.filter(p => e.claims?.[p]).map(p => [p,
      e.claims[p].map(({ rank, mainsnak, qualifiers }) => ({ rank, mainsnak: { datavalue: mainsnak?.datavalue }, ...(qualifiers ? { qualifiers } : {}) }))])),
  };
}

export function createClient({ cacheDir = path.join(os.tmpdir(), 'chronos-life-trails-cache'), offline = false, refresh = false } = {}) {
  fs.mkdirSync(cacheDir, { recursive: true });
  // Pace each site separately. Wikipedia's shared limits are stricter.
  const last = new Map();
  const gap = { 'en.wikipedia.org': 2500 };
  async function api(host, params) {
    const body = new URLSearchParams({ format: 'json', formatversion: '2', ...params });
    const key = crypto.createHash('sha256').update(host + '?' + body.toString()).digest('hex');
    const file = path.join(cacheDir, key + '.json');
    if (!refresh && fs.existsSync(file)) {
      const cached = readJSON(file);
      if (offline || Date.now() - cached.at < 30 * 86400000) return cached.data;
    }
    if (offline) throw new Error('Offline cache miss for ' + host);
    let error;
    for (let attempt = 0; attempt < 12; attempt++) {
      const wait = (gap[host] ?? 400) - (Date.now() - (last.get(host) ?? 0));
      if (wait > 0) await sleep(wait);
      last.set(host, Date.now());
      try {
        const res = await fetch('https://' + host + '/w/api.php', {
          method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' },
          body, signal: AbortSignal.timeout(45000),
        });
        if (!res.ok) {
          const retry = Number(res.headers.get('retry-after'));
          const limited = new Error(host + ' HTTP ' + res.status);
          // Wait as long as the site asks before trying again.
          if (retry > 0) limited.wait = Math.min(retry, 120) * 1000 + 1500;
          throw limited;
        }
        const data = await res.json();
        if (data.error) throw new Error(host + ': ' + JSON.stringify(data.error));
        for (const [id, e] of Object.entries(data.entities ?? {})) {
          if (!('missing' in e)) data.entities[id] = { ...slimEntity(e), ...(e.redirects ? { redirects: e.redirects } : {}) };
        }
        fs.writeFileSync(file, JSON.stringify({ at: Date.now(), data }));
        return data;
      } catch (e) {
        error = e;
        if (attempt < 11) await sleep(e.wait ?? Math.min(60000, 1000 * 2 ** attempt));
      }
    }
    throw error;
  }
  const entities = new Map();
  const entityDir = path.join(cacheDir, 'entities');
  fs.mkdirSync(entityDir, { recursive: true });
  async function getEntities(ids) {
    const missing = [];
    for (const id of new Set(ids.filter(id => id && /^Q\d+$/.test(id) && !entities.has(id)))) {
      const file = path.join(entityDir, id + '.json');
      const cached = !refresh ? readJSON(file, null) : null;
      if (cached && (offline || Date.now() - cached.at < 30 * 86400000)) entities.set(id, cached.entity);
      else missing.push(id);
    }
    for (const batch of chunks(missing, 50)) {
      const d = await api('www.wikidata.org', { action: 'wbgetentities', ids: batch.join('|'), props: 'claims|labels|descriptions|aliases|sitelinks|info', languages: 'en|mul', sitefilter: 'enwiki' });
      for (const id of batch) {
        let e = d.entities?.[id];
        if (!e) e = Object.values(d.entities ?? {}).find(x => x.redirects?.from === id);
        const entity = e && !('missing' in e) ? slimEntity(e) : null;
        if (entity) remember(id, entity);
        else entities.set(id, null);
      }
    }
    return ids.map(id => entities.get(id) ?? null);
  }
  async function articles(titles) {
    const result = new Map();
    for (const batch of chunks([...new Set(titles.filter(Boolean))], 10)) {
      let cont = {};
      const pages = [], redirects = [], normalized = [];
      do {
        const d = await api('en.wikipedia.org', { action: 'query', titles: batch.join('|'), prop: 'revisions|pageprops', rvprop: 'ids|content', rvslots: 'main', redirects: '1', ppprop: 'wikibase_item|disambiguation', ...cont });
        pages.push(...(d.query?.pages ?? []));
        redirects.push(...(d.query?.redirects ?? []));
        normalized.push(...(d.query?.normalized ?? []));
        cont = d.continue ?? {};
      } while (Object.keys(cont).length);
      for (const title of batch) {
        let t = title;
        for (let i = 0; i < 5; i++) {
          const n = normalized.find(x => x.from === t)?.to ?? redirects.find(x => x.from === t)?.to;
          if (!n || n === t) break;
          t = n;
        }
        const p = pages.find(x => x.title === t && x.revisions?.length);
        if (p) result.set(title, { title: p.title, revid: p.revisions[0].revid, text: p.revisions[0].slots?.main?.content ?? '', qid: p.pageprops?.wikibase_item });
      }
    }
    return result;
  }
  // Most links use the article's own title, which Wikidata can match directly.
  // Wikipedia is asked only about the rest, such as redirects.
  const knownFile = path.join(cacheDir, 'titles.json');
  const known = new Map(refresh ? [] : readJSON(knownFile, []));
  const remember = (id, entity) => {
    entities.set(id, entity);
    fs.writeFileSync(path.join(entityDir, id + '.json'), JSON.stringify({ at: Date.now(), entity }));
  };
  async function linkTargets(titles) {
    const wanted = [...new Set(titles.filter(Boolean))];
    const canonical = t => t.replace(/_/g, ' ').replace(/#.*$/, '').trim();
    for (const batch of chunks(wanted.filter(t => !known.has(t)), 50)) {
      const names = [...new Set(batch.map(canonical))].filter(t => t && !t.includes('|'));
      if (!names.length) continue;
      const d = await api('www.wikidata.org', { action: 'wbgetentities', sites: 'enwiki', titles: names.join('|'), props: 'claims|labels|descriptions|aliases|sitelinks|info', languages: 'en|mul', sitefilter: 'enwiki' });
      const byTitle = new Map();
      for (const e of Object.values(d.entities ?? {})) {
        if (!e.id || 'missing' in e || !e.sitelinks?.enwiki) continue;
        remember(e.id, slimEntity(e));
        byTitle.set(e.sitelinks.enwiki.title, items(e, 'P31').includes('Q4167410') ? null : e.id);
      }
      for (const t of batch) if (byTitle.has(canonical(t))) known.set(t, byTitle.get(canonical(t)));
    }
    const result = new Map();
    for (const batch of chunks(wanted.filter(t => !known.has(t)), 50)) {
      const d = await api('en.wikipedia.org', { action: 'query', titles: batch.join('|'), prop: 'pageprops', ppprop: 'wikibase_item|disambiguation', redirects: '1' });
      for (const title of batch) {
        let t = title;
        for (let i = 0; i < 5; i++) {
          const n = d.query?.normalized?.find(x => x.from === t)?.to ?? d.query?.redirects?.find(x => x.from === t)?.to;
          if (!n || n === t) break;
          t = n;
        }
        const p = d.query?.pages?.find(x => x.title === t);
        known.set(title, p?.pageprops?.wikibase_item && !('disambiguation' in p.pageprops) ? p.pageprops.wikibase_item : null);
      }
      fs.writeFileSync(knownFile, JSON.stringify([...known]));
    }
    for (const t of wanted) if (known.get(t)) result.set(t, known.get(t));
    return result;
  }
  return { api, entities, getEntities, articles, linkTargets };
}

const BROAD = /\b(state|peninsula|archipelago|island group|country|continent|sovereign state|historical state|empire|kingdom|region|republic|province|civilisation|civilization|federation|dynasty|caliphate|sultanate|colony|nation|geographic area|geographical area|world region|historical territory|former state|subcontinent)\b/i;
const SCHOOL = /\b(universit|college|school|academ|seminar|institut|gymnasium|conservato|lyc|faculty|polytechnic|madras)/i;
const NOT_PLACE = /\b(human|person|writer|book|battle|war|concept|language|religion|political party|movement|painting|musical|film|poem|deity|family|ethnic group|people of)\b/i;

const AREA_UNITS = { Q712226: 1, Q232291: 2.589988, Q35852: .01, Q25343: 1e-6, Q81292: .004046856 };
function areaKm2(e) {
  const v = value(claims(e, 'P2046', true)[0]?.mainsnak);
  return v ? Math.abs(Number(v.amount)) * (AREA_UNITS[/Q\d+$/.exec(v.unit ?? '')?.[0]] ?? 0) : 0;
}

export function isBroad(e) {
  const d = e?.descriptions?.en?.value ?? '';
  // Classify the entity itself, not a country mentioned as its location.
  const head = d.split(/\b(?:in|of|on|at|near|within|from|between)\b|[,;(]/i)[0];
  if (/\b(city|town|village|municipality|capital|university|college|school|monastery|castle|building|hotel)\b/i.test(head)) return false;
  // Large islands, counties and districts are areas, not places someone stood.
  if (areaKm2(e) > 10000) return true;
  if (/\b(island|district)\b/i.test(head)) return false;
  return BROAD.test(head.replace(/\bcountry house\b/gi, 'house'));
}

function coordinate(e) {
  for (const c of claims(e, 'P625', true)) {
    const v = value(c.mainsnak);
    if (v && Number.isFinite(v.latitude) && Number.isFinite(v.longitude) && (!v.globe || v.globe.endsWith('/Q2'))) {
      return { lat: Number(v.latitude.toFixed(5)), lon: Number(v.longitude.toFixed(5)), precision: v.precision ?? null };
    }
  }
  return null;
}

function parentLocation(e) {
  return items(e, 'P276', true)[0] ?? items(e, 'P131', true)[0] ?? null;
}

// The modern state's formal name is wrong for most of history.
const placeName = e => e?.id === 'Q148' ? 'China' : label(e);

// Some houses and streets have no English name; use the place they are in instead.
const unnamed = e => label(e) === e.id;

export function resolveLocation(client, id) {
  for (let n = 0; n < 2 && client.entities.get(id) && unnamed(client.entities.get(id)); n++) id = parentLocation(client.entities.get(id));
  if (!client.entities.get(id) || unnamed(client.entities.get(id))) return null;
  let current = id;
  const seen = new Set();
  for (let depth = 0; current && depth < 3 && !seen.has(current); depth++) {
    seen.add(current);
    const e = client.entities.get(current);
    if (!e) return null;
    const c = coordinate(e);
    if (c) {
      const original = client.entities.get(id);
      return {
        ...c, qid: id, place: placeName(original), broad: isBroad(original) || (depth > 0 && isBroad(e)),
        ...(depth > 0 ? { coordinateVia: label(e), coordinateQid: current } : {}),
      };
    }
    current = parentLocation(e);
  }
  return null;
}

async function loadLocations(client, ids) {
  let pending = [...new Set(ids.filter(Boolean))];
  for (let depth = 0; depth < 3 && pending.length; depth++) {
    await client.getEntities(pending);
    pending = [...new Set(pending.map(id => client.entities.get(id)).filter(e => e && (!coordinate(e) || unnamed(e))).map(parentLocation).filter(Boolean))];
  }
}

const PROPERTY_NAMES = {
  P551: 'home', P69: 'education', P108: 'work', P937: 'work', P607: 'battle',
  P2632: 'detention', P39: 'work', P793: 'event', P1344: 'event',
};

function qualifierTime(c) {
  for (const p of ['P585', 'P580', 'P582']) {
    for (const s of c.qualifiers?.[p] ?? []) {
      const t = timeOf(s);
      if (t) return { ...t, endOnly: p === 'P582' };
    }
  }
  return null;
}

function qualifierLocation(c) {
  for (const p of ['P276', 'P291', 'P131']) {
    const id = item(c.qualifiers?.[p]?.[0]);
    if (id) return id;
  }
  return null;
}

function uncertainty(client, c) {
  const notes = [];
  for (const p of ['P1480', 'P5102', 'P1891']) {
    for (const s of c?.qualifiers?.[p] ?? []) {
      const id = item(s);
      const l = id ? label(client.entities.get(id)) : '';
      if (l && /circa|approx|probabl|possibl|presum|uncertain|disput|alleg|tradition|unknown|hypothes|conject|doubt|legend|estimat|question/i.test(l)) notes.push(l);
    }
  }
  return notes;
}

function pickTime(client, e, p, localYear) {
  const candidates = claims(e, p, true).map(c => ({ c, t: timeOf(c.mainsnak) })).filter(x => x.t);
  if (!candidates.length) return null;
  candidates.sort((a, b) => {
    const am = a.t.year === localYear ? 1 : 0, bm = b.t.year === localYear ? 1 : 0;
    return bm - am || b.t.precision - a.t.precision;
  });
  const { c, t } = candidates[0];
  const allYears = new Set(claims(e, p).map(x => timeOf(x.mainsnak)?.year).filter(y => y !== undefined));
  const notes = uncertainty(client, c);
  return {
    ...t, claim: c,
    approximate: t.precision < 9 || !!t.before || !!t.after || notes.length > 0 || allYears.size > 1,
    conflict: allYears.size > 1,
  };
}

// When Wikidata gives conflicting dates, prefer the recorded date that agrees
// with the person's Wikipedia infobox. Only applies to battle commanders.
function commanderTime(client, person, e, article, prop) {
  const chosen=pickTime(client,e,prop,prop==='P569'?person.startYear:person.endYear);
  if(!chosen?.conflict || !person.commanderBattles || !article) return chosen;
  const field=prop==='P569'?'birth_date':'death_date';
  const line=article.text.split('\n').find(l=>new RegExp('^\\s*\\|\\s*'+field+'\\s*=').test(l));
  if(!line) return chosen;
  const text=line.slice(line.indexOf('=')+1);
  const candidates=claims(e,prop).map(c=>({c,t:timeOf(c.mainsnak)})).filter(x=>x.t);
  const matching=candidates.filter(({t})=>{
    const years=[...text.matchAll(/(?<!\d)(\d{1,4})(?!\d)/g)].map(m=>Number(m[1]));
    const bce=/\b(?:BC|BCE)\b/i.test(text);
    return years.includes(Math.abs(t.year)) && (t.year<0)===bce;
  });
  const distinct=new Set(matching.map(x=>x.t.year));
  if(distinct.size!==1) return chosen;
  const {c,t}=matching[0];
  return {...t,claim:c,approximate:true,conflict:true};
}

function wdSource(e, p) {
  return {
    source: 'Wikidata · ' + label(e) + ' (' + p + ')',
    url: 'https://www.wikidata.org/w/index.php?title=' + e.id + (e.lastrevid ? '&oldid=' + e.lastrevid : ''),
  };
}
function wpSource(a) {
  return { source: 'Wikipedia · ' + a.title, url: 'https://en.wikipedia.org/w/index.php?title=' + encodeURIComponent(a.title.replace(/ /g, '_')) + '&oldid=' + a.revid };
}

function describe(category, name, verb) {
  switch (category) {
    case 'birth': return 'Born in ' + name;
    case 'death': return 'Died in ' + name;
    case 'home': return verb?.includes('settled') ? 'Settled in ' + name : 'Lived in ' + name;
    case 'education': return 'Studied at ' + name;
    case 'study': return 'Studied in ' + name;
    case 'work': return 'Place of work: ' + name;
    case 'battle': return 'Recorded as taking part in ' + name;
    case 'detention': return 'Detained in ' + name;
    case 'event': return 'Recorded event: ' + name;
    default:
      if (verb === 'attended') return 'Attended ' + name;
      if (verb?.startsWith('returned')) return 'Returned to ' + name;
      if (verb?.startsWith('fled') || verb?.startsWith('escaped')) return 'Fled to ' + name;
      if (verb?.includes('exiled')) return 'Exiled to ' + name;
      if (verb === 'visited') return 'Visited ' + name;
      return 'Travelled to ' + name;
  }
}

const samePlace = (a, b) => a && b && (a.placeQid && a.placeQid === b.placeQid || distanceKm(a, b) < 2);

export function classify(birth, others) {
  if (!birth) return { status: 'insufficient', reason: 'Birthplace is missing or could not be mapped.' };
  const mapped = others.filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lon));
  const specific = mapped.filter(s => !s.broad);
  const far = specific.filter(s => distanceKm(birth, s) > THRESHOLD_KM);
  const confirmed = far.filter(s => s.evidence !== 'Theory');
  const max = specific.length ? Math.max(...specific.map(s => distanceKm(birth, s))) : 0;
  if (birth.broad) return { status: 'insufficient', reason: 'Birthplace is recorded only as a broad area.', maxDistanceKm: Math.round(max) };
  if (confirmed.length) return { status: 'travelled', maxDistanceKm: Math.round(max) };
  if (far.length) return { status: 'insufficient', reason: 'Only uncertain places suggest travel beyond 100 miles.', maxDistanceKm: Math.round(max) };
  if (!specific.length) return { status: 'insufficient', reason: 'No other specific location could be mapped.' };
  if (mapped.some(s => s.broad && distanceKm(birth, s) > THRESHOLD_KM)) return { status: 'insufficient', reason: 'Only broad areas suggest travel beyond 100 miles.', maxDistanceKm: Math.round(max) };
  return { status: 'within', maxDistanceKm: Math.round(max), reason: 'No recorded specific place is more than 100 miles from the birthplace; this does not prove the person never travelled further.' };
}

function publicStop(s) {
  const notes = [...new Set(s.notes ?? [])];
  let text = s.text;
  if (s.dateUnknown) notes.push('date unknown; shown only as an additional recorded place');
  const out = {
    year: s.year, lat: s.lat, lon: s.lon, place: s.place,
    label: (text + (notes.length ? ' (' + notes.join('; ') + ')' : '')).replace(/\.+$/, '') + '.',
    evidence: s.evidence ?? 'Fact', source: s.source, url: s.url,
  };
  if (s.approximate || s.dateUnknown) out.approximate = true;
  if (s.dateUnknown) out.dateUnknown = true;
  if (s.category) out.category = s.category;
  if (s.placeQid) out.placeQid = s.placeQid;
  if (s.additionalSources?.length) out.additionalSources = s.additionalSources;
  return out;
}

export function buildTrail(person, e, article, wikiCandidates, client) {
  const name = person.wikiTitle || label(e) || person.name;
  const base = { id: person.id, name, wikidataId: e?.id ?? person.wikidataId ?? null };
  if (!e) return { ...base, status: 'insufficient', reason: 'No Wikidata record was found.' };
  if (!items(e, 'P31').includes('Q5') || person.attestation === 'legendary') return { ...base, status: 'skipped', reason: 'Not recorded as a historical human.' };
  const deaths = claims(e, 'P570');
  if (!deaths.length) return { ...base, status: 'skipped', reason: 'No recorded death; skipped because only people with a confirmed death are included.' };

  const birthTime = commanderTime(client, person, e, article, 'P569');
  const deathTime = commanderTime(client, person, e, article, 'P570');
  if (!birthTime || !deathTime) return { ...base, status: 'insufficient', reason: 'Birth or death year is missing from Wikidata.' };
  const birth = birthTime.year, death = deathTime.year;
  // A false report of a death can sit on Wikidata for a while. Wait for the record to settle.
  if (death > new Date().getUTCFullYear() - 2) return { ...base, status: 'skipped', reason: 'The recorded death is too recent.' };
  if (birth > death || death - birth > 115) return { ...base, status: 'insufficient', reason: 'Birth and death years are inconsistent.' };

  const omitted = [];
  const make = (loc, category, time, source, extra = {}) => {
    const notes = [...(extra.notes ?? [])];
    let evidence = extra.uncertain ? 'Theory' : 'Fact';
    if (loc.broad) { evidence = 'Theory'; notes.push('the source names a broad area, so the marker is only representative'); }
    if (loc.coordinateVia) notes.push('marker uses the location of ' + loc.coordinateVia);
    if (extra.uncertain && !notes.length) notes.push('this visit or location is uncertain');
    return {
      year: time?.year ?? null, lat: loc.lat, lon: loc.lon, place: loc.place, placeQid: loc.qid,
      text: extra.text ?? describe(category, loc.place, extra.verb), category, evidence, ...source,
      approximate: !time || !!time.approximate || (time.precision !== undefined && time.precision < 9),
      broad: loc.broad, notes,
    };
  };

  function endpoint(p, category, time) {
    const cs = claims(e, p, true).filter(c => item(c.mainsnak));
    const options = cs.map(c => ({ c, loc: resolveLocation(client, item(c.mainsnak)) })).filter(x => x.loc);
    options.sort((a,b) => Number(a.loc.broad)-Number(b.loc.broad));
    if (options.length && person.commanderBattles && options[0].loc.broad && article) {
      const w = wikiCandidates.find(x => x.category===category && x.loc && !x.loc.broad);
      if (w) return make(w.loc,category,time,wpSource(article),{
        uncertain:w.uncertain,
        notes:['location from Wikipedia',...(time.approximate?['date is approximate']:[])]
      });
    }
    if (options.length) {
      const { c, loc } = options[0];
      const u = uncertainty(client,c);
      const distinct = options.filter((o,i) => i && distanceKm(o.loc,loc)>25);
      const notes = [];
      if (u.length) notes.push('location recorded as ' + u.join(', '));
      if (distinct.length) notes.push('Wikidata records more than one possible place');
      if (time.approximate) notes.push(time.conflict ? 'sources differ on the date' : 'date is approximate');
      return make(loc,category,time,wdSource(e,p),{ uncertain:u.length>0 || distinct.length>0, notes });
    }
    const w = wikiCandidates.find(x => x.category===category && x.loc);
    if (w && article) return make(w.loc,category,time,wpSource(article),{ uncertain:w.uncertain, notes:time.approximate?['date is approximate']:[] });
    return null;
  }

  const start = endpoint('P19','birth',birthTime);
  const end = endpoint('P20','death',deathTime);
  const middle = [];
  for (const [p, category] of Object.entries(PROPERTY_NAMES)) {
    for (const c of claims(e,p)) {
      const target = item(c.mainsnak);
      if (!target) continue;
      const t = client.entities.get(target);
      if (!t) continue;
      let locId = qualifierLocation(c);
      // An administrative qualifier is usually broader than the recorded place itself.
      if (locId && !item(c.qualifiers?.P276?.[0]) && resolveLocation(client,target)) locId = target;
      // An office or a significant event says nothing about where the person was,
      // unless the statement itself records a location.
      if (!locId && ['P39','P793','P1344'].includes(p)) continue;
      if (category === 'event' && /\b(funeral|burial|death|assassination|execution|exhumation|exhibition|will|uprising|revolution|war)\b/i.test(label(t))) continue;
      // Work locations at museums are usually exhibitions of the work.
      if (p === 'P937' && /\b(museum|gallery|exhibition)\b/i.test(t.descriptions?.en?.value + ' ' + label(t))) continue;
      if (!locId) locId = target;
      const loc = resolveLocation(client,locId);
      let time = qualifierTime(c);
      if (category === 'battle') {
        const eventTimes = ['P585','P580','P582'].flatMap(k => claims(t,k,true).map(x => timeOf(x.mainsnak))).filter(Boolean);
        if (!time) {
          const usable = eventTimes.find(x => x.year>=birth && x.year<=death);
          if (usable) time=usable;
        } else if (eventTimes.length && !eventTimes.some(x => Math.abs(x.year-time.year)<=1)) {
          omitted.push({ place:label(t), property:p, reason:'Recorded date does not match the date of the battle.' });
          continue;
        }
        // Wars and long campaigns do not identify a single place visited by the person.
        const desc = t.descriptions?.en?.value ?? '';
        if (/\b(wars?|conflicts?|campaigns?|revolutions?|revolts?|rebellions?|crusades?|invasions?|conquests?|cris[ie]s|occupations?|uprisings?|offensives?|operations?|guerrillas?|coups?|putsch)\b/i.test(desc + ' ' + label(t)) && !/\b(battle|siege)\b/i.test(label(t))) {
          omitted.push({ place:label(t), property:p, reason:'Broad conflict does not identify a specific personal visit.' });
          continue;
        }
      }
      if (!loc) {
        omitted.push({ place:label(t), property:p, reason:'No coordinates found.' });
        continue;
      }
      if (category === 'battle' && loc.broad && loc.coordinateVia) {
        omitted.push({ place:label(t), property:p, reason:'Only a broad area is recorded for this battle.' });
        continue;
      }
      if (time && (time.year < birth || time.year > death)) {
        omitted.push({ place:loc.place, property:p, reason:'Recorded date is outside the recorded lifetime.' });
        continue;
      }
      const u=uncertainty(client,c);
      const notes=[];
      if(u.length) notes.push('recorded as '+u.join(', '));
      if(time?.endOnly) notes.push('date is the recorded end of this period');
      if(time && time.precision<9) notes.push('date is approximate');
      const textName = category==='battle' || category==='event' ? label(t) : loc.place;
      const s=make(loc,category,time,c.commanderSource??wdSource(e,p),{ uncertain:u.length>0, notes, text:describe(category,textName) });
      // Institutional employment can be remote or honorary; retain the association but flag it.
      if(p==='P108') {
        s.evidence='Theory';
        s.notes.push('employer location; personal presence there is not separately confirmed');
      }
      middle.push(s);
    }
  }

  const wikiPlaces = wikiCandidates.filter(w => w.loc && w.category!=='birth' && w.category!=='death');
  for (const w of wikiPlaces) {
    const candidate=make(w.loc,w.category,w.year===null?null:{year:w.year,approximate:w.approximate},wpSource(article),{uncertain:w.uncertain,verb:w.verb});
    candidate.excerpt=w.evidenceText;
    const matches=middle.filter(s => samePlace(s,candidate));
    const exact=matches.find(s => s.year===candidate.year);
    if(exact) continue;
    // Prefer a nearby dated Wikidata statement for the same place over a conflicting extracted date.
    if(candidate.year!==null && matches.some(s => s.source.startsWith('Wikidata') && s.year!==null && Math.abs(s.year-candidate.year)<=2)) continue;
    const undated=matches.find(s => s.year===null);
    if(undated && candidate.year!==null) {
      Object.assign(undated,candidate);
      continue;
    }
    // Without a date or a definite visit there is too little to show.
    if(candidate.year===null && candidate.evidence==='Theory') continue;
    if(candidate.year===null && (matches.length || samePlace(start,candidate) || samePlace(end,candidate))) continue;
    // A matching place in the same year is already represented.
    if(matches.some(s => s.year!==null && candidate.year!==null && Math.abs(s.year-candidate.year)<=0)) continue;
    candidate.excerpt=w.evidenceText;
    middle.push(candidate);
  }

  const allOthers=[...middle,...(end?[end]:[])];
  const classification=classify(start,allOthers);
  const result={...base,...classification,birth,death,sources:{wikidata:wdSource(e,'person').url,...(article?{wikipedia:wpSource(article).url}:{})}};
  if(omitted.length) result.omitted=omitted;
  if(classification.status!=='travelled') {
    result.recordedPlaces=[start,...allOthers].filter(Boolean).map(s=>({place:s.place,year:s.year,url:s.url}));
    return result;
  }
  if(!end) return {...result,status:'insufficient',reason:'Travel beyond 100 miles is recorded, but the place of death is missing or could not be mapped.'};

  // Undated places remain sourced and visible, but are not inserted into a false chronology.
  const dated=middle.filter(s=>s.year!==null).map((s,i)=>({...s,order:i}));
  dated.sort((a,b)=>a.year-b.year || a.order-b.order);
  const undated=[];
  for(const s of middle.filter(s=>s.year===null)) {
    if([start,end,...dated,...undated].some(x=>samePlace(x,s))) continue;
    undated.push(s);
  }

  const stops=[];
  for(const s of [start,...dated,end]) {
    const prev=stops[stops.length-1];
    if(prev && prev.lat===s.lat && prev.lon===s.lon) {
      // Keep the required birth and death endpoints. Merge only intermediate repeats.
      if(s!==end && prev!==start) continue;
      if(s===end) {
        // Preserve both endpoints by combining the preceding intermediate stop into death.
        if(prev!==start) {
          stops.pop();
          const merged={...s,additionalSources:[...(s.additionalSources??[])]};
          if(prev.url!==s.url) merged.additionalSources.push({source:prev.source,url:prev.url});
          stops.push(merged);
          continue;
        }
      }
    }
    stops.push(s);
  }
  // Undated places are displayed separately, without assigning them a position in time.
  // Remove adjacent duplicate coordinates while retaining birth and death.
  for(let i=stops.length-1;i>0;i--) {
    if(stops[i].lat===stops[i-1].lat && stops[i].lon===stops[i-1].lon) {
      if(i<stops.length-1) stops.splice(i,1);
    }
  }
  if(stops.length<2) return {...result,status:'insufficient',reason:'Fewer than two mappable stops.'};

  const output=stops.map(publicStop);
  const additional=undated.map(s=>({
    place:s.place,lat:s.lat,lon:s.lon,label:s.text+' ('+[...new Set([...(s.notes??[]),'date unknown'])].join('; ')+').',
    evidence:s.evidence,source:s.source,url:s.url,category:s.category,placeQid:s.placeQid,
  }));
  return {
    ...result,status:'created',
    trail:{name,start:birth,end:death},
    stops:output,additionalPlaces:additional,
    wikipediaEvidence:middle.filter(s=>s.excerpt).map(s=>({place:s.place,year:s.year,excerpt:s.excerpt,url:s.url})),
  };
}

export function existingMatcher(catalog, generated, events, core) {
  const byId=new Map(events.map(e=>[e.id,e]));
  const ids=new Set(), qids=new Set(), names=new Set();
  for(const [id,p] of [...Object.entries(catalog),...Object.entries(generated)]) {
    ids.add(id);
    if(/^q\d+$/i.test(id)) qids.add(id.toUpperCase());
    if(p.wikidataId) qids.add(p.wikidataId.toUpperCase());
    const e=byId.get(id);
    if(e?.wikidataId) qids.add(e.wikidataId.toUpperCase());
    if(core?.qid?.[id]) qids.add(String(core.qid[id]).toUpperCase());
    if(p.name) names.add(norm(p.name));
    if(e?.wikiTitle) names.add(norm(e.wikiTitle));
  }
  return p => ids.has(p.id) || (p.wikidataId && qids.has(p.wikidataId.toUpperCase())) ||
    (core?.qid?.[p.id] && qids.has(String(core.qid[p.id]).toUpperCase())) ||
    names.has(norm(p.name)) || (p.wikiTitle && names.has(norm(p.wikiTitle)));
}

function parseArgs(argv) {
  const o={};
  for(let i=0;i<argv.length;i++){
    const a=argv[i];
    if(!a.startsWith('--')) throw new Error('Unexpected argument: '+a);
    const [k,v]=a.slice(2).split('=');
    if(['offline','refresh','write','all','unprocessed','battles','help'].includes(k)) o[k]=true;
    else {
      const val=v??argv[++i];
      if(val===undefined) throw new Error('Missing value for --'+k);
      o[k]=val;
    }
  }
  return o;
}

// Fetched by the browser only when the person picker is used, never bundled.
export const TRAIL_INDEX='public/data/life-trails-index.json';
export function readTrailIndex(file) {
  const {people}=readJSON(file,{people:[]});
  return Object.fromEntries(people.map(([id,name,start,end,wikidataId])=>[id,{name,start,end,wikidataId:wikidataId??id.toUpperCase()}]));
}
export function trailIndexText(generated) {
  const people=Object.entries(generated).sort(([a,x],[b,y])=>x.start-y.start||x.name.localeCompare(y.name,'en')||a.localeCompare(b))
    // The Wikidata ID is stored only when it differs from the trail ID.
    .map(([id,p])=>[id,p.name,p.start,p.end,...(p.wikidataId&&p.wikidataId!==id.toUpperCase()?[p.wikidataId]:[])]);
  return '{"version":1,"fields":["id","name","start","end","wikidataId"],"people":'+rows(people)+'}\n';
}

// Commanders named in the battle catalogue, including people absent from the
// imported events. Only individual historical humans survive the later checks.
async function battleCommanders(client, root, people, core) {
  const battles=readJSON(path.join(root,'public/data/battles.json'),{battles:[]}).battles;
  const wikiTitle=b=>{
    const link=(b.links??[]).find(l=>/^https:\/\/en\.wikipedia\.org\/wiki\//.test(l.url));
    return link?decodeURIComponent(link.url.split('/wiki/')[1].split('#')[0]).replace(/_/g,' '):null;
  };
  const commanders=battles.flatMap(b=>(b.commanders??[]).map(c=>({b,c})));
  const links=await client.linkTargets([...new Set(commanders.flatMap(({b,c})=>[c.wiki||c.name,wikiTitle(b)]).filter(Boolean))]);
  const battleIds=new Map();
  for(const b of battles) {
    const wd=(b.links??[]).map(l=>/^https:\/\/www\.wikidata\.org\/(?:wiki|entity)\/(Q\d+)$/.exec(l.url)?.[1]).find(Boolean);
    const id=links.get(wikiTitle(b))??wd;
    if(id) battleIds.set(b.id,id);
  }
  await client.getEntities([...new Set([...commanders.map(({c})=>links.get(c.wiki||c.name)),...battleIds.values()].filter(Boolean))]);
  const byQid=new Map();
  for(const p of people) {
    const q=p.wikidataId??core.qid?.[p.id]??(/^q\d+$/.test(p.id)?p.id.toUpperCase():null);
    if(q&&!byQid.has(q)) byQid.set(q,p);
  }
  const selected=new Map();
  for(const {b,c} of commanders) {
    const q=links.get(c.wiki||c.name);
    const e=q&&client.entities.get(q);
    if(!e||!items(e,'P31').includes('Q5')) continue;
    if(!selected.has(e.id)) {
      const existing=byQid.get(e.id);
      const title=e.sitelinks?.enwiki?.title??c.wiki??c.name;
      selected.set(e.id,{...(existing??{id:e.id.toLowerCase(),name:c.name,wikiTitle:title,category:'person'}),wikidataId:e.id,commanderBattles:[]});
    }
    const battle=battleIds.get(b.id);
    if(battle) selected.get(e.id).commanderBattles.push({id:battle,year:b.year,title:wikiTitle(b),name:b.name});
  }
  return [...selected.values()].sort((a,b)=>b.commanderBattles.length-a.commanderBattles.length||(b.notability??0)-(a.notability??0));
}

export async function run(options, root=ROOT) {
  const events=readJSON(path.join(root,'public/data/imported/events.json')).events;
  const core=readJSON(path.join(root,'public/data/core-index.json'),{});
  const catalog=readJSON(path.join(root,'src/data/trails.json'),{});
  const indexPath=path.join(root,TRAIL_INDEX);
  const generated=readTrailIndex(indexPath);
  const reportPath=path.resolve(root,options.report??'scripts/data/life-trails-report.json');
  const savedReport=readJSON(reportPath,{people:[]});
  const previous={people:[...(savedReport.people??[]),...(savedReport.insufficient??[])]};
  const people=events.filter(e=>e.category==='person');
  const byId=new Map(people.map(p=>[p.id,p]));
  const client=createClient({cacheDir:options.cache?path.resolve(options.cache):undefined,offline:!!options.offline,refresh:!!options.refresh});
  let selected;
  if(options.battles) {
    selected=await battleCommanders(client,root,people,core);
    if(options.ids) {
      const wanted=new Set(options.ids.split(',').map(x=>x.trim().toLowerCase()));
      selected=selected.filter(p=>wanted.has(p.id.toLowerCase())||wanted.has(p.wikidataId.toLowerCase()));
    }
  } else if(options.sample) {
    const sample=readJSON(path.resolve(root,options.sample));
    if(!sample) throw new Error('Sample file not found: '+options.sample);
    selected=(sample.people??sample).map(p=>{
      const id=typeof p==='string'?p:p.id;
      if(!byId.has(id)) throw new Error('Person not found: '+id);
      return byId.get(id);
    });
  } else if(options.ids) {
    selected=options.ids.split(',').map(id=>{
      if(!byId.has(id.trim())) throw new Error('Person not found: '+id);
      return byId.get(id.trim());
    });
  } else if(options.all||options.unprocessed) selected=people;
  else throw new Error('Choose --sample FILE, --ids ID,ID, --all, --unprocessed or --battles. Add --write to save results.');

  const exists=existingMatcher(catalog,generated,events,core);
  if(options.unprocessed) {
    const done=new Set(previous.people.filter(p=>p.status!=='error').map(p=>p.id));
    selected=selected.filter(p=>!done.has(p.id)&&!exists(p));
  }
  // Best known first, so a bounded wave covers the people visitors look for.
  if(options.order==='notability') selected=[...selected].sort((a,b)=>(b.notability??0)-(a.notability??0)||a.id.localeCompare(b.id));
  else if(options.order!==undefined) throw new Error('Unknown --order. Use notability.');
  const target=options.target===undefined?Infinity:Number(options.target);
  if(!(target>=1)) throw new Error('Invalid target.');
  const minStops=Number(options['min-stops']??2);
  if(!Number.isInteger(minStops)||minStops<2) throw new Error('Invalid min-stops.');
  const offset=Number(options.offset??0);
  const limit=options.limit===undefined?(options.all||options.unprocessed?50:selected.length):Number(options.limit);
  if(!Number.isInteger(offset)||offset<0||!Number.isInteger(limit)||limit<1) throw new Error('Invalid offset or limit.');
  selected=[...new Map(selected.map(p=>[p.id,p])).values()].slice(offset,offset+limit);

  const results=[];
  const coreIds=new Set(core.id??[]);
  const coreByQid=new Map();
  for(let i=0;i<(core.id??[]).length;i++) {
    const id=core.id[i];
    const q=core.qid?.[id]??(/^q\d+$/.test(id)?id.toUpperCase():null);
    if(q && core.category?.[i]==='person' && !coreByQid.has(q)) coreByQid.set(q,id);
  }

  let handled=0;
  for(const batch of chunks(selected,options.target===undefined?50:Math.min(50,Math.max(10,target)))) {
    if(results.filter(x=>x.status==='created').length>=target) break;
    handled+=batch.length;
    const active=[];
    for(const p of batch) {
      if(exists(p)) {results.push({id:p.id,name:p.wikiTitle||p.name,status:'skipped',reason:'An existing trail was preserved.'});continue;}
      if(p.attestation==='legendary') {results.push({id:p.id,name:p.wikiTitle||p.name,status:'skipped',reason:'Legendary figure.'});continue;}
      active.push(p);
    }
    if(!active.length) continue;
    try {
      const qidOf=p=>p.wikidataId??core.qid?.[p.id]??(/^q\d+$/.test(p.id)?p.id.toUpperCase():null);
      await client.getEntities(active.map(qidOf).filter(Boolean));
      const missingLinks=active.filter(p=>!qidOf(p)&&p.wikiTitle);
      if(missingLinks.length) {
        const links=await client.linkTargets(missingLinks.map(p=>p.wikiTitle));
        await client.getEntities([...links.values()]);
        for(const p of missingLinks) p.resolvedQid=links.get(p.wikiTitle);
      }
      const records=[];
      for(const original of active) {
        const q=qidOf(original)??original.resolvedQid;
        const e=client.entities.get(q);
        const p={...original,wikidataId:e?.id??q};
        if(exists(p)){results.push({id:p.id,name:p.wikiTitle||p.name,status:'skipped',reason:'An existing trail was preserved.'});continue;}
        if(e && (!items(e,'P31').includes('Q5') || !claims(e,'P570').length)) {
          results.push({id:p.id,name:p.wikiTitle||p.name,status:'skipped',reason:!items(e,'P31').includes('Q5')?'Not recorded as a historical human.':'No recorded death; skipped because only people with a confirmed death are included.'});
          continue;
        }
        records.push({p,e});
      }
      const articles=await client.articles(records.map(({p,e})=>e?.sitelinks?.enwiki?.title??p.wikiTitle).filter(Boolean));
      // Add a catalogued battle only when Wikidata or the person's own Wikipedia
      // article confirms the connection. Existing trails are never regenerated.
      for(const r of records) {
        if(!r.e||!r.p.commanderBattles) continue;
        const article=articles.get(r.e.sitelinks?.enwiki?.title??r.p.wikiTitle);
        const text=article&&(!article.qid||article.qid===r.e.id)?norm(article.text):'';
        const known=new Set(items(r.e,'P607'));
        const added=[];
        for(const battle of r.p.commanderBattles) {
          if(known.has(battle.id)) continue;
          const t=client.entities.get(battle.id);
          if(!t) continue;
          const wikidata=items(t,'P4791').includes(r.e.id);
          const mentioned=[battle.title,battle.name,t.sitelinks?.enwiki?.title,label(t)].filter(Boolean).some(n=>text.includes(norm(n)));
          if(!wikidata&&!mentioned) continue;
          known.add(battle.id);
          added.push({rank:'normal',mainsnak:{datavalue:{value:{id:battle.id}}},
            commanderSource:wikidata?wdSource(t,'P4791'):wpSource(article)});
        }
        if(added.length) r.e={...r.e,claims:{...r.e.claims,P607:[...(r.e.claims.P607??[]),...added]}};
      }
      const related=[];
      for(const {p,e} of records) {
        if(!e) continue;
        for(const prop of ['P19','P20',...Object.keys(PROPERTY_NAMES)]) {
          for(const c of claims(e,prop)) {
            related.push(item(c.mainsnak),qualifierLocation(c));
            for(const q of ['P1480','P5102','P1891']) for(const s of c.qualifiers?.[q]??[]) related.push(item(s));
          }
        }
        for(const prop of ['P569','P570']) for(const c of claims(e,prop)) for(const q of ['P1480','P5102','P1891']) for(const s of c.qualifiers?.[q]??[]) related.push(item(s));
      }
      await client.getEntities(related.filter(Boolean));
      const locationIds=[];
      for(const {e} of records) if(e) for(const prop of ['P19','P20',...Object.keys(PROPERTY_NAMES)]) for(const c of claims(e,prop)) {
        const target=item(c.mainsnak);
        if(['P19','P20'].includes(prop) && target) locationIds.push(target);
        const override=qualifierLocation(c);
        if(override) locationIds.push(override);
        else if(['P793','P1344'].includes(prop)) locationIds.push(...items(client.entities.get(target),'P276',true).slice(0,1));
        else if(prop!=='P39' && target) locationIds.push(target);
      }
      for(const r of records) {
        const {p,e}=r;
        const title=e?.sitelinks?.enwiki?.title??p.wikiTitle;
        r.article=articles.get(title);
        if(r.article?.qid && e && r.article.qid!==e.id && r.article.qid!==p.wikidataId) r.article=null;
        const b=e&&commanderTime(client,p,e,r.article,'P569'), d=e&&commanderTime(client,p,e,r.article,'P570');
        const sex=e?items(e,'P21'):[];
        const gender=sex.includes('Q6581072')?'female':sex.includes('Q6581097')?'male':undefined;
        r.wiki=r.article&&b&&d?[...extractInfobox(r.article.text),...extractWikipedia(r.article.text,{...p,gender,label:label(e),aliases:(e.aliases?.en??[]).map(a=>a.value).filter(a=>a.length>3&&a.length<40)},b.year,d.year)]:[];
      }
      const targets=await client.linkTargets(records.flatMap(r=>r.wiki.map(w=>w.title)));
      await loadLocations(client,[...locationIds,...targets.values()]);
      for(const {p,e,article,wiki} of records) {
        for(const w of wiki) {
          const q=targets.get(w.title);
          const target=client.entities.get(q);
          if(!target) continue;
          const desc=target.descriptions?.en?.value??'';
          if(items(target,'P31').includes('Q5') || (!coordinate(target)&&NOT_PLACE.test(desc))) continue;
          const what=desc+' '+label(target);
          const event=/\b(battles?|wars?|front|campaign|offensive|siege|election|convention|conference|congress|summit|funeral|council|games|olympics|festival|exhibition|exposition|treaty|party)\b/i.test(desc.split(/\b(?:in|of|on|at|near|within|from|between)\b|[,;(]/i)[0]+' '+label(target)) && !/\b(city|town|village|building|museum|hall|centre|center)\b/i.test(desc);
          if(event && w.verb!=='attended') continue;
          if(w.verb==='attended' && !event && !SCHOOL.test(what)) continue;
          if(w.category==='education' && !SCHOOL.test(what)) w.category=w.verb.startsWith('studied')?'study':'travel';
          if(w.unlinked) {
            // Accept unlinked names only when they resolve directly to a geographic place.
            if(!coordinate(target) || !/\b(city|town|village|capital|municipality|island|country|region|province|university|college|school|monastery|castle|settlement|commune|port|district|borough|state|empire|kingdom)\b/i.test(desc)) continue;
          }
          w.loc=resolveLocation(client,q);
        }
        let r=buildTrail(p,e,article,wiki,client);
        if(r.status==='created' && r.stops.length<minStops) {
          const {stops,additionalPlaces,trail,...rest}=r;
          r={...rest,status:'insufficient',reason:'Fewer than '+minStops+' dated places.'};
        }
        if(r.status==='created') {
          r.id=coreIds.has(p.id)?p.id:(coreByQid.get(p.wikidataId)??p.wikidataId.toLowerCase());
          if(!/^[a-zA-Z0-9_-]+$/.test(r.id)) throw new Error('Unsafe trail ID: '+r.id);
        }
        results.push(r);
      }
    } catch(err) {
      // Do not classify a network failure as insufficient historical information.
      const done=new Set(results.map(r=>r.id));
      for(const p of active) if(!done.has(p.id)) results.push({id:p.id,name:p.wikiTitle||p.name,status:'error',reason:String(err.message??err)});
    }
    console.error('Processed '+handled+' / '+selected.length+', '+results.filter(x=>x.status==='created').length+' trails');
  }

  const counts={selected:results.length,created:0,within:0,insufficient:0,skipped:0,error:0};
  for(const r of results) counts[r.status]++;
  const usedNames=new Set([...Object.values(catalog),...Object.values(generated)].map(p=>norm(p.name)));
  for(const r of results) if(r.status==='created') {
    if(generated[r.id]||catalog[r.id]||usedNames.has(norm(r.name))) {
      r.status='skipped';r.reason='A duplicate trail was preserved.';counts.created--;counts.skipped++;
      delete r.stops;continue;
    }
    usedNames.add(norm(r.name));
    r.trail={...r.trail,wikidataId:r.wikidataId};
    if(options.write) {
      const file=path.join(root,'public/data/life-trails',r.id+'.json');
      if(fs.existsSync(file)) throw new Error('Refusing to overwrite '+file);
      writeText(file,'{"stops":'+rows(r.stops)+',"additionalPlaces":'+rows(r.additionalPlaces)+'}\n');
      generated[r.id]=r.trail;
    } else generated[r.id]=r.trail;
  }
  if(options.details) writeJSON(path.resolve(root,options.details),results);
  if(options.write) {
    writeText(indexPath,trailIndexText(generated));
    // The report is committed, so keep it short. --details FILE has the evidence.
    const reportRows=results.map(({stops,additionalPlaces,trail,sources,wikipediaEvidence,recordedPlaces,omitted,...r})=>({
      ...r,...(stops?{stopCount:stops.length,wikipediaStops:stops.filter(s=>s.source.startsWith('Wikipedia')).length,additionalPlaceCount:additionalPlaces.length}:{}),
    }));
    const reportUpdates=options.battles?reportRows.filter(r=>!(r.status==='skipped'&&r.reason==='An existing trail was preserved.')):reportRows;
    const reportIds=new Set(reportUpdates.map(r=>r.id));
    const merged=options.unprocessed||options.battles?[...previous.people.filter(p=>!reportIds.has(p.id)),...reportUpdates]:reportRows;
    const total={selected:merged.length,created:0,within:0,insufficient:0,skipped:0,error:0};
    for(const r of merged)total[r.status]++;
    // Keep insufficient-data cases in their own list for later review.
    writeText(reportPath,'{"thresholdKm":'+THRESHOLD_KM+',"counts":'+JSON.stringify(total)+
      ',\n"people":'+rows(merged.filter(r=>r.status!=='insufficient'))+
      ',\n"insufficient":'+rows(merged.filter(r=>r.status==='insufficient'))+'}\n');
  }
  return {counts,results};
}

if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const options=parseArgs(process.argv.slice(2));
    if(options.help) {
      console.log('Usage: node scripts/generate-life-trails.mjs --sample scripts/data/life-trails-trial.json [--write]\nOther selections: --ids ID,ID | --all | --unprocessed | --battles. Options: --order notability --target TRAILS --min-stops 2 --limit 50 --offset 0 --cache DIR --details FILE --offline --refresh --report FILE.\nWithout --write, this is a dry run.');
    } else {
      const {counts,results}=await run(options);
      for(const r of results) console.log([r.status,r.id,r.name,r.stops?.length??'',r.maxDistanceKm??'',r.reason??''].join('\t'));
      console.log(JSON.stringify(counts));
      if(counts.error) process.exitCode=1;
    }
  } catch(e) {console.error(e.message);process.exitCode=1;}
}
