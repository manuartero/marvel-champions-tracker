---
name: record
description: Record a new Marvel Champions play into data.json. Use when the user runs /record or says they want to add/log/store new plays or matches. Standardizes narrated plays into the data.json shape, validating names against the canonical map.
---

# Record a new play

Append one or more new play records to `data.json` from the user's narration.

## Flow
1. Greet: "Ok, I'm ready — tell me the play(s)." Then let the user narrate.
2. For each play, standardize to the shape below, validating names.
3. Echo back the standardized record. If anything is ambiguous or a name is not
   in the canonical map, ask before storing.
4. When the user is done ("that's all" / "added for now"), append every record
   to `data.json` and confirm ("Got it — storing at the json ✅").

## Record shape (`data.json`)
```json
{
  "id": <next>,
  "heroes": [{ "hero": "<canonical>", "aspect": "<Aspect|null>" }],
  "scenario": { "villain": "<canonical>", "modulars": null, "standard-set": "I|II|III|EXPERT" },
  "result": "WIN|DEFEAT|UNRESOLVED",
  "campaign": false
}
```
- `id`: next = current max + 1. Get it with
  `node -e "const d=require('./data.json');console.log(Math.max(...d.map(r=>r.id)))"`.
  Increment per record when adding several at once.
- `heroes`: 1–4 entries. `aspect` ∈ Aggression | Justice | Leadership | Protection
  | 'Pool (Deadpool) | Basic | null (Adam Warlock).
- `scenario.villain`: canonical villain name.
- `scenario.modulars`: `null` = scenario default; else array of encounter-set
  strings. Modulars are NOT validated against the map — store as given.
- `scenario.standard-set`: "level I/II/III" → "I"/"II"/"III"; "expert" → "EXPERT".
- `result`: normalize — VICTORY/WON → WIN; LOSS/LOST → DEFEAT;
  UNDEFINED/unfinished/abandoned → UNRESOLVED.
- `campaign`: default `false`; `true` only if the user says it was a campaign play.

## Name validation (required)
Validate every hero and villain against `scripts/canonical-names.mjs`
(HEROES / VILLAINS maps). Store the `canonical` value, not the user's spelling
(e.g. "Cap. Marvel" → "Captain Marvel", "Mercurio" → "Quicksilver").
- If a name is not in the map, STOP and ask the user to confirm it's genuinely new.
- If new, add an entry to the matching map with `canonical` + kebab `imageSlug`,
  e.g. `Newvillain: { canonical: 'New Villain', imageSlug: 'new-villain' }`.
  Portraits can be fetched later via `scripts/fetch-and-crop-images.mjs`.

## Writing
Insert each new record before the closing `]` of `data.json`, comma after the
previous record, matching the existing 2-space indentation. After writing, verify
it parses and report the new count / max id:
`node -e "const d=require('./data.json');console.log('records:',d.length,'max id:',Math.max(...d.map(r=>r.id)))"`
Pure data change — no need to run `pnpm blue-ball` unless the user asks.
