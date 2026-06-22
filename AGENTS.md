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

---

## Standards

### Plan Mode
- Make the plan extremely concise. Sacrifice grammar for the sake of concision.
- At the end of each plan, give a list of unresolved questions to answer, if any.

### Filenames
- Always `kebab-case`. Never PascalCase or camelCase file names.
- Pattern: `<module>.<role>.ts(x)` — e.g. `wizard.controller.ts`, `spell.service.ts`, `feat-card.component.tsx`. Module first, role second.

### Imports
- Absolute `src/*` paths for cross-folder imports.
- Relative imports only for same-folder files (e.g. CSS modules: `./card.module.css`).
- `import type` for type-only imports.
- Prefer `type` for data shapes; reserve `interface` for semantic behavior contracts (e.g. `Runnable { run() }`).

### Code style
- Prefer plain functions and closures over `class` syntax.
- Use **function factories** for encapsulation and polymorphism.
- No `this`, no `new`, no class-based patterns.
- Let TypeScript infer return types; only annotate when inference fails or the public API needs it explicit.

### Folder layout
- Forbidden: `src/utils/`, `src/types/`, `src/helpers/`. No catch-alls.
- Name every folder by its domain. Types live with their domain.
- If a helper doesn't belong to an existing domain folder, fold it into the model it serves.
- When a standalone file is genuinely needed, pick a per-domain folder name.
- Accepted non-domain folders: `src/data/` (JSON data files), `src/services/` (I/O), `src/lib/` (low-level primitives), `src/styles/` (global CSS, print layout).

### Tooling
- **Bundler**: Vite + React + TypeScript.
- **Styles**: `*.module.css` (CSS Modules). No CSS-in-JS, no Tailwind.
- **Tests**: `vitest` for component tests; `node:test` acceptable for pure model/logic tests.
- **Lint/format**: biome.
- **Package manager**: pnpm.
- **Minimize dependencies**: every new `dependency` or `devDependency` must be justified. Prefer solving in userland before reaching for a package.
- **Exact versions only**: never `^`/`~` ranges in `package.json`. `.npmrc` sets `save-exact=true` so `pnpm add` does this automatically.
- **Composite check**: `pnpm blue-ball` = lint + test + build. Run before pushing.

### Testing
- Component tests render through `@testing-library/react` in a jsdom environment (vitest handles setup via `test/setup.ts` — tests never configure the DOM themselves).
- Co-locate test files: `<module>.<role>.test.tsx` beside the component. Pure model logic stays `*.model.test.ts`.
- **Query as a user perceives the UI**, in priority order:
  1. role + accessible name — `getByRole("button", { name: "Wizard" })`
  2. label / visible text — `getByLabelText`, `getByText`
  3. last resort: `getByTestId` — a test-id signals missing role or label; fix the component instead
- Never query by CSS class, tag name, or DOM shape.
- Assert behavior: what the user sees and what handlers receive. Use `fireEvent` for interaction.
- **Accessibility is the test contract**: if an element isn't reachable by role + name, add the semantic tag or `aria-label` to the component.
