#!/usr/bin/env node
/**
 * fetch-and-parse.mjs
 *
 * Fetches all 400 Marvel Champions match records from the public Notion page and
 * writes data.json to the repo root.
 *
 * Usage:
 *   node scripts/fetch-and-parse.mjs
 *
 * Requires Node 18+ (uses global fetch). Zero external dependencies.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '..');
const CACHE_DIR = join(__dirname, '.cache');
const OUTPUT = join(REPO_ROOT, 'data.json');
const SPACE_ID = '3329f1cf-5013-48d9-86cd-31912877ce6a';

// ---------------------------------------------------------------------------
// Notion collection/view pairs (4 tables × 100 rows)
// ---------------------------------------------------------------------------
const COLLECTIONS = [
  {
    name: 'Plays 1..100',
    collectionId: '27f69fec-ddf9-420f-93f0-1355a2850d93',
    viewId: '56fb0a1e-8c11-42ef-b8df-4e369dca20a1',
  },
  {
    name: 'Plays 101..200',
    collectionId: 'ea223a53-bef1-49f3-a14d-061b929288da',
    viewId: '070af339-ce1f-4b90-92da-4c72fd8139a6',
  },
  {
    name: 'Plays 201..300',
    collectionId: '9a3cb71c-ba78-4629-868c-91c8701463c3',
    viewId: 'd74ea1c2-ffd5-4ded-a50c-58480a3fe67d',
  },
  {
    name: 'Plays 301..400',
    collectionId: '11d6b4d7-fda5-8170-a79d-000ba43450e2',
    viewId: '11d6b4d7-fda5-8159-a242-000cc94aa5b1',
  },
];

// ---------------------------------------------------------------------------
// Schema column ids (same across all 4 tables)
// ---------------------------------------------------------------------------
const COL = {
  NO: 'title',
  VILLAIN: 'WX\\d',
  SETTING: 'ZO[Q',
  CAMPAIGN: '^hl;',
  RESULT: '_;G<',
  H1: 'e_L|',
  H2: 'sGIB',
  H3: '^vi?',
  H4: 'ZGy}',
};

// ---------------------------------------------------------------------------
// Aspect decoding: Notion color → aspect name
// ---------------------------------------------------------------------------
const COLOR_TO_ASPECT = {
  red: 'Aggression',
  yellow: 'Justice',
  blue: 'Leadership',
  teal: 'Protection',
  pink: "'Pool",
  gray: 'Basic',
};

// Level tags inside the Setting multi-select
const LEVEL_TAGS = new Set([
  'I',
  'II',
  'III',
  'EXPERT',
  'Expert (modular)',
  'EASY',
  'EASY-II',
  'NONE',
]);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function extractTextAndColor(segments) {
  // A Notion rich-text value is [[text, [[annotation, value], ...]], ...]
  let text = '';
  let color = null;
  for (const seg of segments) {
    text += seg[0];
    const anns = seg[1];
    if (anns) {
      for (const ann of anns) {
        if (ann[0] === 'h') color = ann[1];
      }
    }
  }
  return { text: text.trim(), color };
}

function parseLevel(tags) {
  // EXPERT wins; then III > II > I (default)
  // EASY / EASY-II / NONE fold to I
  for (const t of tags) {
    if (t === 'EXPERT' || t === 'Expert (modular)') return 'EXPERT';
  }
  for (const t of tags) {
    if (t === 'III') return 'III';
  }
  for (const t of tags) {
    if (t === 'II') return 'II';
  }
  return 'I';
}

function stripGuillemets(s) {
  return s.replace(/^«(.+)»$/, '$1');
}
function isBracket(s) {
  return /^\[\[.+\]\]$/.test(s);
}
function isGuillemet(s) {
  return /^«.+»$/.test(s);
}

function parseSettingTags(rawTagsValue) {
  // rawTagsValue is a Notion multi_select value: [[text]] or [[text, [[...]]]]
  // The actual stored string is comma-joined in the segment text.
  if (!rawTagsValue) return { level: 'I', modulars: null, notes: null };

  const joined = rawTagsValue.map((s) => s[0]).join('');
  const parts = joined
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const levelTags = parts.filter((t) => LEVEL_TAGS.has(t));
  const nonLevel = parts.filter((t) => !LEVEL_TAGS.has(t));

  const bracketTags = nonLevel.filter(isBracket);
  const modularTags = nonLevel
    .filter((t) => !isBracket(t))
    .map((t) => (isGuillemet(t) ? stripGuillemets(t) : t));

  const level = parseLevel(levelTags);
  const modulars = modularTags.length > 0 ? modularTags : null;
  const notes =
    bracketTags.length > 0
      ? bracketTags.map((t) => t.replace(/^\[\[(.+)\]\]$/, '$1').trim())
      : null;

  return { level, modulars, notes };
}

// ---------------------------------------------------------------------------
// Notion API
// ---------------------------------------------------------------------------
async function queryCollection(col) {
  const cacheFile = join(CACHE_DIR, `${col.collectionId}.json`);
  if (existsSync(cacheFile)) {
    process.stderr.write(`  (cache hit: ${col.name})\n`);
    return JSON.parse(readFileSync(cacheFile, 'utf8'));
  }

  const body = JSON.stringify({
    collection: { id: col.collectionId, spaceId: SPACE_ID },
    collectionView: { id: col.viewId, spaceId: SPACE_ID },
    loader: {
      type: 'reducer',
      reducers: {
        collection_group_results: { type: 'results', limit: 200 },
      },
      searchQuery: '',
      userTimeZone: 'Europe/Madrid',
    },
  });

  const res = await fetch(
    'https://manutero.notion.site/api/v3/queryCollection?src=initial_load',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      },
      body,
    }
  );

  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${col.name}`);
  const data = await res.json();

  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(data), 'utf8');
  process.stderr.write(`  fetched ${col.name}\n`);
  return data;
}

// ---------------------------------------------------------------------------
// Row parser
// ---------------------------------------------------------------------------
function parseRow(block, collectionName) {
  const v = block.value?.value ?? block.value;
  const p = v?.properties ?? {};
  const warnings = [];

  // Play number
  const noRaw = p[COL.NO];
  const no = noRaw ? Number.parseInt(noRaw[0][0], 10) : null;
  if (!no || Number.isNaN(no)) {
    warnings.push(`no play number (block ${block.id?.slice(0, 8)})`);
  }

  // Villain
  const villain = p[COL.VILLAIN]?.[0]?.[0]?.trim() ?? null;

  // Result
  const result = p[COL.RESULT]?.[0]?.[0]?.trim() ?? null;

  // Campaign
  const campaign = p[COL.CAMPAIGN]?.[0]?.[0] === 'Yes';

  // Heroes
  const heroes = [];
  for (const colId of [COL.H1, COL.H2, COL.H3, COL.H4]) {
    const raw = p[colId];
    if (!raw) continue;
    const { text, color } = extractTextAndColor(raw);
    if (!text) continue;
    const aspect = color ? (COLOR_TO_ASPECT[color] ?? null) : null;
    if (color && !COLOR_TO_ASPECT[color]) {
      warnings.push(`#${no} hero "${text}" — unknown color "${color}"`);
    }
    if (!color && text) {
      // Warlock intentionally has no aspect; others are bugs
      if (text.toLowerCase() !== 'warlock') {
        warnings.push(
          `#${no} hero "${text}" in "${collectionName}" — no color/aspect (data bug?)`
        );
      }
    }
    heroes.push({ hero: text, aspect });
  }

  // Setting → level, modulars, notes
  const { level, modulars, notes } = parseSettingTags(p[COL.SETTING]);

  return {
    record: {
      id: no,
      heroes,
      scenario: {
        villain,
        modulars,
        'standard-set': level,
        ...(notes ? { notes } : {}),
      },
      result,
      campaign,
    },
    warnings,
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const allRecords = [];
  const allWarnings = [];

  for (const col of COLLECTIONS) {
    process.stderr.write(`Fetching "${col.name}"...\n`);
    const data = await queryCollection(col);
    const rm = data.recordMap;
    const blocks = rm.block;
    const ids = data.result.reducerResults.collection_group_results.blockIds;

    for (const id of ids) {
      const block = blocks[id];
      if (!block) continue;
      const { record, warnings } = parseRow(block, col.name);
      allRecords.push(record);
      if (warnings.length) allWarnings.push(...warnings);
    }
    process.stderr.write(`  → ${ids.length} rows parsed\n`);
  }

  // Sort by play number
  allRecords.sort((a, b) => a.id - b.id);

  // Assertions
  if (allRecords.length !== 400) {
    process.stderr.write(`⚠  Expected 400 records, got ${allRecords.length}\n`);
  }
  // Check contiguous 1..400
  const nums = allRecords.map((r) => r.id);
  for (let i = 1; i <= 400; i++) {
    if (!nums.includes(i))
      process.stderr.write(`⚠  Missing play number: ${i}\n`);
  }

  // Write output
  writeFileSync(OUTPUT, JSON.stringify(allRecords, null, 2), 'utf8');
  process.stderr.write(
    `\n✅  Wrote ${allRecords.length} records → data.json\n`
  );

  // Data-quality report
  if (allWarnings.length) {
    process.stderr.write(
      `\n⚠  Data quality warnings (${allWarnings.length}):\n`
    );
    for (const w of allWarnings) process.stderr.write(`   • ${w}\n`);
  }

  // Distribution summary
  const results = {};
  const levels = {};
  const aspects = {};
  for (const r of allRecords) {
    results[r.result] = (results[r.result] ?? 0) + 1;
    levels[r.scenario['standard-set']] =
      (levels[r.scenario['standard-set']] ?? 0) + 1;
    for (const h of r.heroes) {
      const a = h.aspect ?? '(none)';
      aspects[a] = (aspects[a] ?? 0) + 1;
    }
  }
  process.stderr.write('\n📊  Distribution summary:\n');
  process.stderr.write(`  Results:   ${JSON.stringify(results)}\n`);
  process.stderr.write(`  Levels:    ${JSON.stringify(levels)}\n`);
  process.stderr.write(`  Aspects:   ${JSON.stringify(aspects)}\n`);
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err.message}\n${err.stack}\n`);
  process.exit(1);
});
