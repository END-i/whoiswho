// Набори питань іншими мовами (src/data/packs/<мова>/*.json) — окремими шматками збірки: українська гра їх не завантажує,
// а кожна мова вантажить лише свої. Офлайн вони все одно є — service worker кешує всі шматки збірки.
const loaders = import.meta.glob('./data/packs/*/*.json', { import: 'default' });

/** Файли наборів мовою lang: { 'family.json': дані, … }; немає перекладу — {}. */
export async function loadLangFiles(lang) {
  const mine = Object.entries(loaders).filter(([f]) => f.split('/').at(-2) === lang);
  const entries = await Promise.all(mine.map(async ([f, load]) => [f.split('/').pop(), await load()]));
  return Object.fromEntries(entries);
}
