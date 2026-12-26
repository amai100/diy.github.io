import { chromium } from "playwright-core";
import { mkdirSync, copyFileSync, existsSync } from "node:fs";

const exe = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4190/";
const out = "../deliverables/final";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: exe,
  headless: true,
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
});

// 1) loader (block the main bundle so the inline loader stays visible)
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.route("**/assets/index-*.js", (r) => r.abort());
  await p.goto(BASE, { waitUntil: "domcontentloaded" }).catch(() => {});
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/02-loader.png` });
  await ctx.close();
}

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`);
});
page.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
const ready = async (p) => {
  await p.goto(BASE, { waitUntil: "load" });
  await p.waitForFunction(() => document.getElementById("loader")?.hidden, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(3500);
};
await ready(page);
await page.screenshot({ path: `${out}/01-hero.png` });

// 2) first-person: entry, jump at the tall shelf, fire topspin
await page.locator('[data-action="fp-enter"]').click();
await page.waitForTimeout(1000);
await page.screenshot({ path: `${out}/03-first-person.png` });
await page.evaluate(() => window.__workshopDebug.setFirstPersonView([-2.9, 0, 2.2], 0.9, 0.05));
await page.waitForTimeout(400);
await page.keyboard.press("Space");
await page.waitForTimeout(360);
await page.screenshot({ path: `${out}/04-first-person-jump.png` });
await page.waitForTimeout(750);
await page.evaluate(() => window.__workshopDebug.setFirstPersonView([4.28, 0, 2.15], 0, -0.22));
await page.waitForTimeout(450);
await page.keyboard.press("1");
await page.waitForTimeout(180);
await page.keyboard.press("f");
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/05-first-person-launch.png` });
await page.waitForTimeout(250);
await page.keyboard.press("Escape");
await page.waitForTimeout(2200);

// 3) about
await page.locator('[data-nav="workbench"]').click();
await page.waitForTimeout(1900);
await page.screenshot({ path: `${out}/06-workbench.png` });
await page.locator('[data-ref="drawerClose"]').click();
await page.waitForTimeout(1400);

// 4) archive list + 002 detail
await page.locator('[data-nav="archive"]').click();
await page.waitForTimeout(1900);
await page.locator('[data-ref="drawerScroll"]').evaluate((el) => { el.scrollTop = 560; });
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/07-archive-002.png` });
await page.locator('[data-action="open-project"][data-project="gps-tracker"]').click();
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/08-locator-detail.png` });
await page.locator('[data-ref="drawerClose"]').click();
await page.waitForTimeout(1500);

// 5) launcher panel + clean three-mode flight frames (symmetric curves)
await page.locator('[data-nav="launcher"]').click();
await page.waitForTimeout(1900);
await page.screenshot({ path: `${out}/09-launcher-panel.png` });
await page.locator('[data-ref="drawerClose"]').click();
await page.waitForTimeout(1400);
await page.evaluate(() => {
  for (const sel of ["#ui-root", ".hotspot-layer"]) {
    const el = document.querySelector(sel);
    if (el) el.style.display = "none";
  }
});
await page.evaluate(() => window.__workshopDebug.setCamera([6.55, 2.85, 6.1], [3.75, 1.22, 1.6], 34));
await page.waitForTimeout(800);
const modeShots = [];
for (const mode of ["topspin", "flat", "backspin"]) {
  await page.evaluate((m) => window.__workshopDebug.setLaunchMode(m), mode);
  await page.waitForTimeout(420);
  await page.evaluate(() => window.__workshopDebug.triggerLaunch());
  // deterministic sample: stop when the new ball reaches the same horizontal
  // distance for all three modes (so the up/flat/down gap is comparable)
  await page
    .waitForFunction(
      () => {
        const d = window.__workshopDebug;
        const bs = d.scene.getObjectsByProperty("name", "launch-ball");
        const b = bs[bs.length - 1];
        return !!b && b.position.z >= 2.82;
      },
      { timeout: 5000 }
    )
    .catch(() => {});
  await page.evaluate(() => window.__workshopDebug.pause());
  const info = await page.evaluate(() => {
    const d = window.__workshopDebug;
    const bs = d.scene.getObjectsByProperty("name", "launch-ball");
    const b = bs[bs.length - 1];
    return b ? { pos: b.position.toArray().map((v) => +v.toFixed(2)), screen: d.project(b.position.x, b.position.y, b.position.z) } : null;
  });
  console.log("mode", mode, JSON.stringify(info));
  const shot = `${out}/mode-${mode}.png`;
  await page.screenshot({ path: shot });
  modeShots.push(shot);
  await page.evaluate(() => window.__workshopDebug.resume());
  await page.waitForTimeout(900);
}
await page.evaluate(() => {
  for (const sel of ["#ui-root", ".hotspot-layer"]) {
    const el = document.querySelector(sel);
    if (el) el.style.display = "";
  }
});

// 6) resources + contact
await page.locator('[data-nav="resources"]').click();
await page.waitForTimeout(1900);
await page.screenshot({ path: `${out}/11-resources.png` });
await page.locator('[data-nav="contact"]').click();
await page.waitForTimeout(1900);
await page.screenshot({ path: `${out}/12-contact.png` });
await page.locator('[data-ref="drawerClose"]').click();
await page.waitForTimeout(1400);

// 7) clean 3D close-ups
await page.evaluate(() => {
  for (const sel of ["#ui-root", ".hotspot-layer"]) {
    const el = document.querySelector(sel);
    if (el) el.style.display = "none";
  }
});
const cams = [
  ["13-launcher-mechanism", [6.4, 2.05, 3.4], [4.35, 1.36, 1.12], 26],
  ["14-printer-filament", [3.1, 1.55, -2.15], [3.43, 1.22, -3.24], 28],
  ["15-clock", [2.18, 3.32, 0.1], [2.18, 3.35, -3.7], 26],
  ["16-seal", [0.7, 3.56, 0.0], [0.7, 3.56, -3.66], 20],
  ["17-window-corner", [-1.2, 3.2, 0.2], [4.2, 2.7, -3.7], 34],
];
for (const [name, pos, target, fov] of cams) {
  await page.evaluate(([p, t, f]) => window.__workshopDebug.setCamera(p, t, f), [pos, target, fov]);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}.png` });
}
await page.evaluate(() => {
  for (const sel of ["#ui-root", ".hotspot-layer"]) {
    const el = document.querySelector(sel);
    if (el) el.style.display = "";
  }
});

// 8) mobile
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await ready(p);
  await p.screenshot({ path: `${out}/18-mobile-overview.png` });
  await p.locator('[data-ref="menuBtn"]').click();
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/19-mobile-menu.png` });
  await p.locator('[data-menu-link="launcher"]').click();
  await p.waitForTimeout(2100);
  await p.screenshot({ path: `${out}/20-mobile-launcher.png` });
  await ctx.close();
}

console.log("logs:", logs.join(" | ") || "none");
await browser.close();
