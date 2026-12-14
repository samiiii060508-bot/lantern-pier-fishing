// The fourteen fish of Lantern Pier. Rarity runs 1 (common) to 5 (legendary);
// `zone` is the cast distance the fish favours (0 shore, 1 mid-water, 2 deep),
// `when` the part of the day it bites best, `weather` a bonus condition.
export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['', '#b8c4ce', '#7fd08c', '#5ab0e6', '#b07fe8', '#f5c542'];

export const SPECIES = [
  { id: 'minnow',   name: 'Silver Minnow',   rarity: 1, kg: [0.05, 0.4],  value: 3,   zone: 0, when: 'day',   color: '#cfd8dc', fin: '#90a4ae', fight: 0.25 },
  { id: 'perch',    name: 'Sun Perch',       rarity: 1, kg: [0.2, 1.1],   value: 6,   zone: 0, when: 'day',   color: '#f2c14e', fin: '#e07b39', fight: 0.35 },
  { id: 'carp',     name: 'Moss Carp',       rarity: 1, kg: [0.8, 3.5],   value: 9,   zone: 1, when: 'any',   color: '#8a9a5b', fin: '#5f7052', fight: 0.5 },
  { id: 'catfish',  name: 'Whisker Catfish', rarity: 2, kg: [1.5, 6.0],   value: 16,  zone: 1, when: 'night', color: '#5d6d7e', fin: '#34495e', fight: 0.65 },
  { id: 'trout',    name: 'Rainbow Trout',   rarity: 2, kg: [0.4, 2.2],   value: 18,  zone: 1, when: 'dawn',  color: '#7fb3d5', fin: '#e5989b', fight: 0.7 },
  { id: 'pike',     name: 'Reed Pike',       rarity: 2, kg: [1.0, 4.5],   value: 20,  zone: 0, when: 'dusk',  color: '#6b8e4e', fin: '#3d5a2e', fight: 0.8 },
  { id: 'koi',      name: 'Lantern Koi',     rarity: 3, kg: [0.6, 3.0],   value: 45,  zone: 1, when: 'dusk',  color: '#f6f0e6', fin: '#e4572e', fight: 0.75 },
  { id: 'eel',      name: 'Glass Eel',       rarity: 3, kg: [0.3, 1.8],   value: 52,  zone: 2, when: 'night', color: '#a8d8ea', fin: '#5e8ca8', fight: 0.9 },
  { id: 'sturgeon', name: 'Old Sturgeon',    rarity: 3, kg: [5.0, 18.0],  value: 70,  zone: 2, when: 'any',   color: '#7d8590', fin: '#4a5058', fight: 1.1 },
  { id: 'moonfish', name: 'Moonfish',        rarity: 4, kg: [0.8, 2.6],   value: 130, zone: 2, when: 'night', color: '#e8e4f5', fin: '#9b8fd4', fight: 1.0 },
  { id: 'ember',    name: 'Ember Salmon',    rarity: 4, kg: [1.2, 4.0],   value: 150, zone: 2, when: 'dawn',  color: '#e8836b', fin: '#b3402a', fight: 1.2 },
  { id: 'storm',    name: 'Storm Ray',       rarity: 4, kg: [3.0, 9.0],   value: 175, zone: 2, when: 'rain',  color: '#4a5a8a', fin: '#2e3a5c', fight: 1.3 },
  { id: 'golden',   name: 'Golden Arowana',  rarity: 5, kg: [1.0, 3.2],   value: 420, zone: 1, when: 'dusk',  color: '#f5c542', fin: '#c78f1b', fight: 1.4 },
  { id: 'levi',     name: 'Pier Leviathan',  rarity: 5, kg: [12.0, 30.0], value: 650, zone: 2, when: 'night', color: '#2e6f6a', fin: '#17403d', fight: 1.8 },
];

/** Weighted pick for a bite: cast zone, time of day, weather and bait luck all tilt the odds. */
export function rollSpecies(rng, zone, phase, weather, luck) {
  const weights = SPECIES.map((s) => {
    let w = [0, 100, 55, 22, 7, 1.6][s.rarity];
    if (s.zone === zone) w *= 2.4; else if (Math.abs(s.zone - zone) === 2) w *= 0.25;
    if (s.when === phase) w *= 2.6;
    else if (s.when === 'rain' && weather === 'rain') w *= 6;
    else if (s.when !== 'any' && s.when !== 'rain') w *= 0.45;
    if (weather === 'rain' && s.rarity >= 3) w *= 1.5;
    w *= 1 + luck * (s.rarity - 1) * 0.55;
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

/** A caught fish: weight skewed small, value scales with weight. */
export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.6);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const sizeFactor = 0.6 + 1.1 * t;
  return { species, kg, value: Math.max(1, Math.round(species.value * sizeFactor)) };
}
