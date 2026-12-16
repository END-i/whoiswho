// Іконки й заставка застосунків з public/icons/icon.svg → mobile/assets. Запуск: npm run icons:app
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/icons/icon.svg', import.meta.url), 'utf8');
const font = readFileSync(new URL('../public/fonts/nunito-latin.woff2', import.meta.url)).toString('base64');
const FILL = 'linear-gradient(135deg,#FF9A3D,#E8467A)';
// Android: тло — окремим кольором (app.config.ts), тут лише самі карти
const cards = svg.replace(/\s*<rect width="512" height="512"[^>]*>|\s*<circle cx="(?:420|70)"[^>]*>/g, '');
const OUT = [
  { file: 'icon.png', size: 1024, pad: 0, bg: FILL }, // App Store: без прозорості, кути заокруглює iOS
  { file: 'adaptive.png', size: 1024, pad: 0.17, art: cards }, // Android показує лише центральні ~66%
  { file: 'splash.png', size: 640, pad: 0, round: true },
  { file: 'store-icon.png', size: 512, pad: 0, bg: FILL }, // Google Play
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, pad, bg = 'transparent', round, art = svg } of OUT) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${font})}
    html,body{margin:0;background:${bg}} .w{width:${size}px;height:${size}px;display:grid;place-items:center}
    svg{display:block;width:${size * (1 - pad * 2)}px;height:${size * (1 - pad * 2)}px;${round ? 'border-radius:22%' : ''}}</style><div class="w">${art}</div>`);
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(new URL(`../mobile/assets/${file}`, import.meta.url), await page.screenshot({ type: 'png', omitBackground: true }));
  console.log('✓', file);
}
await browser.close();
