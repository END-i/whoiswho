// Набори питань з src/data/packs для тестів: { назва файлу: вміст }.
// langFiles — усі мови: uk — src/data/packs, інші — src/data/packs/<мова> (ті самі файли, ті самі id).
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const read = (dir) => (existsSync(dir) ? Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => [f, JSON.parse(readFileSync(new URL(f, dir), 'utf8'))])) : {});
const PACKS = new URL('../src/data/packs/', import.meta.url);
export const packFiles = read(PACKS);
export const langFiles = {
  uk: packFiles,
  ...Object.fromEntries(readdirSync(PACKS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => [d.name, read(new URL(`${d.name}/`, PACKS))])),
};
export const ruFiles = langFiles.ru || {};
export const family = packFiles['family.json'];
export const allQuestions = Object.values(packFiles).flatMap((p) => p.questions);
export const questionsOf = (lang) => Object.values(langFiles[lang] || {}).flatMap((p) => p.questions);
export const allRuQuestions = questionsOf('ru');
