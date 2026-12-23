// Planet data and tuning values. No drawing or browser code here.

export const TUNING = {
  BEAM: 0.42,      // rad, half-width of the moonlight
  SLEEP: 2.6,      // s in the moonlight to fall asleep
  TOO_FAST: 2.3,   // rad/s, spin speed that wakes an animal
  CROAK: 6,        // s between croaks of an awake frog
  SUN: 0.34,       // rad, half-width of the sunlight
  WARM: 5.5,       // s in the sun before a sleeper wakes
  CLOUD: 7.7,      // s between two clouds
  COVER: 2.2,      // s the moon stays hidden by a cloud
};

// Each planet may override any value above through `tune`.
// `ground`, `deep`, `accent` and `decor` only affect the look.
// Names are the keys of the saved progress: never rename a released planet.
export const PLANETS = [
  // --- Learn to spin
  { name: 'Meadow', animals: ['fox', 'bunny', 'bear', 'cat'], rules: [],
    ground: '#7fc48a', deep: '#5aa57a', accent: '#ffd3e0', decor: 'flower' },
  { name: 'Clover', animals: ['bunny', 'cat', 'fox', 'owl', 'bear'], rules: [],
    ground: '#9ccf74', deep: '#73ad60', accent: '#fff3df', decor: 'tree' },
  // --- Clouds
  { name: 'Ember', animals: ['owl', 'fox', 'cat', 'bunny', 'bear'], rules: ['cloud'],
    ground: '#e98a5f', deep: '#c96650', accent: '#ffc46b', decor: 'mushroom' },
  { name: 'Willow', animals: ['bear', 'bunny', 'owl', 'cat', 'fox', 'bunny'], rules: ['cloud'],
    ground: '#6fb7a0', deep: '#4c9488', accent: '#d8f0b0', decor: 'tree' },
  { name: 'Coral', animals: ['cat', 'owl', 'bunny', 'fox', 'bear', 'cat'], rules: ['cloud'],
    tune: { TOO_FAST: 2.1, CLOUD: 7 },
    ground: '#f29a9a', deep: '#d47689', accent: '#ffe0c2', decor: 'coral' },
  // --- Frogs
  { name: 'Lagoon', animals: ['bear', 'owl', 'frog', 'bunny', 'fox', 'cat'], rules: ['frog'],
    ground: '#5fb3c9', deep: '#4390b0', accent: '#c8f0d0', decor: 'reed' },
  { name: 'Fern', animals: ['fox', 'frog', 'cat', 'bear', 'owl', 'bunny'], rules: ['frog', 'cloud'],
    tune: { TOO_FAST: 2.2 },
    ground: '#6dae6b', deep: '#4c8d5d', accent: '#e8f5a8', decor: 'pine' },
  { name: 'Marsh', animals: ['frog', 'bunny', 'owl', 'frog', 'cat', 'bear', 'fox'], rules: ['frog'],
    tune: { TOO_FAST: 2.2 },
    ground: '#8aa86a', deep: '#698a5c', accent: '#f4d38a', decor: 'reed' },
  // --- Sun
  { name: 'Dune', animals: ['fox', 'owl', 'cat', 'bear', 'bunny'], rules: ['sun'],
    ground: '#f0c178', deep: '#d79a5c', accent: '#7fb88a', decor: 'cactus' },
  { name: 'Saffron', animals: ['cat', 'bear', 'fox', 'bunny', 'owl', 'cat'], rules: ['sun', 'cloud'],
    tune: { TOO_FAST: 2.2, COVER: 1.8 },
    ground: '#f2a94f', deep: '#d18443', accent: '#fff0b8', decor: 'flower' },
  { name: 'Canyon', animals: ['owl', 'frog', 'bear', 'fox', 'cat', 'bunny'], rules: ['sun', 'frog'],
    tune: { TOO_FAST: 2.1 },
    ground: '#d9825b', deep: '#b5604e', accent: '#ffcf9a', decor: 'rock' },
  // --- Mixing the rules
  { name: 'Frost', animals: ['bear', 'frog', 'fox', 'owl', 'bunny', 'cat', 'bear'], rules: ['frog', 'cloud'],
    tune: { BEAM: 0.4, TOO_FAST: 2, CLOUD: 7 },
    ground: '#cfe3f2', deep: '#9dbfdd', accent: '#ffffff', decor: 'pine' },
  { name: 'Blossom', animals: ['bunny', 'cat', 'owl', 'bear', 'fox', 'bunny', 'owl'], rules: ['sun', 'cloud'],
    tune: { BEAM: 0.4, TOO_FAST: 2.05 },
    ground: '#eaa3c8', deep: '#c67bab', accent: '#ffe9f4', decor: 'tree' },
  { name: 'Aurora', animals: ['bunny', 'frog', 'fox', 'owl', 'frog', 'bear'], rules: ['cloud', 'sun', 'frog'],
    tune: { TOO_FAST: 2.05, WARM: 6 },
    ground: '#74c7b8', deep: '#4f9aa8', accent: '#d9b8ff', decor: 'crystal' },
  { name: 'Tundra', animals: ['frog', 'bear', 'cat', 'owl', 'frog', 'fox', 'bunny'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.39, TOO_FAST: 2 },
    ground: '#a9c5cf', deep: '#7f9fb5', accent: '#f4fbff', decor: 'pine' },
  // --- For patient hands
  { name: 'Amber', animals: ['fox', 'cat', 'frog', 'bunny', 'bear', 'owl', 'frog'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.39, SLEEP: 2.7, TOO_FAST: 2 },
    ground: '#e0a03e', deep: '#b97a34', accent: '#ffe3a0', decor: 'mushroom' },
  { name: 'Violet', animals: ['owl', 'frog', 'cat', 'fox', 'bunny', 'frog', 'bear', 'cat'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.38, TOO_FAST: 1.92, WARM: 6.3, COVER: 1.9 },
    ground: '#9d84d6', deep: '#775fb3', accent: '#ffc9e8', decor: 'mushroom' },
  { name: 'Obsidian', animals: ['bear', 'cat', 'frog', 'owl', 'bunny', 'fox', 'frog', 'bunny'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.37, SLEEP: 2.7, TOO_FAST: 1.88, WARM: 6.2, COVER: 1.9 },
    ground: '#6a6390', deep: '#4d4773', accent: '#ff9d7a', decor: 'rock' },
  { name: 'Comet', animals: ['frog', 'fox', 'owl', 'frog', 'bunny', 'cat', 'frog', 'bear'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.37, SLEEP: 2.7, TOO_FAST: 1.85, WARM: 6.4, COVER: 1.9 },
    ground: '#5c86c9', deep: '#4467a6', accent: '#bfe6ff', decor: 'crystal' },
  { name: 'Stardust', animals: ['frog', 'cat', 'bear', 'frog', 'owl', 'fox', 'frog', 'bunny'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.36, SLEEP: 2.8, TOO_FAST: 1.8, WARM: 6.4, COVER: 1.9 },
    ground: '#c98fd0', deep: '#9a66b0', accent: '#fff3a8', decor: 'crystal' },
];

// The rule a planet is the first to use, if any (for the one-time hint).
export function newRule(index) {
  const seen = new Set(PLANETS.slice(0, index).flatMap((p) => p.rules));
  return PLANETS[index].rules.find((r) => !seen.has(r)) ?? null;
}
