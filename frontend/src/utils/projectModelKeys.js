/** Map a portfolio cover image URL to a built-in procedural preview key. */
export function resolveProjectModelKey(project) {
  const url = project?.image_url || '';
  if (url.includes('colombo-house')) return 'colombo_house';
  if (url.includes('wildculture')) return 'wild_culture';
  if (url.includes('yala-leopard')) return 'yala_leopard';
  if (url.includes('gaga-bees')) return 'gaga_bees';
  if (url.includes('sky-sea')) return 'sky_sea';
  if (url.includes('bokundara')) return 'bokundara';
  if (url.includes('galle-estate')) return 'galle_estate';
  if (url.includes('dananjaya')) return 'dananjaya';
  if (url.includes('kethaka-aga')) return 'kethaka_aga';
  if (url.includes('kegalle-bathroom')) return 'kegalle_bathroom';
  return null;
}

/** Map a tracked active project to the closest built-in preview model. */
export function resolveTrackProjectModelKey(project) {
  const title = (project?.title || '').toLowerCase();
  if (title.includes('kethaka')) return 'kethaka_aga';
  if (title.includes('hikkaduwa') || title.includes('godagama') || title.includes('timber-decked')) {
    return 'dananjaya';
  }
  if (title.includes('kegalle') || title.includes('bathroom')) return 'kegalle_bathroom';
  if (title.includes('bokundara')) return 'bokundara';
  if (title.includes('colombo') || title.includes('cinnamon')) return 'colombo_house';
  if (title.includes('wild culture') || title.includes('wildculture')) return 'wild_culture';
  if (title.includes('yala')) return 'yala_leopard';
  if (title.includes('gaga')) return 'gaga_bees';
  if (title.includes('sky sea') || title.includes('arugambay')) return 'sky_sea';
  if (title.includes('galle')) return 'galle_estate';

  const byDiscipline = {
    luxury_pool: 'sky_sea',
    renovation: 'kegalle_bathroom',
    custom_build: 'colombo_house',
    landscaping: 'galle_estate',
  };
  return byDiscipline[project?.discipline] || null;
}
