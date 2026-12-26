import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
const out = '../deliverables/qa/mobile-fp'; mkdirSync(out, { recursive: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const logs = []; page.on('console', m => { if (['error','warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); }); page.on('pageerror', e => logs.push('[pageerror] ' + e.message));
await page.goto('http://127.0.0.1:4188/', { waitUntil: 'load' });
await page.waitForFunction(() => document.getElementById('loader')?.hidden, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(3200);
const hero = await page.evaluate(() => ({ fp: getComputedStyle(document.querySelector('.hero__cta-fp')).display, about: getComputedStyle(document.querySelector('.hero__cta-about')).display }));
await page.screenshot({ path: `${out}/01-hero-mobile.png` });
await page.locator('[data-action="fp-enter"]').click(); await page.waitForTimeout(1100);
const enter = await page.evaluate(() => ({ fp: window.__workshopDebug.firstPerson, body: document.body.classList.contains('is-fp'), touch: getComputedStyle(document.querySelector('.fp-touch')).display, bar: getComputedStyle(document.querySelector('.fp-hud__bar')).display, pos: window.__workshopDebug.camera.position.toArray().map(v=>+v.toFixed(2)) }));
await page.screenshot({ path: `${out}/02-fp-mobile.png` });
// joystick drag
const sb = await page.locator('[data-ref="fpStick"]').boundingBox();
await page.mouse.move(sb.x + sb.width/2, sb.y + sb.height/2);
await page.mouse.down();
await page.mouse.move(sb.x + sb.width/2, sb.y + sb.height/2 - 42, { steps: 5 });
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/03-joystick.png` });
await page.mouse.up(); await page.waitForTimeout(250);
const moved = await page.evaluate(() => window.__workshopDebug.camera.position.toArray().map(v=>+v.toFixed(2)));
// drag look on canvas (right-middle area)
const yaw0 = await page.evaluate(() => window.__workshopDebug.camera.rotation.y);
await page.mouse.move(300, 420); await page.mouse.down(); await page.mouse.move(210, 420, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(250);
const yaw1 = await page.evaluate(() => window.__workshopDebug.camera.rotation.y);
// crouch toggle
await page.locator('[data-ref="fpCrouchBtn"]').click(); await page.waitForTimeout(650);
const eyeCrouch = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
await page.locator('[data-ref="fpCrouchBtn"]').click(); await page.waitForTimeout(650);
const eyeStand = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
// mode cycle
const mode0 = await page.locator('[data-fp-mode-label]').innerText();
await page.locator('[data-ref="fpModeBtn"]').click(); await page.waitForTimeout(300);
const mode1 = await page.locator('[data-fp-mode-label]').innerText();
// fire
await page.locator('[data-ref="fpFireBtn"]').click(); await page.waitForTimeout(500);
const count = await page.evaluate(() => ({ n: window.__workshopDebug.launchCount, txt: document.querySelector('.fp-touch__count')?.textContent }));
// jump
await page.locator('[data-action="fp-jump"]').click(); await page.waitForTimeout(330);
const jumpY = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
await page.waitForTimeout(700);
// exit via topbar overview
await page.locator('.fp-touch__exit').click(); await page.waitForTimeout(1100);
const exit = await page.evaluate(() => ({ fp: window.__workshopDebug.firstPerson, body: document.body.classList.contains('is-fp'), hero: !document.querySelector('.hero').classList.contains('is-hidden') }));
await page.screenshot({ path: `${out}/04-exit-mobile.png` });
console.log(JSON.stringify({ hero, enter, moved, yaw0: +yaw0.toFixed(2), yaw1: +yaw1.toFixed(2), eyeCrouch, eyeStand, mode0, mode1, count, jumpY, exit, logs }));
await browser.close();
