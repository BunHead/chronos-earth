import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { battleCandidates } from './battleMatch';
import { eventsFromColumns } from './coreIndex';
import type { Battle, TimelineEvent } from './types';

const read = (file: string) => JSON.parse(readFileSync('public/data/' + file + '.json', 'utf8'));
const battles: Battle[] = read('battles').battles;
const pins: TimelineEvent[] = read('imported/events').events.filter((e: TimelineEvent) => e.category === 'battle');
const hastings = battles.find(b => b.id === 'hastings')!;
const pin = pins.find(e => e.id === 'q83224')!;
const subject = { ...hastings, links: [{ label: 'Wikidata: Q83224', url: 'https://www.wikidata.org/wiki/Q83224' }] };

it('agrees on every full and reduced battle pin', () => {
  const core = eventsFromColumns(read('core-index')).filter(e => e.category === 'battle');
  const matches = (rows: TimelineEvent[]) => new Map(rows.map(e => [e.id, battleCandidates(e, battles).map(b => b.id)]));
  const full = matches(pins);
  expect(matches(core)).toEqual(full);
  expect(full.get('q83224')).toEqual(['hastings']);
  expect(full.get('q48314')).toEqual(['waterloo']);
});

it('prefers the subject ID and vetoes conflicts', () => {
  expect(battleCandidates(pin, [hastings, subject])).toEqual([subject]);
  expect(battleCandidates({ ...pin, wikidataId: 'Q1' }, [subject])).toEqual([]);
  expect(battleCandidates({ ...pin, name: 'Other', wikiTitle: undefined }, [subject])).toEqual([subject]);
});

it('keeps ambiguity visible and requires exact text without an ID', () => {
  const e = { ...pin, wikiTitle: undefined, name: 'BÁTTLE_of  Hastings!' };
  expect(battleCandidates(e, [hastings, { ...hastings, id: 'duplicate' }])).toHaveLength(2);
  expect(battleCandidates({ ...e, name: 'Hastings' }, battles)).toEqual([]);
  expect(battleCandidates({ ...pin, name: 'Other' }, [hastings])).toEqual([hastings]);
});

it('rejects wrong year, distant sites, unrelated sources and parent wars', () => {
  expect(battleCandidates({ ...pin, startYear: 1067 }, [subject])).toEqual([]);
  expect(battleCandidates({ ...pin, lat: 20 }, [subject])).toEqual([]);
  expect(battleCandidates(pin, [{ ...subject, kind: 'war' }])).toEqual([]);
  const related = { ...subject, name: 'Other', links: [{ ...subject.links[0], label: 'Commander' }] };
  expect(battleCandidates(pin, [related])).toEqual([]);
});
