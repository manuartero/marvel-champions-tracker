import playsData from '../../data.json';

export type Aspect =
  | 'Aggression'
  | 'Justice'
  | 'Leadership'
  | 'Protection'
  | "'Pool"
  | 'Basic';

export type HeroStats = {
  name: string;
  imageSlug: string;
  plays: number;
  wins: number;
  winRate: number;
  aspects: Aspect[];
};

const ASPECT_ORDER: Aspect[] = [
  'Aggression',
  'Justice',
  'Leadership',
  'Protection',
  "'Pool",
  'Basic',
];

function toSlug(name: string): string {
  if (name === 'SP//dr') return 'spdr';
  return name
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const totalGames = playsData.length;
export const totalGameWins = playsData.filter((r) => r.result === 'WIN').length;

export const heroStats: HeroStats[] = (() => {
  const map = new Map<
    string,
    { wins: number; plays: number; aspects: Set<string> }
  >();

  for (const record of playsData) {
    for (const { hero, aspect } of record.heroes) {
      let entry = map.get(hero);
      if (!entry) {
        entry = { wins: 0, plays: 0, aspects: new Set() };
        map.set(hero, entry);
      }
      entry.plays++;
      if (record.result === 'WIN') entry.wins++;
      if (aspect) entry.aspects.add(aspect);
    }
  }

  return [...map.entries()]
    .map(([name, { wins, plays: heroPlays, aspects }]) => ({
      name,
      imageSlug: toSlug(name),
      plays: heroPlays,
      wins,
      winRate: heroPlays > 0 ? wins / heroPlays : 0,
      aspects: ASPECT_ORDER.filter((a) => aspects.has(a)),
    }))
    .sort((a, b) => b.plays - a.plays);
})();
