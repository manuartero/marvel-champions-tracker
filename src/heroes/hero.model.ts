import { villainSlug } from 'src/villains/villain.model';
import type { VillainStats } from 'src/villains/villain.model';
import playsData from '../../data.json';

export type Aspect =
  | 'Aggression'
  | 'Justice'
  | 'Leadership'
  | 'Protection'
  | "'Pool"
  | 'Basic';

export type StandardSet = 'I' | 'II' | 'III' | 'EXPERT';

export type StatsFilter = {
  aspect: Aspect | null;
  standardSet: StandardSet | null;
};

export type HeroAspectStats = Partial<
  Record<Aspect, { plays: number; wins: number }>
>;

export type HeroStats = {
  name: string;
  imageSlug: string;
  plays: number;
  wins: number;
  winRate: number;
  aspects: Aspect[];
  aspectStats: HeroAspectStats;
  villains: VillainStats[];
};

export const ASPECT_ORDER: Aspect[] = [
  'Aggression',
  'Justice',
  'Leadership',
  'Protection',
  "'Pool",
  'Basic',
];

export const STANDARD_SET_ORDER: StandardSet[] = ['I', 'II', 'III', 'EXPERT'];

export const ASPECT_LABEL: Record<Aspect, string> = {
  Aggression: 'Aggression',
  Justice: 'Justice',
  Leadership: 'Leadership',
  Protection: 'Protection',
  "'Pool": 'Deadpool',
  Basic: 'Basic',
};

export const ASPECT_SHORT_LABEL: Record<Aspect, string> = {
  Aggression: 'AGG',
  Justice: 'JST',
  Leadership: 'LDR',
  Protection: 'PRO',
  "'Pool": 'POOL',
  Basic: 'BSC',
};

export const ASPECT_COLOR: Record<Aspect, string> = {
  Aggression: 'var(--aspect-aggression)',
  Justice: 'var(--aspect-justice)',
  Leadership: 'var(--aspect-leadership)',
  Protection: 'var(--aspect-protection)',
  "'Pool": 'var(--aspect-pool)',
  Basic: 'var(--aspect-basic)',
};

export function winRateColor(winRate: number): string {
  if (winRate >= 0.6) return 'var(--win-good)';
  if (winRate >= 0.4) return 'var(--win-mid)';
  return 'var(--win-bad)';
}

function toSlug(name: string): string {
  if (name === 'SP//dr') return 'spdr';
  return name
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function computeStats(filter: StatsFilter): {
  heroStats: HeroStats[];
  totalGames: number;
  totalGameWins: number;
} {
  const map = new Map<
    string,
    {
      wins: number;
      plays: number;
      aspects: Set<string>;
      aspectMap: Map<string, { plays: number; wins: number }>;
      villainMap: Map<string, { plays: number; wins: number }>;
    }
  >();

  let totalGames = 0;
  let totalGameWins = 0;

  for (const record of playsData) {
    if (
      filter.standardSet !== null &&
      record.scenario['standard-set'] !== filter.standardSet
    ) {
      continue;
    }

    const matchingHeroes =
      filter.aspect !== null
        ? record.heroes.filter((h) => h.aspect === filter.aspect)
        : record.heroes;

    if (matchingHeroes.length === 0) continue;

    totalGames++;
    if (record.result === 'WIN') totalGameWins++;

    for (const { hero, aspect } of matchingHeroes) {
      let entry = map.get(hero);
      if (!entry) {
        entry = {
          wins: 0,
          plays: 0,
          aspects: new Set(),
          aspectMap: new Map(),
          villainMap: new Map(),
        };
        map.set(hero, entry);
      }
      entry.plays++;
      if (record.result === 'WIN') entry.wins++;
      if (aspect) {
        entry.aspects.add(aspect);
        const prev = entry.aspectMap.get(aspect) ?? { plays: 0, wins: 0 };
        entry.aspectMap.set(aspect, {
          plays: prev.plays + 1,
          wins: prev.wins + (record.result === 'WIN' ? 1 : 0),
        });
      }
      const villain = record.scenario.villain;
      if (villain) {
        const prev = entry.villainMap.get(villain) ?? { plays: 0, wins: 0 };
        entry.villainMap.set(villain, {
          plays: prev.plays + 1,
          wins: prev.wins + (record.result === 'WIN' ? 1 : 0),
        });
      }
    }
  }

  const heroStats = [...map.entries()]
    .map(
      ([name, { wins, plays: heroPlays, aspects, aspectMap, villainMap }]) => {
        const aspectStats: HeroAspectStats = {};
        for (const [a, v] of aspectMap) {
          aspectStats[a as Aspect] = v;
        }
        const villains: VillainStats[] = [...villainMap.entries()]
          .map(([vName, { plays: vPlays, wins: vWins }]) => ({
            name: vName,
            imageSlug: villainSlug(vName),
            plays: vPlays,
            wins: vWins,
            winRate: vPlays > 0 ? vWins / vPlays : 0,
          }))
          .sort((a, b) => b.plays - a.plays);
        return {
          name,
          imageSlug: toSlug(name),
          plays: heroPlays,
          wins,
          winRate: heroPlays > 0 ? wins / heroPlays : 0,
          aspects: ASPECT_ORDER.filter((a) => aspects.has(a)),
          aspectStats,
          villains,
        };
      }
    )
    .sort((a, b) => b.plays - a.plays);

  return { heroStats, totalGames, totalGameWins };
}
