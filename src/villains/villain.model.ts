export type VillainStats = {
  name: string;
  imageSlug: string;
  plays: number;
  wins: number;
  winRate: number;
};

/**
 * Canonical villain name → image slug under public/images/villains/.
 * Sourced from scripts/canonical-names.mjs keyed by canonical name.
 * Collisions (Collector I/II → the-collector, Marauders I/II → marauders,
 * Osborn → green-goblin) are encoded here explicitly.
 */
export const VILLAIN_SLUG: Record<string, string> = {
  'Absorbing Man': 'absorbing-man',
  Apocalypse: 'apocalypse',
  'Arnim Zola': 'arnim-zola',
  Badoon: 'badoon',
  'Baron Zemo': 'baron-zemo',
  Batroc: 'batroc',
  'Black Widow': 'black-widow',
  'Citizen V': 'citizen-v',
  'Collector I': 'the-collector',
  'Collector II': 'the-collector',
  Crossbones: 'crossbones',
  'Dark Beast': 'dark-beast',
  'Ebony Maw': 'ebony-maw',
  'En Sabah Nur': 'en-sabah-nur',
  'Four Horsemen': 'four-horsemen',
  'Green Goblin': 'green-goblin',
  Hela: 'hela',
  'Hellfire Club': 'hellfire-club',
  Juggernaut: 'juggernaut',
  Kang: 'kang',
  Klaw: 'klaw',
  Loki: 'loki',
  MODOK: 'modok',
  Magog: 'magog',
  Magneto: 'magneto',
  'Mansion Attack': 'mansion-attack',
  'Marauders I': 'marauders',
  'Marauders II': 'marauders',
  'Master Mold': 'master-mold',
  'Mister Sinister': 'mister-sinister',
  Mojo: 'mojo',
  Mysterio: 'mysterio',
  Nebula: 'nebula',
  Osborn: 'green-goblin',
  'Red Skull': 'red-skull',
  Rhino: 'rhino',
  Ronan: 'ronan',
  Sabretooth: 'sabretooth',
  Sandman: 'sandman',
  Sentinels: 'sentinels',
  'Sinister Six': 'sinister-six',
  Spiral: 'spiral',
  Stryfe: 'stryfe',
  Taskmaster: 'taskmaster',
  Thanos: 'thanos',
  'The Hood': 'the-hood',
  'Tower Defense': 'tower-defense',
  Ultron: 'ultron',
  Unus: 'unus',
  Venom: 'venom',
  'Venom Goblin': 'venom-goblin',
  Vision: 'vision',
  'Wrecking Crew': 'wrecking-crew',
  Wrecker: 'wrecker',
};

export function villainSlug(name: string): string {
  return (
    VILLAIN_SLUG[name] ??
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}
