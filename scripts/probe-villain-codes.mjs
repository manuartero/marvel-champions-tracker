#!/usr/bin/env node
// Probes MarvelCDB API to discover villain card codes for each pack.
// Uses parallel batches. Saves all found villain cards to .cache/villain-codes.json.

import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const CACHE_PATH = new URL('.cache/villain-codes.json', import.meta.url)
  .pathname;
const API_BASE = 'https://marvelcdb.com/api/public/card';
const BATCH = 8; // parallel requests per batch
const DELAY_MS = 60; // between batches

if (existsSync(CACHE_PATH)) {
  console.log(
    'Already cached. Delete .cache/villain-codes.json to re-probe.\n'
  );
  const cached = JSON.parse(await readFile(CACHE_PATH, 'utf-8'));
  console.log(`${cached.length} villain cards found:`);
  for (const c of cached)
    console.log(`  ${c.code}  "${c.name}"  (${c.pack_code})`);
  process.exit(0);
}

await mkdir(new URL('.cache/', import.meta.url).pathname, { recursive: true });

// All packs that have villain scenarios, with:
// [prefix, scanStart, scanEnd, note]
// For unknown prefixes probe a range that covers both standalone scenario packs (start=1)
// and hero-pack encounter sections (start=60+).
const RANGES = [
  // Confirmed prefixes (from hero download logs)
  [1, 90, 150, 'core'], // Rhino≈01094, Klaw≈01108, Ultron≈01120
  [4, 55, 200, 'trors'], // Crossbones≈04058, Red Skull chain
  [16, 59, 180, 'gmw'], // Groot=16001a, Rocket=16029a
  [21, 60, 200, 'mts'],
  [27, 59, 200, 'sm'],
  [32, 62, 280, 'mut_gen'], // 2 heroes × ~30 cards each
  [40, 79, 280, 'next_evol'], // Cable=40001a, Domino=40037a
  [45, 59, 320, 'aoa'], // Bishop=45001a, Magik=45030a
  [50, 67, 200, 'aos'], // MHill=50001a, NFury=50034a

  // Unknown prefixes — scan from 1 (standalone scenario packs have villain at start)
  [2, 1, 80, 'gap-02 (gob?)'],
  [7, 1, 80, 'gap-07 (twc?)'],
  [11, 1, 80, 'gap-11 (ron?)'],
  [24, 1, 80, 'gap-24 (hood/toafk?)'],
  [31, 1, 80, 'gap-31 (spdr/bp?)'],
  [39, 1, 120, 'gap-39 (mojo?)'],
  [51, 1, 80, 'gap-51 (bp?)'],
  [53, 1, 80, 'gap-53 (falcon?)'],
  [55, 1, 100, 'gap-55 (tt?)'],
  [56, 1, 100, 'gap-56 (cw?)'],
  [57, 1, 80, 'gap-57 (synthezoid?)'],
  [60, 1, 80, 'gap-60 (?)'],
];

async function fetchCard(numericCode) {
  const padded = String(numericCode).padStart(5, '0');
  try {
    const res = await fetch(`${API_BASE}/${padded}.json`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const text = await res.text();
    // Quick regex parse to avoid control-char JSON issues
    const type = text.match(/"type_code":"([^"]+)"/)?.[1];
    const name = text.match(/"name":"([^"]+)"/)?.[1];
    const pack = text.match(/"pack_code":"([^"]+)"/)?.[1];
    const imagesrc = text.match(/"imagesrc":"([^"]+)"/)?.[1];
    if (!type || !name) return null;
    return { code: padded, type_code: type, name, pack_code: pack, imagesrc };
  } catch {
    return null;
  }
}

async function runBatch(codes) {
  return Promise.all(codes.map(fetchCard));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const allVillains = [];

for (const [prefix, start, end, label] of RANGES) {
  const codes = [];
  for (let pos = start; pos <= end; pos++) codes.push(prefix * 1000 + pos);

  process.stdout.write(`\n[${String(prefix).padStart(2, '0')}] ${label}: `);

  for (let i = 0; i < codes.length; i += BATCH) {
    const batch = codes.slice(i, i + BATCH);
    const results = await runBatch(batch);
    for (const r of results) {
      if (!r) continue;
      if (r.type_code === 'villain') {
        allVillains.push(r);
        process.stdout.write(`\n  → ${r.code} "${r.name}" (${r.pack_code})`);
      }
    }
    process.stdout.write('.');
    await sleep(DELAY_MS);
  }
}

console.log('\n');
await writeFile(CACHE_PATH, JSON.stringify(allVillains, null, 2));
console.log(
  `Done. Found ${allVillains.length} villain cards → .cache/villain-codes.json`
);
