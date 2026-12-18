// Словники інтерфейсу для тестів: { мова: словник } з усіх файлів src/i18n/<мова>.js.
import { readdirSync } from 'node:fs';

const dir = new URL('../src/i18n/', import.meta.url);
export const DICTS = Object.fromEntries(await Promise.all(readdirSync(dir).filter((f) => f.endsWith('.js')).sort()
  .map(async (f) => [f.slice(0, -3), (await import(new URL(f, dir))).default])));
