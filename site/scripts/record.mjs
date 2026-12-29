import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const exe = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4190/";
const raw = "../deliverables/video/raw";
mkdirSync(raw, { recursive: true });

const browser = await chromium.launch({
  executablePath: exe,
  headless: true,
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
});

async function ready(page) {
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.getElementById("loader")?.hidden, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3200);
}

// ---------- 1) Full workshop tour (desktop, 1440x900) ----------
{
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: raw, size: { width: 1440, height: 900 } },
  });
  const page = await ctx.newPage();
  const video = page.video();
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(1600); // loader curtain
  await page.waitForFunction(() => document.getElementById("loader")?.hidden, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3300); // intro glide + settle

  // slow orbit drag
  await page.mouse.move(620, 470);
  await page.mouse.down();
  await page.mouse.move(840, 420, { steps: 22 });
  await page.mouse.up();
  await page.waitForTimeout(900);

  // first-person: enter, walk, jump, fire the three modes, exit
  await page.locator('[data-action="fp-enter"]').click();
  await page.waitForTimeout(1300);
  await page.keyboard.down("w");
  await page.waitForTimeout(1000);
  await page.keyboard.up("w");
  await page.waitForTimeout(400);
  await page.mouse.move(700, 460);
  await page.mouse.down();
  await page.mouse.move(560, 440, { steps: 16 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  await page.keyboard.press("Space");
  await page.waitForTimeout(900);
  for (const [key, wait] of [["1", 700], ["2", 700], ["3", 700]]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(wait);
    await page.keyboard.press("f");
    await page.waitForTimeout(1250);
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(2100);

  // about
  await page.locator('[data-nav="workbench"]').click();
  await page.waitForTimeout(2300);
  await page.locator('[data-ref="drawerClose"]').click();
  await page.waitForTimeout(1500);

  // archive + 002 locator
  await page.locator('[data-nav="archive"]').click();
  await page.waitForTimeout(2000);
  await page.locator('[data-ref="drawerScroll"]').evaluate((el) => { el.scrollTop = 560; });
  await page.waitForTimeout(900);
  await page.locator('[data-action="open-project"][data-project="gps-tracker"]').click();
  await page.waitForTimeout(2100);
  await page.locator('[data-ref="drawerClose"]').click();
  await page.waitForTimeout(1500);

  // launcher panel: modes + launches
  await page.locator('[data-nav="launcher"]').click();
  await page.waitForTimeout(2100);
  for (const mode of ["topspin", "flat", "backspin"]) {
    await page.locator(`[data-action="launch-mode"][data-mode="${mode}"]`).click();
    await page.waitForTimeout(800);
    await page.locator('[data-action="launch"]').first().click();
    await page.waitForTimeout(1500);
  }
  await page.locator('[data-ref="drawerClose"]').click();
  await page.waitForTimeout(1400);

  // contact
  await page.locator('[data-nav="contact"]').click();
  await page.waitForTimeout(2300);
  await page.locator('[data-ref="drawerClose"]').click();
  await page.waitForTimeout(1600);

  await ctx.close();
  if (video) await video.saveAs(`${raw}/tour.webm`);
}

// ---------- 2) Launcher modes close-up clip (for slow-motion) ----------
{
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: raw, size: { width: 1440, height: 900 } },
  });
  const page = await ctx.newPage();
  const video = page.video();
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.getElementById("loader")?.hidden, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3400);
  await page.locator('[data-action="fp-enter"]').click();
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.__workshopDebug.setFirstPersonView([4.28, 0, 2.35], 0, -0.22));
  await page.waitForTimeout(600);
  for (const key of ["1", "2", "3"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(900);
    await page.keyboard.press("f");
    await page.waitForTimeout(1150);
  }
  await page.waitForTimeout(500);
  await ctx.close();
  if (video) await video.saveAs(`${raw}/modes.webm`);
}

await browser.close();
console.log("recorded raw videos in", raw);
