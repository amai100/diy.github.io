import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const exe = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4188/";
mkdirSync("../deliverables/share-raw", { recursive: true });

const browser = await chromium.launch({
  executablePath: exe,
  headless: true,
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
});

async function shot({ width, height, out, cam, dsf = 1 }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => document.getElementById("loader")?.hidden, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3500);
  await page.evaluate(() => {
    for (const sel of ["#ui-root", "#loader", ".hotspot-layer"]) {
      const el = document.querySelector(sel);
      if (el) el.style.display = "none";
    }
  });
  if (cam) {
    await page.evaluate((cam) => window.__workshopDebug?.setCamera(cam.pos, cam.target, cam.fov), cam);
    await page.waitForTimeout(700);
  }
  await page.locator("#stage canvas").screenshot({ path: out });
  await ctx.close();
}

// Clean view for fallback (same as overview, 16:9)
await shot({ width: 1440, height: 900, out: "../deliverables/share-raw/fallback-raw.png" });

// OG framing: room on the right two thirds, dark left third for the typography.
await shot({
  width: 1200,
  height: 630,
  out: "../deliverables/share-raw/og-raw.png",
  cam: { pos: [13.6, 8.1, 16.2], target: [-3.0, 1.8, 0.0], fov: 31 },
});

await browser.close();
