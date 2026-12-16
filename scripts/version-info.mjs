// Версія для екрана «Про гру»: номер з package.json, дата збірки, коміт (Cloudflare Pages дає CF_PAGES_COMMIT_SHA).
// Спільне для сайту (vite.config.js) і застосунків (vite.app.config.js).
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

export function versionInfo() {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  let commit = process.env.CF_PAGES_COMMIT_SHA?.slice(0, 7);
  if (!commit) try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { commit = ''; }
  return { __APP_VERSION__: JSON.stringify(pkg.version), __BUILD_DATE__: JSON.stringify(new Date().toISOString()), __COMMIT__: JSON.stringify(commit) };
}
