/** 1.12.1 → 11201: номер збірки для магазинів, росте разом з версією гри (package.json у корені). */
export function buildNumber(version: string): number {
  const m = /^(\d+)\.(\d{1,2})\.(\d{1,2})$/.exec(version);
  if (!m) throw new Error(`Версія «${version}» — не x.y.z з y і z до 99`);
  return Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
}
