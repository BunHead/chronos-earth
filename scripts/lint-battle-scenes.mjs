/** Node 22.17+ runs the same validator the scene viewer can use. */
import { readFile, readdir, stat } from 'node:fs/promises';
import { validateBattleScene, validateBattleTerrain } from '../src/lib/battleScene.ts';

const directory = new URL('../public/data/battle-scenes/', import.meta.url);
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const catalogue = await readJson(new URL('../public/data/battles.json', import.meta.url));
const battleIds = new Set(catalogue.battles.map(battle => battle.id));
const files = (await readdir(directory)).filter(file => file.endsWith('.json')).sort();
const sizes = new Map(await Promise.all(files.map(async file => [
  file, (await stat(new URL(file, directory))).size,
])));
const records = files.filter(file => !file.endsWith('-terrain.json'));
const validatedTerrain = new Set();
const sceneIds = new Set();
let failures = 0;

function report(file, issue) {
  failures++;
  console.error(`${file}: ${issue}`);
}

if (!records.length) report('battle-scenes', 'No scene records found');
for (const file of records) {
  try {
    const scene = await readJson(new URL(file, directory));
    const issues = validateBattleScene(scene, battleIds, sizes);
    for (const issue of issues) report(file, issue);
    if (issues.length) continue;
    if (file !== `${scene.id}.json`) report(file, 'Filename must match the scene ID');
    if (sceneIds.has(scene.id)) report(file, `Duplicate scene ID ${scene.id}`);
    sceneIds.add(scene.id);

    const terrainFile = scene.terrain.file;
    if (!validatedTerrain.has(terrainFile)) {
      validatedTerrain.add(terrainFile);
      try {
        const grid = await readJson(new URL(terrainFile, directory));
        for (const issue of validateBattleTerrain(grid)) report(terrainFile, issue);
      } catch (error) {
        report(terrainFile, error.message);
      }
    }
  } catch (error) {
    report(file, error.message);
  }
}

if (failures) process.exitCode = 1;
else console.log(`Validated ${records.length} battle scene record(s) and ${validatedTerrain.size} terrain asset(s).`);
