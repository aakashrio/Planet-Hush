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
  WIND: 8,         // s between two gusts
  GUST: 2.6,       // s one gust lasts
  PUSH: 0.55,      // rad/s added to the planet by a gust
};

// Five planets each. `sky` runs from the top of the screen to the horizon.
export const WORLDS = [
  { name: 'First Light', sky: ['#1d1747', '#4a2f7a', '#a9558c', '#f08d86', '#ffc79c'] },
  { name: 'Soft Waters', sky: ['#10204a', '#23477f', '#4a7fa8', '#8fb9b5', '#f3d9b0'] },
  { name: 'Wide Skies', sky: ['#1c1a4c', '#3d3b86', '#7d62a8', '#d78fae', '#ffd9c4'] },
  { name: 'Quiet Stars', sky: ['#150f38', '#33205f', '#6b3a86', '#b9608f', '#f2a98c'] },
  { name: 'Windy Heights', sky: ['#14264f', '#2f5590', '#6e8fc0', '#b8b9d6', '#ffe2cf'] },
  { name: 'Night Forest', sky: ['#0e1c3a', '#1d3d5c', '#2f6a72', '#6fa285', '#e6d79a'] },
  { name: 'Deep Dreams', sky: ['#1a0f3f', '#46237a', '#8a3f9c', '#d9689f', '#ffb7a0'] },
  { name: 'Far Away', sky: ['#0c0b2b', '#1e1a55', '#3f3588', '#7e5bb0', '#e59ac0'] },
];

