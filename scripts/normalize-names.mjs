#!/usr/bin/env node
// Rewrites hero/villain names in data.json to their canonical form.
// Idempotent: safe to run multiple times.

import { readFile, writeFile } from 'node:fs/promises';
import { HEROES, VILLAINS } from './canonical-names.mjs';

const DATA_PATH = new URL('../data.json', import.meta.url).pathname;

const data = JSON.parse(await readFile(DATA_PATH, 'utf-8'));

let changed = 0;
const unmappedHeroes = new Set();
const unmappedVillains = new Set();

for (const record of data) {
  for (const h of record.heroes) {
    const entry = HEROES[h.hero];
    if (!entry) {
      unmappedHeroes.add(h.hero);
      continue;
    }
    if (h.hero !== entry.canonical) {
      h.hero = entry.canonical;
      changed++;
    }
  }

  const villainEntry = VILLAINS[record.scenario.villain];
  if (!villainEntry) {
    unmappedVillains.add(record.scenario.villain);
  } else if (record.scenario.villain !== villainEntry.canonical) {
    record.scenario.villain = villainEntry.canonical;
    changed++;
  }
}

await writeFile(DATA_PATH, `${JSON.stringify(data, null, 2)}\n`);

console.log(`\nDone. ${changed} field(s) rewritten.`);

if (unmappedHeroes.size > 0) {
  console.log('\nUnmapped heroes (not in canonical-names.mjs HEROES):');
  for (const name of [...unmappedHeroes].sort()) console.log(`  "${name}"`);
}
if (unmappedVillains.size > 0) {
  console.log('\nUnmapped villains (not in canonical-names.mjs VILLAINS):');
  for (const name of [...unmappedVillains].sort()) console.log(`  "${name}"`);
}
if (unmappedHeroes.size === 0 && unmappedVillains.size === 0) {
  console.log('All names mapped — no unmapped entries.');
}
