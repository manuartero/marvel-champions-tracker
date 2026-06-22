# Marvel Champions Tracker — Agent Guide

## What this is
A personal tracker for Marvel Champions board game plays. Source data lives in `data.json` (399 records, parsed from Notion). The goal is a lightweight web UI deployable to GitHub Pages.

## Data
`data.json` — array of play records, sorted by `id` (1..399). Shape:
```json
{
  "id": 1,
  "heroes": [{ "hero": "Cap. Marvel", "aspect": "Aggression" }],
  "scenario": {
    "villain": "Rhino",
    "modulars": null,
    "standard-set": "I"
  },
  "result": "WIN",
  "campaign": false
}
```
- `aspect`: `"Aggression"` | `"Justice"` | `"Leadership"` | `"Protection"` | `"'Pool"` | `"Basic"` | `null` (Warlock)
- `standard-set`: `"I"` | `"II"` | `"III"` | `"EXPERT"`
- `result`: `"WIN"` | `"DEFEAT"` | `"UNRESOLVED"`
- `modulars`: `null` = scenario default; else string array
- `notes`: optional string array (house rules)

To refresh from Notion: `node scripts/fetch-and-parse.mjs` (caches API responses under `scripts/.cache/`).

## Planned features
1. **Stats panel** — read-only, driven by `data.json`. Queries like: most-played hero, win rate by hero/aspect/villain, hardest villain, etc.
2. **New play form** — append a new record to `data.json`. Selectors for hero, aspect, villain, result, campaign. Generates the next `id` automatically.

## Stack
- Vite + React (CSS Modules for styling)
- No backend — static site, deploys to GitHub Pages via `gh-pages` or Actions
- `data.json` bundled as a static asset (imported directly in JS)

## Conventions
- Keep components small and single-purpose
- CSS Modules only — no global styles beyond a reset
- No UI libraries; plain HTML elements + custom CSS
- Stats are computed at runtime from the imported `data.json` array