// Each planet may override any value above through `tune`.
// `ground`, `deep`, `accent`, `decor` and `view` only affect the look.
// `view` is [landscape, sky picture, weather]; no two planets share the first two.
// Names are the keys of the saved progress: never rename a released planet.
export const PLANETS = [
  // --- Learn to spin
  { name: 'Meadow', animals: ['fox', 'bunny', 'bear', 'cat'], rules: [],
    ground: '#7fc48a', deep: '#5aa57a', accent: '#ffd3e0', decor: 'flower', view: ['hills', 'birds', 'petal'] },
  { name: 'Clover', animals: ['bunny', 'cat', 'fox', 'owl', 'bear'], rules: [],
    ground: '#9ccf74', deep: '#73ad60', accent: '#fff3df', decor: 'tree', view: ['forest', 'balloon', 'leaf'] },
  // --- Clouds
  { name: 'Ember', animals: ['owl', 'fox', 'cat', 'bunny', 'bear'], rules: ['cloud'],
    ground: '#e98a5f', deep: '#c96650', accent: '#ffc46b', decor: 'mushroom', view: ['volcano', 'none', 'ember'] },
  { name: 'Willow', animals: ['bear', 'bunny', 'owl', 'cat', 'fox', 'bunny'], rules: ['cloud'],
    ground: '#6fb7a0', deep: '#4c9488', accent: '#d8f0b0', decor: 'tree', view: ['lake', 'birds', 'firefly'] },
  { name: 'Coral', animals: ['cat', 'owl', 'bunny', 'fox', 'bear', 'cat'], rules: ['cloud'],
    tune: { TOO_FAST: 2.1, CLOUD: 7 },
    ground: '#f29a9a', deep: '#d47689', accent: '#ffe0c2', decor: 'coral', view: ['reef', 'rings', 'bubble'] },
  // --- Frogs
  { name: 'Lagoon', animals: ['bear', 'owl', 'frog', 'bunny', 'fox', 'cat'], rules: ['frog'],
    ground: '#5fb3c9', deep: '#4390b0', accent: '#c8f0d0', decor: 'reed', view: ['lake', 'balloon', 'bubble'] },
  { name: 'Fern', animals: ['fox', 'frog', 'cat', 'bear', 'owl', 'bunny'], rules: ['frog', 'cloud'],
    tune: { TOO_FAST: 2.2 },
    ground: '#6dae6b', deep: '#4c8d5d', accent: '#e8f5a8', decor: 'pine', view: ['forest', 'rings', 'firefly'] },
  { name: 'Marsh', animals: ['frog', 'bunny', 'owl', 'frog', 'cat', 'bear', 'fox'], rules: ['frog'],
    tune: { TOO_FAST: 2.2 },
    ground: '#8aa86a', deep: '#698a5c', accent: '#f4d38a', decor: 'reed', view: ['marsh', 'birds', 'firefly'] },
  // --- Sun
  { name: 'Dune', animals: ['fox', 'owl', 'cat', 'bear', 'bunny'], rules: ['sun'],
    ground: '#f0c178', deep: '#d79a5c', accent: '#7fb88a', decor: 'cactus', view: ['dunes', 'none', 'dust'] },
  { name: 'Saffron', animals: ['cat', 'bear', 'fox', 'bunny', 'owl', 'cat'], rules: ['sun', 'cloud'],
    tune: { TOO_FAST: 2.2, COVER: 1.8 },
    ground: '#f2a94f', deep: '#d18443', accent: '#fff0b8', decor: 'flower', view: ['hills', 'balloon', 'petal'] },
  { name: 'Canyon', animals: ['owl', 'frog', 'bear', 'fox', 'cat', 'bunny'], rules: ['sun', 'frog'],
    tune: { TOO_FAST: 2.1 },
    ground: '#d9825b', deep: '#b5604e', accent: '#ffcf9a', decor: 'rock', view: ['canyon', 'birds', 'dust'] },
  // --- Mixing the rules
  { name: 'Frost', animals: ['bear', 'frog', 'fox', 'owl', 'bunny', 'cat', 'bear'], rules: ['frog', 'cloud'],
    tune: { BEAM: 0.4, TOO_FAST: 2, CLOUD: 7 },
    ground: '#cfe3f2', deep: '#9dbfdd', accent: '#ffffff', decor: 'pine', view: ['peaks', 'constellation', 'snow'] },
  { name: 'Blossom', animals: ['bunny', 'cat', 'owl', 'bear', 'fox', 'bunny', 'owl'], rules: ['sun', 'cloud'],
    tune: { BEAM: 0.4, TOO_FAST: 2.05 },
    ground: '#eaa3c8', deep: '#c67bab', accent: '#ffe9f4', decor: 'tree', view: ['blossom', 'lanterns', 'petal'] },
  { name: 'Aurora', animals: ['bunny', 'frog', 'fox', 'owl', 'frog', 'bear'], rules: ['cloud', 'sun', 'frog'],
    tune: { TOO_FAST: 2.05, WARM: 6 },
    ground: '#74c7b8', deep: '#4f9aa8', accent: '#d9b8ff', decor: 'crystal', view: ['peaks', 'aurora', 'spark'] },
  { name: 'Tundra', animals: ['frog', 'bear', 'cat', 'owl', 'frog', 'fox', 'bunny'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.39, TOO_FAST: 2 },
    ground: '#a9c5cf', deep: '#7f9fb5', accent: '#f4fbff', decor: 'pine', view: ['islands', 'aurora', 'snow'] },
  // --- For patient hands
  { name: 'Amber', animals: ['fox', 'cat', 'frog', 'bunny', 'bear', 'owl', 'frog'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.39, SLEEP: 2.7, TOO_FAST: 2 },
    ground: '#e0a03e', deep: '#b97a34', accent: '#ffe3a0', decor: 'mushroom', view: ['mushrooms', 'rings', 'firefly'] },
  { name: 'Violet', animals: ['owl', 'frog', 'cat', 'fox', 'bunny', 'frog', 'bear', 'cat'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.38, TOO_FAST: 1.92, WARM: 6.3, COVER: 1.9 },
    ground: '#9d84d6', deep: '#775fb3', accent: '#ffc9e8', decor: 'mushroom', view: ['mushrooms', 'nebula', 'spark'] },
  { name: 'Obsidian', animals: ['bear', 'cat', 'frog', 'owl', 'bunny', 'fox', 'frog', 'bunny'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.37, SLEEP: 2.7, TOO_FAST: 1.88, WARM: 6.2, COVER: 1.9 },
    ground: '#6a6390', deep: '#4d4773', accent: '#ff9d7a', decor: 'rock', view: ['volcano', 'comet', 'ember'] },
  { name: 'Comet', animals: ['frog', 'fox', 'owl', 'frog', 'bunny', 'cat', 'frog', 'bear'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.37, SLEEP: 2.7, TOO_FAST: 1.85, WARM: 6.4, COVER: 1.9 },
    ground: '#5c86c9', deep: '#4467a6', accent: '#bfe6ff', decor: 'crystal', view: ['crystals', 'comet', 'spark'] },
  { name: 'Stardust', animals: ['frog', 'cat', 'bear', 'frog', 'owl', 'fox', 'frog', 'bunny'], rules: ['cloud', 'sun', 'frog'],
    tune: { BEAM: 0.36, SLEEP: 2.8, TOO_FAST: 1.8, WARM: 6.4, COVER: 1.9 },
    ground: '#c98fd0', deep: '#9a66b0', accent: '#fff3a8', decor: 'crystal', view: ['crystals', 'nebula', 'spark'] },
  // --- Wind
  { name: 'Breeze', animals: ['fox', 'bunny', 'cat', 'owl', 'bear'], rules: ['wind'],
    ground: '#8fc7a4', deep: '#64a08c', accent: '#fff0c2', decor: 'flower', view: ['hills', 'kites', 'leaf'] },
  { name: 'Kite', animals: ['cat', 'bear', 'owl', 'fox', 'bunny', 'cat'], rules: ['wind', 'cloud'],
    tune: { TOO_FAST: 2.2 },
    ground: '#f0b27a', deep: '#cf8a62', accent: '#fff3df', decor: 'tree', view: ['islands', 'kites', 'leaf'] },
  { name: 'Heather', animals: ['owl', 'frog', 'bunny', 'cat', 'fox', 'bear'], rules: ['wind', 'frog'],
    tune: { TOO_FAST: 2.1 },
    ground: '#b592d4', deep: '#8d6bb0', accent: '#ffd9ec', decor: 'flower', view: ['hills', 'lanterns', 'petal'] },
  { name: 'Sail', animals: ['bear', 'cat', 'fox', 'bunny', 'owl', 'fox', 'cat'], rules: ['wind', 'cloud'],
    tune: { TOO_FAST: 2, BEAM: 0.4 },
    ground: '#5fa8d0', deep: '#4483b0', accent: '#fff3df', decor: 'reed', view: ['ocean', 'kites', 'bubble'] },
  { name: 'Summit', animals: ['fox', 'owl', 'bunny', 'cat', 'bear', 'owl', 'bunny'], rules: ['wind', 'sun', 'cloud'],
    tune: { TOO_FAST: 2, BEAM: 0.4, PUSH: 0.6 },
    ground: '#a7b4c9', deep: '#7f8dab', accent: '#ffffff', decor: 'pine', view: ['peaks', 'birds', 'snow'] },
  // --- The raccoon, who sleeps last
  { name: 'Hollow', animals: ['raccoon', 'fox', 'bunny', 'owl', 'bear'], rules: ['raccoon'],
    ground: '#7aa86f', deep: '#57835c', accent: '#e9f0a8', decor: 'tree', view: ['forest', 'constellation', 'firefly'] },
  { name: 'Thicket', animals: ['cat', 'frog', 'bear', 'raccoon', 'fox', 'bunny'], rules: ['raccoon', 'frog'],
    tune: { TOO_FAST: 2.1 },
    ground: '#5d9b78', deep: '#437a65', accent: '#ffe3a0', decor: 'mushroom', view: ['forest', 'lanterns', 'firefly'] },
  { name: 'Bramble', animals: ['bunny', 'raccoon', 'owl', 'cat', 'bear', 'fox', 'bunny'], rules: ['raccoon', 'wind', 'cloud'],
    tune: { TOO_FAST: 2, BEAM: 0.4 },
    ground: '#8f7f5e', deep: '#6e6048', accent: '#f4b8c4', decor: 'flower', view: ['blossom', 'birds', 'leaf'] },
  { name: 'Moss', animals: ['frog', 'cat', 'owl', 'raccoon', 'bear', 'fox', 'bunny'], rules: ['raccoon', 'frog', 'cloud'],
    tune: { TOO_FAST: 1.95, BEAM: 0.38 },
    ground: '#86a94f', deep: '#64863f', accent: '#f6f3b0', decor: 'mushroom', view: ['marsh', 'constellation', 'firefly'] },
  { name: 'Lantern', animals: ['fox', 'bear', 'raccoon', 'bunny', 'cat', 'raccoon', 'owl'], rules: ['raccoon', 'sun', 'cloud'],
    tune: { TOO_FAST: 1.95, BEAM: 0.38 },
    ground: '#d98a5a', deep: '#b06548', accent: '#ffe08a', decor: 'tree', view: ['town', 'lanterns', 'spark'] },
  // --- Everything drifts
  { name: 'Drift', animals: ['owl', 'frog', 'fox', 'bear', 'cat', 'bunny', 'owl'], rules: ['wind', 'sun', 'frog'],
    tune: { TOO_FAST: 1.95, BEAM: 0.38, WARM: 5.2 },
    ground: '#c8a2e0', deep: '#9b77ba', accent: '#fff3df', decor: 'crystal', view: ['islands', 'rings', 'petal'] },
  { name: 'Echo', animals: ['frog', 'bear', 'raccoon', 'cat', 'fox', 'frog', 'bunny'], rules: ['raccoon', 'frog', 'cloud', 'wind'],
    tune: { TOO_FAST: 1.95, BEAM: 0.38 },
    ground: '#6fb0a8', deep: '#4d8a88', accent: '#ffd0b0', decor: 'rock', view: ['canyon', 'nebula', 'dust'] },
  { name: 'Tide', animals: ['bunny', 'frog', 'owl', 'cat', 'raccoon', 'fox', 'bear'], rules: ['raccoon', 'frog', 'sun', 'cloud'],
    tune: { TOO_FAST: 1.9, BEAM: 0.38 },
    ground: '#4f9fc4', deep: '#3a7ca3', accent: '#ffe0c2', decor: 'coral', view: ['reef', 'twin', 'bubble'] },
  { name: 'Cavern', animals: ['frog', 'fox', 'owl', 'bear', 'frog', 'cat', 'bunny'], rules: ['wind', 'frog', 'sun', 'cloud'],
    tune: { TOO_FAST: 1.9, BEAM: 0.37, CROAK: 5.8 },
    ground: '#8274a8', deep: '#5f5485', accent: '#9fe8e0', decor: 'crystal', view: ['crystals', 'twin', 'spark'] },
  { name: 'Mirage', animals: ['cat', 'frog', 'bear', 'raccoon', 'fox', 'frog', 'owl'], rules: ['raccoon', 'frog', 'sun', 'wind'],
    tune: { TOO_FAST: 1.88, BEAM: 0.37, CROAK: 5.8, WARM: 5.2 },
    ground: '#ecb873', deep: '#c98f56', accent: '#8fd0c0', decor: 'cactus', view: ['dunes', 'twin', 'dust'] },
  // --- The longest nights
  { name: 'Nebula', animals: ['frog', 'bunny', 'fox', 'raccoon', 'cat', 'frog', 'bear'], rules: ['raccoon', 'frog', 'sun', 'cloud', 'wind'],
    tune: { TOO_FAST: 1.85, BEAM: 0.36, CROAK: 5.7, WARM: 5.2 },
    ground: '#c475b4', deep: '#98528f', accent: '#ffe6a8', decor: 'mushroom', view: ['islands', 'nebula', 'spark'] },
  { name: 'Orbit', animals: ['bear', 'frog', 'cat', 'fox', 'owl', 'frog', 'bunny', 'raccoon'], rules: ['raccoon', 'frog', 'sun', 'cloud'],
    tune: { SLEEP: 2.7, TOO_FAST: 1.85, BEAM: 0.36, WARM: 6.3, COVER: 1.9 },
    ground: '#6c8fd6', deep: '#4e6cb0', accent: '#ffd18a', decor: 'rock', view: ['canyon', 'rings', 'spark'] },
  { name: 'Eclipse', animals: ['fox', 'frog', 'bunny', 'raccoon', 'bear', 'frog', 'cat', 'owl'], rules: ['raccoon', 'frog', 'sun', 'cloud', 'wind'],
    tune: { SLEEP: 2.7, TOO_FAST: 1.85, BEAM: 0.36, WARM: 6.3, COVER: 1.8, PUSH: 0.5 },
    ground: '#5a5480', deep: '#3f3a63', accent: '#ffb86a', decor: 'rock', view: ['volcano', 'twin', 'ember'] },
  { name: 'Solstice', animals: ['frog', 'cat', 'raccoon', 'frog', 'bear', 'owl', 'frog', 'fox'], rules: ['raccoon', 'frog', 'sun', 'cloud', 'wind'],
    tune: { SLEEP: 2.7, TOO_FAST: 1.83, BEAM: 0.36, WARM: 6.3, COVER: 1.8, PUSH: 0.5 },
    ground: '#e88f6a', deep: '#bf6656', accent: '#fff0b0', decor: 'cactus', view: ['town', 'aurora', 'snow'] },
  { name: 'Hush', animals: ['frog', 'raccoon', 'bunny', 'frog', 'owl', 'raccoon', 'frog', 'bear'], rules: ['raccoon', 'frog', 'sun', 'cloud', 'wind'],
    tune: { SLEEP: 2.7, TOO_FAST: 1.82, BEAM: 0.36, WARM: 6.4, COVER: 1.7, PUSH: 0.55 },
    ground: '#8fa8f0', deep: '#6a7fcb', accent: '#fff3df', decor: 'crystal', view: ['ocean', 'constellation', 'spark'] },
];

// The rule a planet is the first to use, if any. It gets a tutorial.
export function newRule(index) {
  const seen = new Set(PLANETS.slice(0, index).flatMap((p) => p.rules));
  return PLANETS[index].rules.find((r) => !seen.has(r)) ?? null;
}

export const worldOf = (index) => WORLDS[Math.floor(index / 5)];
