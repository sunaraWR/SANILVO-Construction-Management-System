/** Construction resource taxonomy — shared with seed data */
const RESOURCE_TYPE_KEYS = [
  'labor_skilled',
  'labor_general',
  'labor_professional',
  'material_raw',
  'material_finished',
  'equipment_heavy',
  'equipment_tools',
  'financial_budget',
  'schedule_milestone',
  'other',
];

const LEGACY_RESOURCE_TYPES = {
  machinery: 'equipment_heavy',
  equipment: 'equipment_tools',
  labor_crew: 'labor_general',
};

function normalizeResourceType(type) {
  return LEGACY_RESOURCE_TYPES[type] || type;
}

function isValidResourceType(type) {
  const normalized = normalizeResourceType(type);
  return RESOURCE_TYPE_KEYS.includes(normalized);
}

function generateResourceIdentifier(type) {
  const suffix = normalizeResourceType(type).split('_').pop().slice(0, 4).toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase();
  return `RS-${suffix}-${stamp}`;
}

module.exports = {
  RESOURCE_TYPE_KEYS,
  LEGACY_RESOURCE_TYPES,
  normalizeResourceType,
  isValidResourceType,
  generateResourceIdentifier,
};
