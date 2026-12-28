import { expect, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';

const curated = JSON.parse(readFileSync('src/data/trails.json', 'utf8')) as Record<string, { name: string }>;
const generated = JSON.parse(readFileSync('public/data/life-trails-index.json', 'utf8')) as { people: [string, string][] };
const names = new Map<string, string>([
  ...generated.people.map(([id, name]) => [id, name] as [string, string]),
  ...Object.entries(curated).map(([id, { name }]) => [id, name] as [string, string]),
]);

/** Choose someone in the Life Trails picker, by trail ID or by exact name. */
export async function chooseTrail(trail: Locator, who: string) {
  const id = names.has(who) ? who : [...names].find(([, name]) => name === who)?.[0];
  expect(id, who + ' has a Life Trail').toBeTruthy();
  await trail.getByRole('combobox').fill(names.get(id!)!);
  await trail.locator(`[role=option][data-id="${id}"]`).click();
  await expect(trail.getByRole('combobox')).toHaveValue(names.get(id!)!);
}
