/**
 * Lightweight track/preview key helpers (no Three.js imports).
 * Every seeded portfolio cover must resolve to a key that exists in PROJECT_PREVIEW_MODELS.
 */

export const BUILTIN_MODEL_KEYS = [
  'colombo_house',
  'wild_culture',
  'yala_leopard',
  'gaga_bees',
  'sky_sea',
  'bokundara',
  'galle_estate',
  'dananjaya',
  'kethaka_aga',
  'kegalle_bathroom',
];

const IMAGE_KEY_RULES = [
  ['colombo-house', 'colombo_house'],
  ['wildculture', 'wild_culture'],
  ['yala-leopard', 'yala_leopard'],
  ['gaga-bees', 'gaga_bees'],
  ['sky-sea', 'sky_sea'],
  ['bokundara', 'bokundara'],
  ['galle-estate', 'galle_estate'],
  ['dananjaya', 'dananjaya'],
  ['kethaka-aga', 'kethaka_aga'],
  ['kegalle-bathroom', 'kegalle_bathroom'],
  ['sentido-heritance', 'sky_sea'],
];

const TITLE_KEY_RULES = [
  [/kethaka/i, 'kethaka_aga'],
  [/kegalle|bathroom/i, 'kegalle_bathroom'],
  [/bokundara/i, 'bokundara'],
  [/wild\s*culture/i, 'wild_culture'],
  [/yala\s*leopard|yala/i, 'yala_leopard'],
  [/gaga\s*bees/i, 'gaga_bees'],
  [/sky\s*sea|arugambay/i, 'sky_sea'],
  [/galle/i, 'galle_estate'],
  [/godagama|timber|dananjaya|hikkaduwa/i, 'dananjaya'],
  [/sentido|heritance|negombo/i, 'sky_sea'],
  [/colombo|cinnamon|moratuwa|two-?storey/i, 'colombo_house'],
];

const DISCIPLINE_DEFAULT_KEY = {
  luxury_pool: 'sky_sea',
  renovation: 'kegalle_bathroom',
  custom_build: 'colombo_house',
  landscaping: 'galle_estate',
};

export function resolveProjectModelKey(project) {
  if (!project) return null;

  const url = String(project.image_url || '').toLowerCase();
  for (const [needle, key] of IMAGE_KEY_RULES) {
    if (url.includes(needle)) return key;
  }

  const title = String(project.title || '');
  for (const [pattern, key] of TITLE_KEY_RULES) {
    if (pattern.test(title)) return key;
  }

  return DISCIPLINE_DEFAULT_KEY[project.discipline] || null;
}

/** Map a tracked active project to the closest built-in preview model. */
export function resolveTrackProjectModelKey(project) {
  if (!project) return null;

  const fromPortfolioRules = resolveProjectModelKey({
    ...project,
    image_url: project.image_url || '',
  });
  if (fromPortfolioRules) return fromPortfolioRules;

  return DISCIPLINE_DEFAULT_KEY[project.discipline] || 'colombo_house';
}
