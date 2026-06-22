# Marvel Champions Tracker

Personal tracker for ~400 Marvel Champions board game plays, migrated from Notion.

## What's here

| Path | Purpose |
|---|---|
| `data.json` | All 399 play records (parsed from Notion) |
| `scripts/fetch-and-parse.mjs` | Notion → `data.json` pipeline |

## Refresh data from Notion

```sh
node scripts/fetch-and-parse.mjs
```

Requires Node 18+. Caches Notion API responses under `scripts/.cache/` so reruns are fast and offline-capable.

## Web UI (coming)

A static Vite + React app deployable to GitHub Pages. Planned:

- **Stats panel** — most-played hero, win rates, hardest villain, etc.
- **Log a play** — form to append a new record to `data.json`

## Data shape

```json
{
  "id": 1,
  "heroes": [{ "hero": "Cap. Marvel", "aspect": "Aggression" }],
  "scenario": { "villain": "Rhino", "modulars": null, "standard-set": "I" },
  "result": "WIN",
  "campaign": false
}
```
