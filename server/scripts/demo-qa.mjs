/**
 * End-to-end demo QA for the upgraded site.
 *
 * Starts its own server on port 4198 with a disposable data directory
 * (server/.qa-data), so running this never touches the demo database on 4188.
 *
 * Run from server/:  npm run qa
 * Needs: built site/ (npm run build in site/), Edge or Chrome, and playwright-core.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workspaceDir = path.resolve(serverDir, "..");
const qaDataDir = path.join(serverDir, ".qa-data");
const shotDir = path.join(workspaceDir, "deliverables", "demo", "screenshots");
const reportPath = path.join(workspaceDir, "deliverables", "demo", "qa-report.json");
mkdirSync(shotDir, { recursive: true });

const PORT = Number(process.env.QA_PORT || 4198);
const BASE = `http://127.0.0.1:${PORT}`;
let ADMIN_USER = "admin";
const ADMIN_PASS = "gongfang2026";
const NEW_PASS = "QaPass!2026";
const QA_USERNAME = "qa.keeper";
const exe =
  process.env.BROWSER_EXE ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].find((candidate) => existsSync(candidate));

if (!exe) {
  console.error("No Chrome/Edge executable found. Set BROWSER_EXE.");
  process.exit(2);
}
if (!existsSync(path.join(workspaceDir, "site", "dist", "index.html"))) {
  console.error("site/dist/index.html is missing. Run `npm run build` in site/ first.");
  process.exit(2);
}

rmSync(qaDataDir, { recursive: true, force: true });

const results = [];
const consoleErrors = [];
let passed = 0;
let failed = 0;

function check(name, ok, detail = "") {
  const pass = Boolean(ok);
  results.push({ name, ok: pass, detail });
  if (pass) passed += 1;
  else failed += 1;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
}

function noteConsole(page, label) {
  const collect = [];
  // A browser extension installed in this environment occasionally logs this
  // third-party warning; it is not emitted by the app. Ignore only this exact
  // external message so real console errors/warnings still fail the run.
  const externalNoise = /\[reporter-pb\] fetch sample rate config failed/;
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") {
      if (externalNoise.test(msg.text())) return;
      const line = `[${label}] [${msg.type()}] ${msg.text()}`;
      collect.push(line);
      consoleErrors.push(line);
    }
  });
  page.on("pageerror", (error) => {
    const line = `[${label}] [pageerror] ${error.message}`;
    collect.push(line);
    consoleErrors.push(line);
  });
  return collect;
}

async function waitForServer() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/articles`);
      if (res.ok) return;
    } catch {
      /* not ready yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("QA server did not start within 20s");
}

const server = spawn(process.execPath, ["index.mjs"], {
  cwd: serverDir,
  env: { ...process.env, PORT: String(PORT), DATA_DIR: qaDataDir, SITE_URL: BASE },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (chunk) => {
  serverLog += chunk.toString();
});
server.stderr.on("data", (chunk) => {
  serverLog += chunk.toString();
});

let browser;
const contexts = [];
try {
  await waitForServer();
  browser = await chromium.launch({ executablePath: exe, headless: true, args: ["--disable-extensions"] });

  /* ====================================================================== *
   * 1. 3D home: Chinese + English
   * ====================================================================== */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 920 }, locale: "zh-CN" });
    contexts.push(ctx);
    const page = await ctx.newPage();
    const logs = noteConsole(page, "home-zh");
    await page.goto(`${BASE}/`, { waitUntil: "load", timeout: 30000 });
    await page.waitForFunction(
      () => {
        const loader = document.getElementById("loader");
        return loader && (loader.hidden || loader.classList.contains("is-done"));
      },
      { timeout: 30000 },
    );
    await page.waitForTimeout(2200);
    check("3D home (zh): title + html lang", (await page.title()).includes("DIY机器人工房") && (await page.evaluate(() => document.documentElement.lang)) === "zh-CN");
    const zhNav = await page.locator(".topnav__link").allInnerTexts();
    check("3D home (zh): seven nav links including 日志和写留言", zhNav.length === 7 && zhNav.some((text) => text.includes("日志")) && zhNav.some((text) => text.includes("写留言")));
    check("3D home (zh): language switch + message entry present", (await page.locator(".lang-switch").count()) === 1 && (await page.locator(".topnav__link--contact").getAttribute("href")) === "./contact");
    await page.locator('[data-nav="contact"]').click();
    await page.waitForTimeout(650);
    check("3D home (zh): contact drawer includes private-note CTA", (await page.locator(".contact-leave__btn").getAttribute("href")) === "./contact");
    await page.screenshot({ path: path.join(shotDir, "qa-01-home-zh.png") });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(450);
    const panelFooters = {};
    for (const zone of ["workbench", "archive", "launcher", "resources", "contact"]) {
      await page.locator(`[data-nav="${zone}"]`).click();
      await page.waitForSelector("#drawer.is-open", { timeout: 5000 });
      await page.waitForTimeout(420);
      panelFooters[zone] = await page.evaluate(() => ({
        meta: document.querySelector("#drawer .site-foot__meta")?.innerText.replace(/\s+/g, " ").trim() ?? "",
        legal: document.querySelector("#drawer .site-foot__legal")?.innerText.replace(/\s+/g, " ").trim() ?? "",
      }));
      await page.keyboard.press("Escape");
      await page.waitForTimeout(420);
    }
    check(
      "3D panels: every room panel ends with the shared credit + ICP block",
      Object.values(panelFooters).every((footer) => footer.meta.includes("© 2026") && footer.meta.includes("DIY机器人工房") && footer.legal.includes("粤ICP备XXXXXXXX号（示例占位）")),
      JSON.stringify(panelFooters),
    );
    await page.goto(`${BASE}/?lang=en`, { waitUntil: "load", timeout: 30000 });
    await page.waitForFunction(
      () => {
        const loader = document.getElementById("loader");
        return loader && (loader.hidden || loader.classList.contains("is-done"));
      },
      { timeout: 30000 },
    );
    await page.waitForTimeout(2000);
    check("3D home (en): English title + html lang", (await page.title()).includes("DIY Robot Workshop") && (await page.evaluate(() => document.documentElement.lang)) === "en");
    check("3D home (en): loading veil is localised", (await page.locator(".loader__title").innerText()) === "Lighting the workshop");
    const enHero = await page.evaluate(() => {
      const lines = Array.from(document.querySelectorAll(".hero__line"));
      return { lines: lines.length, fits: lines.every((line) => line.scrollWidth <= line.clientWidth + 1), widths: lines.map((line) => line.scrollWidth) };
    });
    check("3D home (en): long headline wraps in three lines and stays in its column", enHero.lines === 3 && enHero.fits, JSON.stringify(enHero));
    check("3D home (en): hero + nav translated", (await page.locator("#hero-title").innerText()).includes("Turn ideas") && (await page.locator(".topnav__link").allInnerTexts()).some((text) => text.includes("Journal")));
    check("3D home (en): message entry points to /en/contact", (await page.locator(".topnav__link--contact").getAttribute("href")) === "./en/contact");
    await page.locator('[data-nav="archive"]').click();
    await page.waitForTimeout(700);
    check("3D home (en): archive drawer is in English", (await page.locator("#drawer-title").innerText()).includes("Project Archive"));
    await page.screenshot({ path: path.join(shotDir, "qa-02-home-en.png") });
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await page.locator(".hero__cta-fp").click();
    await page.waitForTimeout(900);
    const fpEn = await page.evaluate(() => ({
      fp: window.__workshopDebug?.firstPerson,
      hud: document.querySelector(".fp-hud__bar")?.textContent || "",
      exit: document.querySelector(".fp-hud__exit")?.textContent || "",
    }));
    check("3D home (en): first-person HUD is translated", Boolean(fpEn.fp) && fpEn.hud.includes("First person") && fpEn.hud.includes("arrows to walk") && fpEn.exit.includes("Back to overview"), JSON.stringify({ fp: fpEn.fp }));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    check("3D home (zh/en): zero console errors/warnings", logs.length === 0, logs.slice(0, 3).join(" | "));
  }

  /* ====================================================================== *
   * 1b. Public header sound toggle + shared preference + wide framing
   * ====================================================================== */
  {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 900 }, locale: "zh-CN" });
    contexts.push(ctx);
    const page = await ctx.newPage();
    const logs = noteConsole(page, "sound-wide");
    await page.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(450);
    const portalHeader = await page.evaluate(() => {
      const rect = (selector) => {
        const node = document.querySelector(selector);
        if (!node) return null;
        const box = node.getBoundingClientRect();
        return [Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)];
      };
      return {
        rects: {
          brand: rect(".site-brand"),
          nav: rect(".site-nav"),
          sound: rect(".site-sound-btn"),
          lang: rect(".lang-switch"),
        },
        soundText: document.querySelector(".site-sound-btn")?.innerText.replace(/\s+/g, " ").trim(),
        pressed: document.querySelector(".site-sound-btn")?.getAttribute("aria-pressed"),
        navCount: document.querySelectorAll(".site-nav__link").length,
      };
    });
    check(
      "public header: the sound toggle is back beside the language switch",
      portalHeader.soundText === "声音：开" && portalHeader.pressed === "true" && portalHeader.navCount === 7 && portalHeader.rects.sound[2] > 80,
      JSON.stringify(portalHeader),
    );

    await page.locator(".site-sound-btn").click();
    await page.waitForTimeout(220);
    const offState = await page.evaluate(() => ({
      text: document.querySelector(".site-sound-btn")?.innerText.replace(/\s+/g, " ").trim(),
      pressed: document.querySelector(".site-sound-btn")?.getAttribute("aria-pressed"),
      storage: localStorage.getItem("workshop_sound"),
    }));
    await page.locator(".site-sound-btn").click();
    await page.waitForTimeout(500);
    const onState = await page.evaluate(() => ({
      text: document.querySelector(".site-sound-btn")?.innerText.replace(/\s+/g, " ").trim(),
      storage: localStorage.getItem("workshop_sound"),
      created: Boolean(window.__portalSoundDebug?.audioCreated),
      audioState: window.__portalSoundDebug?.audioState,
    }));
    check(
      "portal sound: toggle mutes, starts WebAudio on re-enable, and persists",
      offState.text === "声音：关" &&
        offState.pressed === "false" &&
        offState.storage === "off" &&
        onState.text === "声音：开" &&
        onState.storage === "on" &&
        onState.created &&
        onState.audioState === "running",
      JSON.stringify({ offState, onState }),
    );

    // Leave it muted so the 3D page has to pick the shared preference up.
    await page.locator(".site-sound-btn").click();
    await page.waitForTimeout(200);
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => {
        const loader = document.getElementById("loader");
        return loader && (loader.hidden || loader.classList.contains("is-done"));
      },
      { timeout: 60000 },
    );
    await page.waitForTimeout(1000);
    const wide = await page.evaluate(() => {
      const rect = (selector) => {
        const node = document.querySelector(selector);
        if (!node) return null;
        const box = node.getBoundingClientRect();
        return [Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)];
      };
      const hero = document.querySelector(".hero").getBoundingClientRect();
      const hotspots = [...document.querySelectorAll(".hotspot")].map((node) => node.getBoundingClientRect());
      return {
        rects: {
          brand: rect(".brand"),
          nav: rect(".topnav"),
          sound: rect(".tb-btn--sound"),
          lang: rect(".lang-switch"),
        },
        soundText: document.querySelector(".tb-btn--sound")?.innerText.replace(/\s+/g, " ").trim(),
        pressed: document.querySelector(".tb-btn--sound")?.getAttribute("aria-pressed"),
        storage: localStorage.getItem("workshop_sound"),
        fov: Number(window.__workshopDebug.camera.fov.toFixed(2)),
        heroTop: Math.round(hero.top),
        width: innerWidth,
        height: innerHeight,
        hotspotsInside:
          hotspots.length === 5 && hotspots.every((box) => box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight),
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    check(
      "3D home (1920x900): wide framing zooms in and lifts the hero; hotspots stay on-screen",
      wide.fov < 28.5 && wide.heroTop > 78 && wide.heroTop < wide.height * 0.4 && wide.hotspotsInside && !wide.overflow,
      JSON.stringify({ fov: wide.fov, heroTop: wide.heroTop, hotspotsInside: wide.hotspotsInside, overflow: wide.overflow }),
    );
    check(
      "3D home: reads the sound preference saved on the public page",
      wide.soundText === "声音：关" && wide.pressed === "false" && wide.storage === "off",
      JSON.stringify({ soundText: wide.soundText, pressed: wide.pressed, storage: wide.storage }),
    );
    check(
      "public and 3D headers share the same geometry at 1920px",
      JSON.stringify(portalHeader.rects) === JSON.stringify(wide.rects),
      JSON.stringify({ portal: portalHeader.rects, threeD: wide.rects }),
    );

    await page.locator(".tb-btn--sound").click();
    await page.waitForTimeout(400);
    const homeOn = await page.evaluate(() => ({
      text: document.querySelector(".tb-btn--sound")?.innerText.replace(/\s+/g, " ").trim(),
      storage: localStorage.getItem("workshop_sound"),
    }));
    await page.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(400);
    const backOn = await page.evaluate(() => ({
      text: document.querySelector(".site-sound-btn")?.innerText.replace(/\s+/g, " ").trim(),
      storage: localStorage.getItem("workshop_sound"),
    }));
    check(
      "sound preference: turning sound on in 3D carries back to public pages",
      homeOn.text === "声音：开" && homeOn.storage === "on" && backOn.text === "声音：开" && backOn.storage === "on",
      JSON.stringify({ homeOn, backOn }),
    );
    check("wide public pages: zero console errors/warnings", logs.length === 0, logs.slice(0, 3).join(" | "));
  }

  /* ====================================================================== *
   * 2. Public journal, article, inline video, contact form, privacy
   * ====================================================================== */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 920 }, permissions: ["clipboard-read", "clipboard-write"], locale: "zh-CN" });
    contexts.push(ctx);
    const page = await ctx.newPage();
    const logs = noteConsole(page, "public");

    let res = await page.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    check("journal (zh): 200 + title", res.status() === 200 && (await page.title()).includes("工房日志"));
    const zhCards = await page.locator(".note-card").count();
    const listText = await page.locator("main").innerText();
    check("journal (zh): three published notes, draft hidden", zhCards === 3 && !listText.includes("草稿") && !listText.includes("launcher-v2-teardown"), `cards=${zhCards}`);
    check("journal (zh): hreflang alternates + language link", (await page.locator('link[rel="alternate"][hreflang="en"]').getAttribute("href")).endsWith("/en/articles") && (await page.locator('.lang-switch a[lang="en"]').getAttribute("href")) === "/en/articles");
    const journalCovers = await page.locator(".note-card").evaluateAll((cards) =>
      cards.map((card) => ({
        title: card.querySelector(".note-card__title")?.textContent.trim() ?? "",
        cover: card.querySelector(".note-card__cover img")?.getAttribute("src") ?? "",
      })),
    );
    const workshopCovers = journalCovers.filter((card) => card.title.startsWith("把一间工房") || card.title.startsWith("工房写作说明"));
    check("journal (zh): both workshop notes share the same workshop cover", workshopCovers.length === 2 && workshopCovers.every((card) => card.cover === "/assets/img/journal-workshop-v2.jpg"), JSON.stringify(workshopCovers));
    const footerInfo = await page.evaluate(() => {
      const bar = document.querySelector(".site-footer__bottom");
      const links = [...document.querySelectorAll(".site-footer__col a")];
      const boxes = [...bar.children].map((node) => node.getBoundingClientRect());
      const barBox = bar.getBoundingClientRect();
      return {
        firstLink: links[0]?.textContent.trim(),
        justify: getComputedStyle(bar).justifyContent,
        barCenter: (barBox.left + barBox.right) / 2,
        contentCenter: (Math.min(...boxes.map((box) => box.left)) + Math.max(...boxes.map((box) => box.right))) / 2,
      };
    });
    check(
      "journal footer: home quick link says 首页 and the credit + ICP row is centred",
      footerInfo.firstLink === "首页" && footerInfo.justify === "center" && Math.abs(footerInfo.barCenter - footerInfo.contentCenter) <= 2,
      JSON.stringify(footerInfo),
    );
    await page.screenshot({ path: path.join(shotDir, "qa-03-journal-zh.png"), fullPage: true });

    res = await page.goto(`${BASE}/articles/workshop-001-browser-workshop`, { waitUntil: "domcontentloaded" });
    check("article (zh): 200 + title + no duplicate h1", res.status() === 200 && (await page.locator(".article-title").innerText()) === "把一间工房装进浏览器" && (await page.locator(".article-body h1").count()) === 0);
    const coverBox = await page.locator(".article-cover img").evaluate((img) => {
      const rect = img.getBoundingClientRect();
      return { w: Math.round(rect.width), h: Math.round(rect.height), ratio: Number((rect.width / rect.height).toFixed(3)), objectFit: getComputedStyle(img).objectFit };
    });
    check("article (zh): wide cover keeps its 16:9 shape and fits intact", coverBox.w > 600 && Math.abs(coverBox.ratio - 16 / 9) < 0.03 && coverBox.objectFit === "cover", JSON.stringify(coverBox));
    const videoSrc = await page.locator(".article-body video").getAttribute("src");
    check("article (zh): local video renders inline", videoSrc === "/uploads/demo/launcher-modes-slowmo.mp4");
    check("article (zh): image + ending CTA", (await page.locator(".article-body img").count()) >= 1 && (await page.locator(".cta-band a.btn--amber").getAttribute("href")) === "/contact");
    await page.screenshot({ path: path.join(shotDir, "qa-04-article-zh.png"), fullPage: true });

    await page.goto(`${BASE}/articles/locator-v1-open-source`, { waitUntil: "domcontentloaded" });
    const iframeSrc = await page.locator(".article-body iframe").getAttribute("src");
    check("article (zh): Bilibili link becomes inline player", Boolean(iframeSrc) && iframeSrc.startsWith("https://player.bilibili.com/player.html?") && iframeSrc.includes("bvid=BV1UzMh6xEnK"));

    await page.goto(`${BASE}/en/articles/workshop-001-browser-workshop`, { waitUntil: "domcontentloaded" });
    check("article (en): translated title + html lang", (await page.title()).includes("Putting a Whole Workshop in a Browser") && (await page.evaluate(() => document.documentElement.lang)) === "en");
    check("article (en): no fallback notice + English contact link", (await page.locator(".translation-notice").count()) === 0 && (await page.locator(".cta-band a.btn--amber").getAttribute("href")) === "/en/contact");
    check("article (en): hreflang points back to zh", (await page.locator('link[rel="alternate"][hreflang="zh-CN"]').getAttribute("href")).endsWith("/articles/workshop-001-browser-workshop"));

    // Anonymous visitors cannot read admin APIs.
    const anonMessages = await fetch(`${BASE}/api/admin/messages`);
    const anonArticles = await fetch(`${BASE}/api/admin/articles`);
    const anonOverview = await fetch(`${BASE}/api/admin/overview`);
    check("privacy: admin APIs reject anonymous requests", anonMessages.status === 401 && anonArticles.status === 401 && anonOverview.status === 401, `messages=${anonMessages.status}, articles=${anonArticles.status}, overview=${anonOverview.status}`);

    await page.goto(`${BASE}/contact`, { waitUntil: "domcontentloaded" });
    const contactHtml = await page.content();
    check("privacy: public contact page carries no seeded message content", !contactHtml.includes("想跟着做一个 4G + GPS 定位器") && !contactHtml.includes("small open-source robotics zine"));
    check("public pages: no visible admin entry in header/footer", (await page.locator('a[href="/admin"]').count()) === 0);
    check("contact: form + privacy notice + consent", (await page.locator("#note-form").count()) === 1 && (await page.locator(".privacy-box").count()) === 1 && (await page.locator("#note-consent").count()) === 1);
    await page.locator("[data-submit-button]").click();
    await page.waitForTimeout(250);
    const validation = await page.locator(".field__error").allInnerTexts();
    const alertText = await page.locator("[data-form-alert]").innerText();
    check("contact: empty submit is blocked with bilingual errors", alertText.includes("留言还没发出去") && validation.some((text) => text.includes("怎么称呼你")) && validation.some((text) => text.includes("至少写 5 个字")));
    await page.locator("#note-name").fill("QA访客");
    await page.locator("#note-contact").fill("qa-visitor@example.com");
    await page.locator("#note-kind").selectOption("feedback");
    await page.locator("#note-content").fill("这是 QA 自动化提交的中文留言，用来验证只有后台可见。");
    await page.locator("#note-consent").check();
    await page.locator("[data-submit-button]").click();
    await page.waitForTimeout(900);
    const zhRef = await page.locator("[data-success-ref]").innerText();
    check("contact: valid zh note accepted with receipt", (await page.locator("[data-note-success]").isVisible()) && /^GF-\d{6}-[A-F0-9]{4}$/.test(zhRef), zhRef);
    const afterSubmitHtml = await page.content();
    check("privacy: submitted note is not rendered back into public HTML", !afterSubmitHtml.includes("这是 QA 自动化提交的中文留言"));
    await page.locator("[data-note-again]").click();
    await page.screenshot({ path: path.join(shotDir, "qa-05-contact-zh.png"), fullPage: true });

    await page.goto(`${BASE}/en/contact`, { waitUntil: "domcontentloaded" });
    check("contact (en): title + labels translated", (await page.locator("#note-form-title").innerText()) === "Write a note" && (await page.locator(".contact-title").innerText()).includes("Leave a note"));
    await page.locator("#note-name").fill("QA Reader");
    await page.locator("#note-contact").fill("qa-reader@example.com");
    await page.locator("#note-kind").selectOption("collab");
    await page.locator("#note-content").fill("Hello from QA — this English note should only appear in the private admin inbox.");
    await page.locator("#note-consent").check();
    await page.locator("[data-submit-button]").click();
    await page.waitForTimeout(900);
    const enRef = await page.locator("[data-success-ref]").innerText();
    check("contact (en): valid note accepted with receipt", (await page.locator(".note-success h2").innerText()) === "The note is in the mailbox." && /^GF-\d{6}-[A-F0-9]{4}$/.test(enRef), enRef);
    check("public pages: zero console errors/warnings", logs.length === 0, logs.slice(0, 3).join(" | "));
  }

  /* ====================================================================== *
   * 2b. Browser-language routing: zh browsers → Chinese, others → English
   * ====================================================================== */
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: "en-US" });
    contexts.push(ctx);
    const page = await ctx.newPage();
    const logs = noteConsole(page, "auto-en");
    await page.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/en/articles", { timeout: 10000 });
    check("browser language (en-US): /articles routes to /en/articles", (await page.locator(".display-title").innerText()).includes("Workshop Journal"));
    await page.waitForTimeout(300);
    const featuredEn = await page.evaluate(() => {
      const card = document.querySelector(".note-card--featured");
      const cover = card?.querySelector(".note-card__cover")?.getBoundingClientRect();
      const body = card?.querySelector(".note-card__body")?.getBoundingClientRect();
      const title = card?.querySelector(".note-card__title")?.getBoundingClientRect();
      const cardBox = card?.getBoundingClientRect();
      return {
        cover: cover && [Math.round(cover.x), Math.round(cover.right), Math.round(cover.width), Math.round(cover.height)],
        body: body && [Math.round(body.x), Math.round(body.right)],
        title: title && [Math.round(title.x), Math.round(title.right)],
        cardRight: cardBox ? Math.round(cardBox.right) : 0,
        overlap: cover && body ? Math.round(cover.right - body.left) : 999,
        coverRatio: cover ? Number((cover.width / cover.height).toFixed(3)) : 0,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    check(
      "journal (en): featured cover stays in its column and does not cover the headline",
      featuredEn.overlap <= 1 && Math.abs(featuredEn.coverRatio - 16 / 9) < 0.03 && featuredEn.title[0] >= featuredEn.body[0] && featuredEn.title[1] <= featuredEn.cardRight && !featuredEn.overflow,
      JSON.stringify(featuredEn),
    );
    await page.goto(`${BASE}/contact`, { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/en/contact", { timeout: 10000 });
    check("browser language (en-US): /contact routes to /en/contact", (await page.locator("#note-form-title").innerText()) === "Write a note");
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    check(
      "browser language (en-US): 3D home starts in English without ?lang",
      (await page.evaluate(() => document.documentElement.lang)) === "en" && (await page.title()).includes("DIY Robot Workshop"),
    );
    await page.goto(`${BASE}/articles/workshop-001-browser-workshop`, { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/en/articles/workshop-001-browser-workshop", { timeout: 10000 });
    check(
      "browser language (en-US): shared Chinese article link lands on the EN page",
      (await page.locator(".article-title").innerText()).includes("Putting a Whole Workshop in a Browser"),
    );

    const manualZh = await ctx.newPage();
    await manualZh.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    await manualZh.waitForURL("**/en/articles", { timeout: 10000 });
    await manualZh.locator('.lang-switch a[lang="zh-CN"]').click();
    await manualZh.waitForFunction(() => window.location.pathname === "/articles", { timeout: 10000 });
    await manualZh.waitForTimeout(300);
    check(
      "language preference: clicking 中 keeps a returning visitor on Chinese",
      (await manualZh.locator(".display-title").innerText()).includes("工房日志"),
    );
    await manualZh.goto(`${BASE}/contact`, { waitUntil: "domcontentloaded" });
    await manualZh.waitForTimeout(500);
    check(
      "language preference: saved Chinese preference persists across pages",
      (await manualZh.evaluate(() => window.location.pathname)) === "/contact" && (await manualZh.locator("#note-form-title").innerText()) === "写留言",
    );
    await manualZh.close();
    check("browser language routing: zero console errors/warnings", logs.length === 0, logs.slice(0, 3).join(" | "));
  }

  /* ====================================================================== *
   * 3. Admin: login, private inbox, articles, uploads, bilingual, password
   * ====================================================================== */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 920 }, permissions: ["clipboard-read", "clipboard-write"], locale: "zh-CN" });
    contexts.push(ctx);
    const page = await ctx.newPage();
    const logs = noteConsole(page, "admin");

    await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#login-form");
    check("admin: login screen renders (no public registration)", (await page.locator("#login-form").count()) === 1 && (await page.locator('a[href*="register"]').count()) === 0);
    await page.screenshot({ path: path.join(shotDir, "qa-06-admin-login.png") });
    await page.locator("#login-username").fill(ADMIN_USER);
    await page.locator("#login-password").fill(ADMIN_PASS);
    await page.locator("[data-login-submit]").click();
    await page.waitForSelector(".view-title");
    await page.waitForTimeout(400);
    check("admin: logs in with account + password", (await page.title()).includes("概览") && (await page.locator(".view-title").innerText()).includes("工房主人"));
    const adminChrome = await page.evaluate(() => {
      const menu = document.querySelector('[data-action="toggle-sidebar"]')?.getBoundingClientRect();
      const brand = document.querySelector(".admin-sidebar__brand-name")?.getBoundingClientRect();
      return {
        topbar: !!document.querySelector(".admin-topbar"),
        menuX: Math.round(menu?.x ?? 0),
        menuY: Math.round(menu?.y ?? 0),
        brandRight: Math.round(brand?.right ?? 0),
        viewPadTop: getComputedStyle(document.querySelector(".admin-view")).paddingTop,
        titleTop: Math.round(document.querySelector(".view-title")?.getBoundingClientRect().top ?? -1),
      };
    });
    check("admin: no separate topbar; menu button sits beside the sidebar brand", !adminChrome.topbar && adminChrome.menuX > adminChrome.brandRight && adminChrome.menuY < 60, JSON.stringify(adminChrome));
    // Desktop sidebar collapses and expands again (state persisted in localStorage).
    const sidebarToggle = page.locator('[data-action="toggle-sidebar"]');
    await sidebarToggle.click();
    await page.waitForTimeout(550);
    const sidebarCollapsed = await page.evaluate(() => ({
      collapsed: document.querySelector(".admin-shell")?.classList.contains("is-sidebar-collapsed"),
      inert: document.querySelector("#admin-sidebar")?.hasAttribute("inert"),
      marginLeft: getComputedStyle(document.querySelector(".admin-main")).marginLeft,
      label: document.querySelector('[data-action="toggle-sidebar"]')?.getAttribute("aria-label"),
      menuX: Math.round(document.querySelector('[data-action="toggle-sidebar"]')?.getBoundingClientRect().x ?? 0),
      menuY: Math.round(document.querySelector('[data-action="toggle-sidebar"]')?.getBoundingClientRect().y ?? 0),
      viewPadTop: getComputedStyle(document.querySelector(".admin-view")).paddingTop,
      titleTop: Math.round(document.querySelector(".view-title")?.getBoundingClientRect().top ?? -1),
    }));
    check("admin: sidebar collapses on desktop", sidebarCollapsed.collapsed === true && sidebarCollapsed.inert === true && sidebarCollapsed.marginLeft === "0px" && sidebarCollapsed.label === "展开侧边栏", JSON.stringify(sidebarCollapsed));
    check(
      "admin: collapsing only moves the button/title horizontally (title stays at the same height)",
      sidebarCollapsed.menuX <= 20 &&
        sidebarCollapsed.menuY <= 30 &&
        sidebarCollapsed.viewPadTop === "22px" &&
        sidebarCollapsed.titleTop <= 30 &&
        sidebarCollapsed.titleTop === adminChrome.titleTop,
      JSON.stringify({ collapsed: sidebarCollapsed, expandedTitleTop: adminChrome.titleTop }),
    );
    await sidebarToggle.click();
    await page.waitForTimeout(550);
    const sidebarExpanded = await page.evaluate(() => ({
      collapsed: document.querySelector(".admin-shell")?.classList.contains("is-sidebar-collapsed"),
      inert: document.querySelector("#admin-sidebar")?.hasAttribute("inert"),
      marginLeft: getComputedStyle(document.querySelector(".admin-main")).marginLeft,
      label: document.querySelector('[data-action="toggle-sidebar"]')?.getAttribute("aria-label"),
      menuX: Math.round(document.querySelector('[data-action="toggle-sidebar"]')?.getBoundingClientRect().x ?? 0),
      menuY: Math.round(document.querySelector('[data-action="toggle-sidebar"]')?.getBoundingClientRect().y ?? 0),
      brandRight: Math.round(document.querySelector(".admin-sidebar__brand-name")?.getBoundingClientRect().right ?? 0),
    }));
    check("admin: sidebar expands again", sidebarExpanded.collapsed === false && sidebarExpanded.inert === false && sidebarExpanded.marginLeft === "250px" && sidebarExpanded.label === "收起侧边栏", JSON.stringify(sidebarExpanded));
    check("admin: expanded menu button returns beside the brand", sidebarExpanded.menuX > sidebarExpanded.brandRight && sidebarExpanded.menuY < 60, JSON.stringify(sidebarExpanded));
    const stats = await page.locator(".stat-card__value").allInnerTexts();
    check("admin: dashboard counts reflect fresh seed + 2 new notes", JSON.stringify(stats) === JSON.stringify(["3", "1", "4", "5"]), stats.join("/"));
    await page.screenshot({ path: path.join(shotDir, "qa-07-admin-dashboard.png") });

    // Inbox
    await page.locator('[data-nav="messages"]').click();
    await page.waitForSelector(".message-item");
    check("inbox: five notes visible, two public QA notes on top", (await page.locator(".message-item").count()) === 5 && (await page.locator(".message-item__name").first().innerText()) === "QA Reader" && (await page.locator(".message-item__name").nth(1).innerText()) === "QA访客");
    await page.locator(".message-item").first().click();
    await page.waitForTimeout(800);
    check("inbox: opening an unread note marks it read", (await page.locator(".message-detail__name").innerText()) === "QA Reader" && (await page.locator(".message-detail .pill--read").count()) === 1 && (await page.locator("[data-unread-badge]").innerText()) === "3");
    await page.locator("#admin-note").fill("QA 备注：已收到，稍后回复。");
    await page.locator('[data-message-action="save-note"]').click();
    await page.waitForTimeout(600);
    check("inbox: admin note persists", (await page.locator("#admin-note").inputValue()) === "QA 备注：已收到，稍后回复。");
    await page.locator('[data-message-action="unread"]').click();
    await page.waitForTimeout(500);
    check("inbox: mark unread increments the badge", (await page.locator("[data-unread-badge]").innerText()) === "4");
    await page.locator('[data-message-action="archive"]').click();
    await page.waitForTimeout(500);
    check("inbox: archive switches the action to unarchive", (await page.locator('[data-message-action="unarchive"]').count()) === 1);
    await page.locator('[data-message-action="unarchive"]').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(shotDir, "qa-08-admin-inbox.png") });
    await page.locator('[data-message-action="delete"]').click();
    await page.waitForSelector(".modal");
    await page.locator("[data-modal-confirm]").click();
    await page.waitForTimeout(700);
    check("inbox: delete removes the note from the list", (await page.locator(".message-item").count()) === 4 && (await page.locator(".inbox__placeholder").isVisible()));

    // New bilingual article with image upload + inline video
    await page.locator('[data-nav="articles"]').click();
    await page.waitForSelector(".article-row");
    check("admin: article list has 4 seeded articles", (await page.locator(".article-row").count()) === 4);
    await page.locator('a[href="#/articles/new"]').first().click();
    await page.waitForSelector("#editor-form");
    await page.locator("#title-zh").fill("QA 双语新文章：纸条的两面");
    await page.locator("#excerpt-zh").fill("自动化测试：中文/英文、图片上传与视频嵌入。");
    const zhBody = page.locator('[data-body-input][data-body-lang="zh"]');
    await zhBody.fill("## 中文正文\n\n这是新建文章的测试内容。\n\n");
    await page.locator('[data-lang-panel="zh"] [data-md-action="image"]').click();
    await page.locator("[data-inline-image-input]").setInputFiles(path.join(workspaceDir, "site", "public", "assets", "img", "projects", "locator-v1.jpg"));
    await page.waitForTimeout(1500);
    const imageInserted = (await zhBody.inputValue()).includes("![locator-v1](/uploads/");
    await page.locator('[data-lang-panel="zh"] [data-md-action="video"]').click();
    await page.waitForSelector(".modal");
    await page.locator("[data-modal-input]").fill("https://www.bilibili.com/video/BV1UzMh6xEnK/");
    await page.locator(".modal button[type=submit]").click();
    await page.waitForTimeout(450);
    const videoInserted = (await zhBody.inputValue()).includes("[video](https://www.bilibili.com/video/BV1UzMh6xEnK/)");
    check("editor: Markdown image upload inserts a /uploads/ image", imageInserted);
    check("editor: insert-video dialog inserts an embed directive", videoInserted);
    await page.locator('[data-lang-panel="zh"] [data-editor-mode="preview"]').click();
    await page.waitForTimeout(900);
    check("editor: preview renders image + Bilibili iframe", (await page.locator('[data-preview="zh"] img').count()) === 1 && (await page.locator('[data-preview="zh"] iframe').count()) === 1);
    await page.locator('[data-lang-panel="zh"] [data-editor-mode="edit"]').click();
    await page.locator('[data-lang-tab="en"]').click();
    await page.locator("#title-en").fill("QA Bilingual Note: Two Sides of a Slip");
    await page.locator("#excerpt-en").fill("Automated QA: English copy, image upload and inline video.");
    await page.locator('[data-body-input][data-body-lang="en"]').fill("## English body\n\nThis is the English translation of the QA note.\n\n![Locator board](/assets/img/projects/locator-v1.jpg)\n\n[video](https://www.bilibili.com/video/BV1UzMh6xEnK/)\n");
    await page.locator("#article-status").selectOption("published");
    await page.waitForTimeout(200);
    check("editor: status switch updates the save button", (await page.locator(".editor-head__actions [data-save-label]").innerText()) === "发布文章");
    await page.screenshot({ path: path.join(shotDir, "qa-09-admin-editor.png") });
    await page.locator(".editor-head__actions [data-save-button]").click();
    await page.waitForFunction(() => /#\/articles\/\d+\/edit/.test(location.hash), { timeout: 10000 });
    await page.waitForTimeout(700);
    const articleId = Number((await page.evaluate(() => location.hash)).match(/#\/articles\/(\d+)\/edit/)[1]);
    const slug = await page.locator("#article-slug").inputValue();
    check("editor: saving creates a bilingual published article", slug === "qa-bilingual-note-two-sides-of-a-slip" && (await page.locator(".editor-head__actions a").filter({ hasText: "查看公开页" }).count()) === 1, `id=${articleId}, slug=${slug}`);

    // Public zh + en
    const publicZh = await ctx.newPage();
    noteConsole(publicZh, "public-new-article");
    await publicZh.goto(`${BASE}/articles/${slug}`, { waitUntil: "domcontentloaded" });
    check("new article (zh): title, image, inline Bilibili player", (await publicZh.locator(".article-title").innerText()) === "QA 双语新文章：纸条的两面" && (await publicZh.locator(".article-body img").count()) === 1 && (await publicZh.locator(".article-body iframe").count()) === 1);
    const enHref = await publicZh.locator('.lang-switch a[lang="en"]').getAttribute("href");
    await publicZh.goto(`${BASE}${enHref}`, { waitUntil: "domcontentloaded" });
    check("new article (en): language toggle shows the English version", enHref === `/en/articles/${slug}` && (await publicZh.locator(".article-title").innerText()) === "QA Bilingual Note: Two Sides of a Slip" && (await publicZh.locator(".translation-notice").count()) === 0);
    await publicZh.screenshot({ path: path.join(shotDir, "qa-10-new-article-en.png"), fullPage: true });
    await publicZh.close();

    // Update through admin UI and verify public title
    await page.goto(`${BASE}/admin#/articles/${articleId}/edit`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#editor-form");
    // The SPA may keep whichever language tab was last open after a same-page
    // hash navigation; switch back to Chinese before editing the zh title.
    await page.locator('[data-lang-tab="zh"]').click();
    await page.waitForTimeout(200);
    await page.locator("#title-zh").fill("QA 双语新文章：已更新");
    await page.locator(".editor-head__actions [data-save-button]").click();
    await page.waitForTimeout(1000);
    const updateCheck = await page.request.get(`${BASE}/articles/${slug}`);
    check("editor: updating an existing article persists", updateCheck.ok() && (await updateCheck.text()).includes("QA 双语新文章：已更新"));

    // Draft privacy + one-click auto translation via API
    const draftCreate = await page.evaluate(async () => {
      const res = await fetch("/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          title_zh: "QA 只有中文的草稿",
          excerpt_zh: "先存为草稿，不应公开。",
          body_zh: "## 草稿正文\n\n这一篇一开始只保存为草稿。",
          status: "draft",
          slug: "qa-zh-only-note",
          tags: ["QA"],
          cover: "",
        }),
      });
      return { status: res.status, data: await res.json() };
    });
    const draftId = draftCreate.data?.article?.id;
    const draftFetch = await page.request.get(`${BASE}/articles/qa-zh-only-note`);
    check("draft: newly created draft is not publicly reachable", draftCreate.status === 201 && draftFetch.status() === 404);
    const publishDraft = await page.evaluate(async (id) => {
      const res = await fetch(`/api/admin/articles/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          title_zh: "QA 自动翻译测试文章",
          excerpt_zh: "用来验证只写中文也能一键切换到英文。",
          body_zh: "## 自动翻译\n\n这是一篇只有中文的文章，用来验证一键切换英文。\n\n![测试图片](/assets/img/projects/locator-v1.jpg)\n\n[video](https://www.bilibili.com/video/BV1UzMh6xEnK/)\n",
          title_en: "",
          excerpt_en: "",
          body_en: "",
          status: "published",
          slug: "qa-zh-only-note",
          tags: ["自动翻译", "测试"],
          cover: "",
        }),
      });
      return { status: res.status, data: await res.json() };
    }, draftId);
    const autoEn = await page.request.get(`${BASE}/en/articles/qa-zh-only-note`);
    const autoEnHtml = await autoEn.text();
    const autoEnTitle = (autoEnHtml.match(/<h1 class="article-title">([\s\S]*?)<\/h1>/) || [])[1] || "";
    check(
      "auto translation (zh→en): Chinese-only article opens in English with an auto notice",
      publishDraft.status === 200 && autoEn.ok() && autoEnHtml.includes("translation-notice--auto") && Boolean(autoEnTitle) && autoEnTitle !== "QA 自动翻译测试文章",
      autoEnTitle,
    );
    check(
      "auto translation: images + Bilibili player survive Markdown translation",
      autoEnHtml.includes('src="/assets/img/projects/locator-v1.jpg"') && autoEnHtml.includes("player.bilibili.com"),
    );
    const secondView = await page.request.get(`${BASE}/en/articles/qa-zh-only-note`);
    check("auto translation: cached view stays available and fast", secondView.ok() && (await secondView.text()).includes("translation-notice--auto"));

    const enOnlyCreate = await page.evaluate(async () => {
      const res = await fetch("/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          title_en: "QA English Only Note",
          excerpt_en: "Testing automatic translation from English to Chinese.",
          body_en: "## English only\n\nThis article has no Chinese version; the Chinese page should be translated automatically.",
          status: "published",
          slug: "qa-en-only-note",
          tags: ["QA"],
          cover: "",
        }),
      });
      return { status: res.status, data: await res.json() };
    });
    const enOnlyId = enOnlyCreate.data?.article?.id;
    const autoZh = await page.request.get(`${BASE}/articles/qa-en-only-note`);
    const autoZhHtml = await autoZh.text();
    const autoZhTitle = (autoZhHtml.match(/<h1 class="article-title">([\s\S]*?)<\/h1>/) || [])[1] || "";
    check(
      "auto translation (en→zh): English-only article opens in Chinese with an auto notice",
      enOnlyCreate.status === 201 && autoZh.ok() && autoZhHtml.includes("translation-notice--auto") && Boolean(autoZhTitle) && autoZhTitle !== "QA English Only Note",
      autoZhTitle,
    );

    /* ---------------- Revision history ---------------- */
    await page.goto(`${BASE}/admin#/articles/${articleId}/edit`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#editor-form");
    await page.locator('[data-editor-action="history"]').click();
    await page.waitForSelector(".history-modal");
    const historyTitles = await page.locator(".history-item__title").allInnerTexts();
    check("history: editor lists the automatic pre-edit backup", historyTitles.includes("QA 双语新文章：纸条的两面"), JSON.stringify(historyTitles));
    const historyReasons = await page.locator(".history-item__meta").allInnerTexts();
    check("history: backup explains why it was kept", historyReasons.some((text) => text.includes("编辑前自动备份")), JSON.stringify(historyReasons));
    await page.screenshot({ path: path.join(shotDir, "qa-14-admin-history.png") });
    await page.locator("[data-history-restore]").first().click();
    await page.waitForSelector("[data-modal-confirm]");
    const historyConfirmText = await page.locator(".modal__body").innerText();
    check("history: restore confirmation mentions backup + publish state/slug unchanged", historyConfirmText.includes("自动备份") && historyConfirmText.includes("发布状态") && historyConfirmText.includes("slug"), historyConfirmText);
    await page.locator("[data-modal-confirm]").click();
    await page.waitForFunction(() => document.querySelector("#title-zh")?.value === "QA 双语新文章：纸条的两面", { timeout: 10000 });
    check("history: restoring a version brings back the old title in the editor", (await page.locator("#title-zh").inputValue()) === "QA 双语新文章：纸条的两面");
    const revisionsAfter = await page.evaluate(async (id) => {
      const res = await fetch(`/api/admin/articles/${id}/revisions`, { headers: { Accept: "application/json" } });
      return (await res.json()).revisions || [];
    }, articleId);
    check(
      "history: current content is backed up before restoring",
      revisionsAfter.length >= 2 && revisionsAfter[0].reason === "恢复历史版本前自动备份" && revisionsAfter[0].title_zh === "QA 双语新文章：已更新",
      JSON.stringify(revisionsAfter.map((r) => ({ reason: r.reason, title: r.title_zh }))),
    );
    const restoredPublic = await page.request.get(`${BASE}/articles/${slug}`);
    check("history: public article follows the restored version", restoredPublic.ok() && (await restoredPublic.text()).includes("QA 双语新文章：纸条的两面"));

    /* ---------------- Recycle bin: trash → restore → purge ---------------- */
    await page.goto(`${BASE}/admin#/articles`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(`.article-row[data-article-id="${articleId}"]`);
    await page.locator(`[data-delete-article="${articleId}"]`).click();
    await page.waitForSelector("[data-modal-confirm]");
    const trashConfirmText = await page.locator(".modal__body").innerText();
    check("recycle bin: delete confirmation says it is recoverable", trashConfirmText.includes("回收站") && trashConfirmText.includes("恢复"), trashConfirmText);
    await page.locator("[data-modal-confirm]").click();
    await page.waitForFunction((id) => !document.querySelector(`.article-row[data-article-id="${id}"]`), articleId, { timeout: 10000 });
    const hiddenZh = await page.request.get(`${BASE}/articles/${slug}`);
    const hiddenEn = await page.request.get(`${BASE}/en/articles/${slug}`);
    check("recycle bin: trashed article disappears from public pages", hiddenZh.status() === 404 && hiddenEn.status() === 404, `${hiddenZh.status()}/${hiddenEn.status()}`);
    // Use the request context (not page fetch) so intentional 404/409 responses
    // do not show up as browser console resource errors.
    const guardGet = await page.request.get(`${BASE}/api/admin/articles/${articleId}`, { headers: { Accept: "application/json" } });
    const guardPut = await page.request.put(`${BASE}/api/admin/articles/${articleId}`, {
      headers: { Accept: "application/json" },
      data: { title_zh: "不应写入", body_zh: "回收站中的文章应拒绝编辑", status: "draft" },
    });
    check("recycle bin: trashed article rejects direct editing", guardGet.status() === 404 && guardPut.status() === 409, `${guardGet.status()}/${guardPut.status()}`);
    await page.locator('[data-article-mode="trash"]').click();
    await page.waitForSelector(`.article-row[data-article-id="${articleId}"]`);
    const trashRowText = await page.locator(`.article-row[data-article-id="${articleId}"]`).innerText();
    check(
      "recycle bin: tab lists the deleted article with restore + purge actions",
      trashRowText.includes("回收站") && trashRowText.includes("恢复") && trashRowText.includes("彻底删除") && (await page.locator(`[data-restore-article="${articleId}"]`).count()) === 1 && (await page.locator(`[data-purge-article="${articleId}"]`).count()) === 1,
    );
    await page.screenshot({ path: path.join(shotDir, "qa-15-admin-trash.png") });
    await page.locator(`[data-restore-article="${articleId}"]`).click();
    await page.waitForFunction((id) => !document.querySelector(`.article-row[data-article-id="${id}"]`), articleId, { timeout: 10000 });
    const restoredAgain = await page.request.get(`${BASE}/articles/${slug}`);
    check("recycle bin: restoring an article puts it back online", restoredAgain.ok() && (await restoredAgain.text()).includes("QA 双语新文章：纸条的两面") && (await page.locator("[data-trash-count]").innerText()) === "0");

    // Trash it once more and purge it permanently through the UI.
    await page.locator('[data-article-mode="active"]').click();
    await page.waitForSelector(`.article-row[data-article-id="${articleId}"]`);
    await page.locator(`[data-delete-article="${articleId}"]`).click();
    await page.locator("[data-modal-confirm]").click();
    await page.waitForFunction((id) => !document.querySelector(`.article-row[data-article-id="${id}"]`), articleId, { timeout: 10000 });
    await page.locator('[data-article-mode="trash"]').click();
    await page.waitForSelector(`[data-purge-article="${articleId}"]`);
    await page.locator(`[data-purge-article="${articleId}"]`).click();
    await page.waitForSelector("[data-modal-confirm]");
    const purgeConfirmText = await page.locator(".modal__body").innerText();
    check("recycle bin: permanent delete warns that it cannot be undone", purgeConfirmText.includes("永久删除") && purgeConfirmText.includes("无法恢复"), purgeConfirmText);
    await page.locator("[data-modal-confirm]").click();
    await page.waitForFunction((id) => !document.querySelector(`.article-row[data-article-id="${id}"]`), articleId, { timeout: 10000 });
    const afterPurge = await page.evaluate(async (id) => {
      const res = await fetch("/api/admin/articles", { headers: { Accept: "application/json" } });
      const data = await res.json();
      return { active: (data.articles || []).some((a) => a.id === id), trash: (data.trash || []).some((a) => a.id === id) };
    }, articleId);
    const purgedPublic = await page.request.get(`${BASE}/articles/${slug}`);
    check("recycle bin: permanent delete removes the article and its public page", !afterPurge.active && !afterPurge.trash && purgedPublic.status() === 404, JSON.stringify(afterPurge));

    // cleanup QA articles
    const cleanup = await page.evaluate(async (ids) => {
      const out = [];
      for (const id of ids) {
        // New semantics: first DELETE moves to the recycle bin, second purges.
        for (let step = 0; step < 2; step += 1) {
          const res = await fetch(`/api/admin/articles/${id}`, { method: "DELETE", headers: { Accept: "application/json" } });
          out.push(res.status);
          if (!res.ok) break;
          const data = await res.json();
          if (data.purged) break;
        }
      }
      return out;
    }, [draftId, enOnlyId]);
    check("admin: purge QA articles succeeds (cleanup)", JSON.stringify(cleanup) === "[200,200,200,200]", JSON.stringify(cleanup));

    // Site content editor -> article/contact pages + 3D home
    const initialSettings = (await (await page.request.get(`${BASE}/api/admin/site-content`)).json()).settings;
    await page.locator('[data-nav="site"]').click();
    await page.waitForSelector("#site-form");
    await page.waitForTimeout(350);
    const siteUI = await page.evaluate(() => ({
      title: document.querySelector(".view-title")?.textContent.trim(),
      brand: Object.fromEntries([...document.querySelectorAll("[data-site-field]")].map((input) => [input.dataset.siteField, input.value])),
      navFields: document.querySelectorAll("[data-nav-field]").length,
      navNote: document.querySelector('[data-nav-lang="zh"][data-nav-field="note"]')?.value,
      wipCount: document.querySelectorAll("[data-wip-card]").length,
      icp: document.querySelector('[data-legal-field="icp"]')?.value,
      copyCards: [...document.querySelectorAll("[data-copy-card]")].map((card) => card.dataset.copyCard),
      copyFields: document.querySelectorAll("[data-copy-field]").length,
      aboutTitle: document.querySelector('[data-copy-field="about.titleZh"]')?.value,
    }));
    check(
      "site content: editor loads brand, hero, 7 nav labels, 3 WIP and ICP placeholder",
      siteUI.title === "站点内容" &&
        siteUI.brand.zh === "DIY机器人工房" &&
        siteUI.brand.heroZh === "把想法，|做成会动的机器。" &&
        siteUI.brand.highlightEn === "machines." &&
        siteUI.navFields === 14 &&
        siteUI.navNote === "写留言" &&
        siteUI.wipCount === 3 &&
        JSON.stringify(siteUI.copyCards) === JSON.stringify(["hero", "about", "resources", "channels", "contact"]) &&
        siteUI.copyFields === 36 &&
        siteUI.aboutTitle === "关于工房" &&
        siteUI.icp === "粤ICP备XXXXXXXX号（示例占位）",
      JSON.stringify(siteUI),
    );
    const enFieldState = await page.evaluate(() => {
      const en = document.querySelector('[data-site-field="en"]');
      const toggle = document.querySelector("[data-toggle-site-en]");
      return {
        hidden: !en || en.offsetParent === null || getComputedStyle(en).display === "none",
        toggleText: toggle?.textContent.trim() || "",
      };
    });
    check(
      "site content: English fields are hidden by default behind an optional toggle",
      enFieldState.hidden && enFieldState.toggleText.includes("英文内容（可选）"),
      JSON.stringify(enFieldState),
    );
    await page.locator("[data-toggle-site-en]").click();
    await page.waitForFunction(
      () => {
        const en = document.querySelector('[data-site-field="en"]');
        return en && en.offsetParent !== null;
      },
      null,
      { timeout: 5000 },
    );
    await page.screenshot({ path: path.join(shotDir, "qa-14-site-content-editor.png") });

    // Remove the third WIP, then add a new one; save with an empty title first.
    await page.locator("[data-wip-card]").nth(2).locator("[data-wip-remove]").click();
    await page.waitForTimeout(300);
    await page.locator("[data-wip-add]").click();
    await page.waitForTimeout(350);
    const wipEditor = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("[data-wip-card]")];
      const last = cards[cards.length - 1];
      const fields = Object.fromEntries([...last.querySelectorAll("[data-wip-field]")].map((input) => [input.dataset.wipField, input.value]));
      return { count: cards.length, titles: cards.map((card) => card.querySelector(".site-wip__title")?.textContent.trim()), index: fields.index, year: fields.year };
    });
    check("site content: removing and adding a WIP works in the editor", wipEditor.count === 3 && wipEditor.index === "005" && wipEditor.titles.includes("未命名在研项目"), JSON.stringify(wipEditor));
    await page.locator("[data-site-save]").first().click();
    await page.waitForTimeout(350);
    const emptyToast = await page.locator("[data-admin-toast]").innerText();
    check("site content: a WIP with no title is rejected before saving", emptyToast.includes("至少填一个标题") && (await page.locator("[data-wip-card]").count()) === 3, emptyToast);

    // Brand, hero, nav, WIP and legal edits.
    await page.fill('[data-site-field="zh"]', "QA 机器人小工房");
    await page.fill('[data-site-field="en"]', "QA Robot Atelier");
    await page.fill('[data-site-field="heroZh"]', "测试一下，|把想法做成机器。");
    await page.fill('[data-site-field="heroEn"]', "Testing,|ideas into machines.");
    await page.fill('[data-site-field="highlightZh"]', "做成机器。");
    await page.fill('[data-site-field="highlightEn"]', "into machines.");
    await page.fill('[data-site-field="taglineZh"]', "QA 品牌标语。");
    await page.fill('[data-site-field="taglineEn"]', "QA brand tagline.");
    for (const [key, zh, en] of [
      ["workbench", "首页", "Home"],
      ["journal", "笔记", "Notes"],
      ["note", "留言板", "Guestbook"],
    ]) {
      await page.fill(`[data-nav-lang="zh"][data-nav-field="${key}"]`, zh);
      await page.fill(`[data-nav-lang="en"][data-nav-field="${key}"]`, en);
    }
    const newWip = page.locator("[data-wip-card]").last();
    await newWip.locator('[data-wip-field="year"]').fill("2027");
    await newWip.locator('[data-wip-field="titleZh"]').fill("QA 新在研项目");
    await newWip.locator('[data-wip-field="titleEn"]').fill("QA New WIP");
    await newWip.locator('[data-wip-field="summaryZh"]').fill("QA 自动测试新增的在研项目。");
    const firstWip = page.locator("[data-wip-card]").first();
    await firstWip.locator('[data-wip-field="titleZh"]').fill("QA 在研一号");
    await firstWip.locator('[data-wip-field="titleEn"]').fill("QA WIP One");
    const secondWip = page.locator("[data-wip-card]").nth(1);
    for (const field of ["titleEn", "categoryEn", "statusEn", "summaryEn", "tagsEn"]) {
      await secondWip.locator(`[data-wip-field="${field}"]`).fill("");
    }
    await page.fill('[data-legal-field="icp"]', "粤ICP备12345678号-1（QA 测试）");
    await page.fill('[data-legal-field="police"]', "粤公网安备 44030002000001号");
    await page.fill('[data-legal-field="policeHref"]', "https://www.beian.gov.cn/portal/registerSystemInfo?recordcode=44030002000001");
    await page.fill('[data-legal-field="copyrightZh"]', "© 2026 QA 机器人小工房");
    await page.fill('[data-legal-field="copyrightEn"]', "© 2026 QA Robot Atelier");
    await page.fill('[data-legal-field="builtWithZh"]', "QA 搭建。");
    await page.fill('[data-legal-field="builtWithEn"]', "Built by QA.");
    const copyEdits = {
      "hero.leadZh": "这是 QA 首屏导语。",
      "hero.leadEn": "This is the QA hero lead.",
      "hero.annotationZh": "灯亮着，进来看。",
      "hero.annotationEn": "The lights are on.",
      "hero.hintZh": "拖动环视 · 点击物件",
      "hero.hintEn": "Drag to look around · Click objects",
      "about.titleZh": "QA 关于工房",
      "about.titleEn": "About QA Workshop",
      "about.leadZh": "QA 关于导语。",
      "about.leadEn": "QA About lead.",
      "about.statementZh": "先动手，再讲清楚。",
      "about.statementEn": "Build first, explain next.",
      "about.paragraphsZh": "第一段 QA 正文。\n第二段 QA 正文。",
      "about.paragraphsEn": "First QA paragraph.\nSecond QA paragraph.",
      "about.statusNoteZh": "QA 状态小注。",
      "about.statusNoteEn": "QA status note.",
      "resources.titleZh": "QA 资料页",
      "resources.titleEn": "QA Resources",
      "resources.leadZh": "QA 资料页导语。",
      "resources.leadEn": "QA resources lead.",
      "channels.titleZh": "QA 在别处更新",
      "channels.titleEn": "QA Elsewhere",
      "channels.leadZh": "QA 社群导语。",
      "channels.leadEn": "QA channels lead.",
      "channels.communityTitleZh": "QA 社群标题",
      "channels.communityTitleEn": "QA Community",
      "channels.communityDescriptionZh": "QA 社群说明。",
      "channels.communityDescriptionEn": "QA community description.",
      "channels.communityHintZh": "QA 二维码提示。",
      "channels.communityHintEn": "",
      "contact.titleZh": "QA 联络页",
      "contact.titleEn": "QA Contact",
      "contact.leadZh": "QA 联络页导语。",
      "contact.leadEn": "QA contact lead.",
      "contact.futurePlanZh": "QA 接下来文案。",
      "contact.futurePlanEn": "QA future plan copy.",
    };
    for (const [field, value] of Object.entries(copyEdits)) {
      await page.fill(`[data-copy-field="${field}"]`, value);
    }
    await page.locator("[data-site-save]").first().click();
    await page.waitForFunction(() => (document.querySelector("[data-admin-toast]")?.textContent || "").includes("站点内容已保存"), null, { timeout: 8000 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(shotDir, "qa-15-site-content-saved.png") });

    const savedSettings = (await (await page.request.get(`${BASE}/api/admin/site-content`)).json()).settings;
    check(
      "site content: save persists brand, hero, nav, WIP and legal fields",
      savedSettings.brand.zh === "QA 机器人小工房" &&
        savedSettings.brand.heroEn === "Testing,|ideas into machines." &&
        savedSettings.nav.zh.workbench === "首页" &&
        savedSettings.nav.en.workbench === "Home" &&
        savedSettings.nav.zh.journal === "笔记" &&
        savedSettings.nav.en.journal === "Notes" &&
        savedSettings.nav.zh.note === "留言板" &&
        savedSettings.nav.en.note === "Guestbook" &&
        savedSettings.wip.length === 3 &&
        savedSettings.wip[0].titleZh === "QA 在研一号" &&
        savedSettings.wip[1].titleEn === "" &&
        savedSettings.wip[2].titleZh === "QA 新在研项目" &&
        savedSettings.wip[2].year === "2027" &&
        savedSettings.legal.icp === "粤ICP备12345678号-1（QA 测试）" &&
        savedSettings.legal.police === "粤公网安备 44030002000001号" &&
        savedSettings.legal.copyrightEn === "© 2026 QA Robot Atelier" &&
        savedSettings.pages.hero.leadZh === "这是 QA 首屏导语。" &&
        savedSettings.pages.about.titleEn === "About QA Workshop" &&
        savedSettings.pages.about.paragraphsZh === "第一段 QA 正文。\n第二段 QA 正文。" &&
        savedSettings.pages.resources.titleZh === "QA 资料页" &&
        savedSettings.pages.channels.communityTitleEn === "QA Community" &&
        savedSettings.pages.channels.communityHintEn === "" &&
        savedSettings.pages.contact.futurePlanEn === "QA future plan copy.",
      JSON.stringify({ brand: savedSettings.brand, nav: savedSettings.nav, wip: savedSettings.wip.map((w) => [w.titleZh, w.titleEn]), legal: savedSettings.legal, pages: savedSettings.pages }),
    );

    const publicPage = await ctx.newPage();
    noteConsole(publicPage, "site-content-public");
    await publicPage.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    const portalZh = await publicPage.evaluate(() => ({
      title: document.title,
      brand: document.querySelector(".site-brand__name")?.textContent.trim(),
      nav: [...document.querySelectorAll(".site-nav__link")].map((a) => a.textContent.trim()),
      footerLinks: [...document.querySelectorAll(".site-footer__col a")].map((a) => a.textContent.trim()),
      footerLegal: document.querySelector(".site-footer__legal")?.innerText.replace(/\s+/g, " ").trim(),
      copyright: document.querySelector(".site-footer__bottom > span")?.textContent.trim(),
      tagline: document.querySelector(".site-footer__tagline")?.textContent.trim() || "",
      metaDesc: document.querySelector('meta[name="description"]')?.getAttribute("content"),
    }));
    check(
      "site content: article page immediately shows the new brand, nav, title and footer",
      portalZh.title === "工房日志 · QA 机器人小工房" &&
        portalZh.brand === "QA 机器人小工房" &&
        JSON.stringify(portalZh.nav) === JSON.stringify(["首页", "作品", "发球机", "资料", "联络", "笔记", "留言板"]) &&
        JSON.stringify(portalZh.footerLinks) === JSON.stringify(["首页", "笔记", "留言板", "1323280131@qq.com"]) &&
        portalZh.footerLegal.includes("粤ICP备12345678号-1（QA 测试）") &&
        portalZh.footerLegal.includes("粤公网安备 44030002000001号") &&
        portalZh.copyright === "© 2026 QA 机器人小工房" &&
        portalZh.tagline === "" &&
        portalZh.metaDesc.startsWith("QA 机器人小工房"),
      JSON.stringify(portalZh),
    );

    // A zone link in the public header must return to 3D and open that room.
    await publicPage.locator('a.site-nav__link[href="/#archive"]').click();
    await publicPage.waitForFunction(() => document.getElementById("loader")?.hidden, null, { timeout: 45000 });
    await publicPage.waitForSelector("#drawer.is-open", { timeout: 6000 });
    await publicPage.waitForTimeout(700);
    const archiveZh = await publicPage.evaluate(() => ({
      hash: location.hash,
      title: document.getElementById("drawer-title")?.textContent.trim(),
      wip: [...document.querySelectorAll(".wip__title")].map((node) => node.textContent.trim()),
      released: document.querySelectorAll(".proj").length,
    }));
    check(
      "site content: article-page nav link returns to 3D and opens the edited archive",
      archiveZh.hash === "#archive" && archiveZh.title === "作品档案" && JSON.stringify(archiveZh.wip) === JSON.stringify(["QA 在研一号", "第二代乒乓球发球机", "QA 新在研项目"]) && archiveZh.released === 2,
      JSON.stringify(archiveZh),
    );
    await publicPage.locator('[data-ref="drawerClose"]').click();
    await publicPage.waitForTimeout(650);
    const homeZh = await publicPage.evaluate(() => {
      const legal = document.querySelector(".stage-legal");
      return {
        brand: document.querySelector(".brand__name")?.textContent.trim(),
        lead: document.querySelector(".hero__lead")?.textContent.trim(),
        note: document.querySelector(".hero__note-text")?.textContent.trim(),
        hint: document.querySelector(".hero__hint")?.textContent.trim(),
        heroLines: [...document.querySelectorAll(".hero__line")].map((node) => node.textContent.trim()),
        marks: [...document.querySelectorAll(".hero__mark-text")].map((node) => node.textContent.trim()),
        nav: [...document.querySelectorAll(".topnav__link")].map((node) => node.textContent.trim()),
        legal: legal?.innerText.replace(/\s+/g, " ").trim() ?? "",
        demoBadge: !!document.querySelector(".stage-legal__demo"),
        legalVisibility: legal ? getComputedStyle(legal).visibility : "missing",
      };
    });
    check(
      "site content: 3D zh page shows the new brand, hero, nav and legal strip",
      homeZh.brand === "QA 机器人小工房" &&
        JSON.stringify(homeZh.heroLines) === JSON.stringify(["测试一下，", "把想法做成机器。"]) &&
        JSON.stringify(homeZh.marks) === JSON.stringify(["做成机器。"]) &&
        JSON.stringify(homeZh.nav) === JSON.stringify(["首页", "作品", "发球机", "资料", "联络", "笔记", "留言板"]) &&
        homeZh.legal.includes("© 2026 QA 机器人小工房") &&
        homeZh.legal.includes("粤ICP备12345678号-1（QA 测试）") &&
        homeZh.legal.includes("粤公网安备 44030002000001号") &&
        !homeZh.demoBadge &&
        homeZh.legalVisibility === "visible",
      JSON.stringify(homeZh),
    );

    await publicPage.locator('[data-nav="workbench"]').click();
    await publicPage.waitForSelector("#drawer.is-open", { timeout: 5000 });
    await publicPage.waitForTimeout(550);
    const aboutZh = await publicPage.evaluate(() => ({
      title: document.querySelector(".p-title")?.textContent.trim(),
      lead: document.querySelector(".p-lead")?.textContent.trim(),
      quote: document.querySelector(".pullquote__text")?.textContent.trim(),
      paragraphs: [...document.querySelectorAll(".drawer__body .prose p")].map((p) => p.textContent.trim()),
      status: document.querySelector(".status-note")?.textContent.trim(),
    }));
    await publicPage.locator('[data-ref="drawerClose"]').click();
    await publicPage.waitForTimeout(450);
    await publicPage.locator('[data-nav="resources"]').click();
    await publicPage.waitForSelector("#drawer.is-open", { timeout: 5000 });
    await publicPage.waitForTimeout(450);
    const resourceZh = await publicPage.evaluate(() => ({
      title: document.querySelector(".p-title")?.textContent.trim(),
      lead: document.querySelector(".p-lead")?.textContent.trim(),
      channelsTitle: document.querySelector("#sec-channels")?.textContent.trim(),
      channelsLead: document.querySelector("#sec-channels")?.closest(".block-head")?.querySelector(".block-lead")?.textContent.trim(),
    }));
    await publicPage.locator('[data-ref="drawerClose"]').click();
    await publicPage.waitForTimeout(450);
    await publicPage.locator('[data-nav="contact"]').click();
    await publicPage.waitForSelector("#drawer.is-open", { timeout: 5000 });
    await publicPage.waitForTimeout(450);
    const contactZh = await publicPage.evaluate(() => ({
      title: document.querySelector(".p-title")?.textContent.trim(),
      lead: document.querySelector(".p-lead")?.textContent.trim(),
      future: document.querySelector(".future")?.textContent.trim(),
      communityTitle: document.querySelector("#sec-community")?.textContent.trim(),
      communityDescription: document.querySelector("#sec-community")?.closest(".community__text")?.querySelector(".block-lead")?.textContent.trim(),
    }));
    await publicPage.locator('[data-ref="drawerClose"]').click();
    await publicPage.waitForTimeout(450);
    check(
      "site content: 3D hero lead, note and hint reflect the saved copy",
      homeZh.lead === "这是 QA 首屏导语。" && homeZh.note === "灯亮着，进来看。" && homeZh.hint === "拖动环视 · 点击物件",
      JSON.stringify({ lead: homeZh.lead, note: homeZh.note, hint: homeZh.hint }),
    );
    check(
      "site content: 3D 关于工房 shows saved title, lead, quote, paragraphs and status",
      aboutZh.title === "QA 关于工房" &&
        aboutZh.lead === "QA 关于导语。" &&
        aboutZh.quote.includes("先动手，再讲清楚。") &&
        aboutZh.paragraphs.length === 2 &&
        aboutZh.paragraphs[0] === "第一段 QA 正文。" &&
        aboutZh.paragraphs[1] === "第二段 QA 正文。" &&
        aboutZh.status === "QA 状态小注。",
      JSON.stringify(aboutZh),
    );
    check(
      "site content: 3D 资料 and 联络 panels show saved body copy",
      resourceZh.title === "QA 资料页" &&
        resourceZh.lead === "QA 资料页导语。" &&
        resourceZh.channelsTitle === "QA 在别处更新" &&
        resourceZh.channelsLead === "QA 社群导语。" &&
        contactZh.title === "QA 联络页" &&
        contactZh.lead === "QA 联络页导语。" &&
        contactZh.future === "QA 接下来文案。" &&
        contactZh.communityTitle === "QA 社群标题" &&
        contactZh.communityDescription === "QA 社群说明。",
      JSON.stringify({ resourceZh, contactZh }),
    );

    await publicPage.goto(`${BASE}/en/contact`, { waitUntil: "domcontentloaded" });
    const portalEn = await publicPage.evaluate(() => ({
      title: document.title,
      brand: document.querySelector(".site-brand__name")?.textContent.trim(),
      nav: [...document.querySelectorAll(".site-nav__link")].map((a) => a.textContent.trim()),
      footerLinks: [...document.querySelectorAll(".site-footer__col a")].map((a) => a.textContent.trim()),
      footerLegal: document.querySelector(".site-footer__legal")?.innerText.replace(/\s+/g, " ").trim(),
      copyright: document.querySelector(".site-footer__bottom > span")?.textContent.trim(),
      tagline: document.querySelector(".site-footer__tagline")?.textContent.trim() || "",
      metaDesc: document.querySelector('meta[name="description"]')?.getAttribute("content"),
    }));
    check(
      "site content: English contact page shows the new brand, nav, title and legal",
      portalEn.title === "Leave a note · QA Robot Atelier" &&
        portalEn.brand === "QA Robot Atelier" &&
        JSON.stringify(portalEn.nav) === JSON.stringify(["Home", "Projects", "Launcher", "Resources", "Contact", "Notes", "Guestbook"]) &&
        JSON.stringify(portalEn.footerLinks) === JSON.stringify(["Home", "Notes", "Guestbook", "1323280131@qq.com"]) &&
        portalEn.footerLegal.includes("粤ICP备12345678号-1（QA 测试）") &&
        portalEn.footerLegal.includes("粤公网安备 44030002000001号") &&
        portalEn.copyright === "© 2026 QA Robot Atelier" &&
        portalEn.tagline === "" &&
        portalEn.metaDesc.startsWith("Send a note to QA Robot Atelier"),
      JSON.stringify(portalEn),
    );

    await publicPage.goto(`${BASE}/?lang=en`, { waitUntil: "domcontentloaded" });
    await publicPage.waitForFunction(() => document.getElementById("loader")?.hidden, null, { timeout: 45000 });
    await publicPage.locator('[data-nav="archive"]').click();
    await publicPage.waitForSelector("#drawer.is-open", { timeout: 6000 });
    await publicPage.waitForTimeout(650);
    const archiveEn = await publicPage.evaluate(() => ({
      wip: [...document.querySelectorAll(".wip")].map((item) => ({
        title: item.querySelector(".wip__title")?.textContent.trim(),
        category: item.querySelector(".wip__cat")?.textContent.trim(),
        status: item.querySelector(".chip--wip")?.textContent.trim(),
      })),
    }));
    await publicPage.locator('[data-ref="drawerClose"]').click();
    await publicPage.waitForTimeout(650);
    const homeEn = await publicPage.evaluate(() => ({
      brand: document.querySelector(".brand__name")?.textContent.trim(),
      heroLines: [...document.querySelectorAll(".hero__line")].map((node) => node.textContent.trim()),
      marks: [...document.querySelectorAll(".hero__mark-text")].map((node) => node.textContent.trim()),
      nav: [...document.querySelectorAll(".topnav__link")].map((node) => node.textContent.trim()),
      legal: document.querySelector(".stage-legal")?.innerText.replace(/\s+/g, " ").trim() ?? "",
    }));
    check(
      "site content: 3D English page shows new brand/hero/nav/legal and falls back to Chinese WIP fields",
      homeEn.brand === "QA Robot Atelier" &&
        JSON.stringify(homeEn.heroLines) === JSON.stringify(["Testing,", "ideas into machines."]) &&
        JSON.stringify(homeEn.marks) === JSON.stringify(["into machines."]) &&
        JSON.stringify(homeEn.nav) === JSON.stringify(["Home", "Projects", "Launcher", "Resources", "Contact", "Notes", "Guestbook"]) &&
        homeEn.legal.includes("© 2026 QA Robot Atelier") &&
        archiveEn.wip.length === 3 &&
        archiveEn.wip[0].title === "QA WIP One" &&
        archiveEn.wip[1].title === "第二代乒乓球发球机" &&
        archiveEn.wip[1].category === "机器人 / 嵌入式" &&
        archiveEn.wip[1].status === "结构迭代" &&
        archiveEn.wip[2].title === "QA New WIP",
      JSON.stringify({ homeEn, archiveEn }),
    );

    await publicPage.locator('[data-nav="workbench"]').click();
    await publicPage.waitForSelector("#drawer.is-open", { timeout: 5000 });
    await publicPage.waitForTimeout(500);
    const aboutEn = await publicPage.evaluate(() => ({
      title: document.querySelector(".p-title")?.textContent.trim(),
      lead: document.querySelector(".p-lead")?.textContent.trim(),
      paragraphs: [...document.querySelectorAll(".drawer__body .prose p")].map((p) => p.textContent.trim()),
    }));
    await publicPage.locator('[data-ref="drawerClose"]').click();
    await publicPage.waitForTimeout(450);
    await publicPage.locator('[data-nav="contact"]').click();
    await publicPage.waitForSelector("#drawer.is-open", { timeout: 5000 });
    await publicPage.waitForTimeout(500);
    const contactEn = await publicPage.evaluate(() => ({
      title: document.querySelector(".p-title")?.textContent.trim(),
      lead: document.querySelector(".p-lead")?.textContent.trim(),
      future: document.querySelector(".future")?.textContent.trim(),
      communityHint: document.querySelector(".qr__hint")?.textContent.trim(),
    }));
    await publicPage.locator('[data-ref="drawerClose"]').click();
    await publicPage.waitForTimeout(450);
    check(
      "site content: 3D English body copy appears and empty English falls back to Chinese",
      aboutEn.title === "About QA Workshop" &&
        aboutEn.lead === "QA About lead." &&
        aboutEn.paragraphs[0] === "First QA paragraph." &&
        aboutEn.paragraphs[1] === "Second QA paragraph." &&
        contactEn.title === "QA Contact" &&
        contactEn.lead === "QA contact lead." &&
        contactEn.future === "QA future plan copy." &&
        contactEn.communityHint === "QA 二维码提示。",
      JSON.stringify({ aboutEn, contactEn }),
    );

    // Clearing ICP + police removes the legal strip; portal shows its local-preview fallback.
    const withoutLegal = structuredClone(savedSettings);
    withoutLegal.legal.icp = "";
    withoutLegal.legal.police = "";
    const clearRes = await ctx.request.put(`${BASE}/api/admin/site-content`, { headers: { Origin: BASE }, data: withoutLegal });
    await publicPage.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    const clearedPortal = await publicPage.evaluate(() => ({
      legal: document.querySelector(".site-footer__legal")?.innerText.replace(/\s+/g, " ").trim(),
      links: document.querySelectorAll(".site-footer__legal a").length,
    }));
    await publicPage.goto(`${BASE}/?lang=zh`, { waitUntil: "domcontentloaded" });
    await publicPage.waitForFunction(() => document.getElementById("loader")?.hidden, null, { timeout: 45000 });
    const cleared3D = await publicPage.evaluate(() => ({
      strip: !!document.querySelector(".stage-legal"),
      title: document.title,
    }));
    check(
      "site content: clearing ICP and police hides the 3D strip and shows the portal fallback",
      clearRes.status() === 200 && clearedPortal.links === 0 && clearedPortal.legal.includes("本地预览") && cleared3D.strip === false,
      JSON.stringify({ status: clearRes.status(), clearedPortal, cleared3D }),
    );

    // Security: cross-origin writes, anonymous admin reads, unsafe legal URLs.
    const crossOrigin = await ctx.request.put(`${BASE}/api/admin/site-content`, { headers: { Origin: "https://evil.example" }, data: savedSettings });
    const anonRead = await fetch(`${BASE}/api/admin/site-content`);
    check("site content: cross-origin writes are rejected and anonymous reads are blocked", crossOrigin.status() === 403 && anonRead.status === 401, `${crossOrigin.status()}/${anonRead.status}`);
    const unsafe = structuredClone(savedSettings);
    unsafe.legal.icpHref = "javascript:alert(1)";
    unsafe.legal.policeHref = "ftp://evil.example/x";
    const unsafeRes = await ctx.request.put(`${BASE}/api/admin/site-content`, { headers: { Origin: BASE }, data: unsafe });
    const unsafeSettings = (await unsafeRes.json()).settings;
    check(
      "site content: unsafe legal links fall back to the official URLs",
      unsafeRes.status() === 200 && unsafeSettings.legal.icpHref === "https://beian.miit.gov.cn/" && unsafeSettings.legal.policeHref === "https://www.beian.gov.cn/",
      `${unsafeSettings.legal.icpHref} | ${unsafeSettings.legal.policeHref}`,
    );

    // Put the demo copy back so later screenshots and mobile checks use defaults.
    const restoreRes = await ctx.request.put(`${BASE}/api/admin/site-content`, { headers: { Origin: BASE }, data: initialSettings });
    const restored = (await restoreRes.json()).settings;
    await publicPage.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    const restoredPortal = await publicPage.evaluate(() => ({
      brand: document.querySelector(".site-brand__name")?.textContent.trim(),
      nav: [...document.querySelectorAll(".site-nav__link")].map((a) => a.textContent.trim()),
      legal: document.querySelector(".site-footer__legal")?.innerText.replace(/\s+/g, " ").trim(),
    }));
    check(
      "site content: restoring defaults brings back the original brand, nav and ICP placeholder",
      restoreRes.status() === 200 &&
        restored.brand.zh === initialSettings.brand.zh &&
        restored.nav.zh.note === initialSettings.nav.zh.note &&
        restored.legal.icp === initialSettings.legal.icp &&
        restoredPortal.brand === "DIY机器人工房" &&
        JSON.stringify(restoredPortal.nav) === JSON.stringify(["工房", "作品", "发球机", "资料", "联络", "日志", "写留言"]) &&
        restoredPortal.legal.includes("粤ICP备XXXXXXXX号（示例占位）"),
      JSON.stringify({ status: restoreRes.status(), restoredPortal }),
    );
    await publicPage.close();

    // Password change + re-login
    await page.locator('[data-nav="account"]').click();
    await page.waitForSelector("#password-form");
    check("account: both username and password forms are available", (await page.locator("#username-form").count()) === 1 && (await page.locator("[data-account-name]").first().innerText()) === ADMIN_USER);
    const badUsername = await page.request.post(`${BASE}/api/auth/username`, { data: { username: QA_USERNAME, currentPassword: "not-the-password" } });
    check("account: changing the username requires the current password", badUsername.status() === 400 && (await badUsername.json()).error.includes("当前密码不正确"));
    await page.locator("#account-username").fill(QA_USERNAME);
    await page.locator("#account-current-password").fill(ADMIN_PASS);
    await page.locator('#username-form button[type="submit"]').click();
    await page.waitForFunction((name) => document.querySelector(".admin-account__name")?.textContent.trim() === name, QA_USERNAME, { timeout: 8000 });
    const renamed = await page.evaluate(() => ({
      sidebar: document.querySelector(".admin-account__name")?.textContent.trim(),
      avatar: document.querySelector(".admin-account__avatar")?.textContent.trim(),
      lead: document.querySelector("[data-account-name]")?.textContent.trim(),
      input: document.querySelector("#account-username")?.value,
    }));
    check("account: username can be changed and the sidebar follows", renamed.sidebar === QA_USERNAME && renamed.avatar === "Q" && renamed.lead === QA_USERNAME && renamed.input === QA_USERNAME, JSON.stringify(renamed));
    await page.screenshot({ path: path.join(shotDir, "qa-16-admin-account.png") });
    const oldLogin = await page.request.post(`${BASE}/api/auth/login`, { data: { username: "admin", password: ADMIN_PASS } });
    check("account: the old username can no longer log in", oldLogin.status() === 401 || oldLogin.status() === 400, String(oldLogin.status()));
    ADMIN_USER = QA_USERNAME;
    // Use the request context for the intentional 400 so Chrome does not log
    // "Failed to load resource" into the page console; the UI path below tests
    // the successful change end to end.
    const badPw = await page.request.post(`${BASE}/api/auth/password`, {
      data: { currentPassword: "not-the-password", newPassword: NEW_PASS },
    });
    check("account: wrong current password is rejected", badPw.status() === 400 && (await badPw.json()).error.includes("当前密码不正确"));
    await page.locator("#pw-current").fill(ADMIN_PASS);
    await page.locator("#pw-new").fill(NEW_PASS);
    await page.locator("#pw-confirm").fill(NEW_PASS);
    await page.locator('#password-form button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector("#pw-new")?.value === "", { timeout: 8000 }).catch(() => {});
    check("account: password can be changed", (await page.locator("#pw-new").inputValue()) === "" && (await page.locator("[data-pw-error]").innerText()) === "");
    await page.locator("[data-action='logout']").click();
    await page.waitForSelector("#login-form");
    await page.locator("#login-username").fill(ADMIN_USER);
    await page.locator("#login-password").fill(NEW_PASS);
    await page.locator("[data-login-submit]").click();
    await page.waitForSelector(".view-title");
    check("account: new username + new password work for login", (await page.title()).includes("概览") && (await page.locator(".admin-account__name").innerText()) === ADMIN_USER);
    check("admin: zero console errors/warnings", logs.length === 0, logs.slice(0, 3).join(" | "));
  }

  /* ====================================================================== *
   * 3b. Security question + recovery, collections + search/pagination,
   *     admin-editable released projects, and visual cleanup
   * ====================================================================== */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 920 }, locale: "zh-CN" });
    contexts.push(ctx);
    const page = await ctx.newPage();
    const logs = noteConsole(page, "round2-admin");
    const RECOVERED_PASS = "QaRecover!2026";
    const login = async (username, password) => {
      await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#login-form");
      await page.locator("#login-username").fill(username);
      await page.locator("#login-password").fill(password);
      await page.locator("[data-login-submit]").click();
      await page.waitForSelector(".view-title", { timeout: 10000 });
    };
    await login(ADMIN_USER, NEW_PASS);

    // --- Security question + password recovery -------------------------
    const secBefore = await (await ctx.request.get(`${BASE}/api/admin/security-question`)).json();
    check("security question: starts unset for the QA admin", secBefore.ok && secBefore.configured === false && secBefore.question === "");
    await page.locator('[data-nav="account"]').click();
    await page.waitForSelector("#security-form");
    await page.waitForFunction(() => !document.querySelector("[data-security-status]")?.textContent.includes("正在读取"), null, { timeout: 8000 });
    check("security question: account page explains that it is not set yet", (await page.locator("[data-security-status]").innerText()).includes("还没有设置"));
    const badSec = await ctx.request.put(`${BASE}/api/admin/security-question`, {
      headers: { Origin: BASE },
      data: { currentPassword: "wrong-current", question: "我的第一台机器人叫什么？", answer: "小工" },
    });
    check(
      "security question: setting it requires the current password",
      badSec.status() === 400 && (await badSec.json()).error.includes("当前密码不正确"),
      String(badSec.status()),
    );
    await page.locator("#security-question").fill("我的第一台机器人叫什么？");
    await page.locator("#security-answer").fill("小工");
    await page.locator("#security-current-password").fill(NEW_PASS);
    await page.locator('#security-form button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector("[data-security-status]")?.textContent.includes("已设置"), null, { timeout: 8000 });
    const secAfter = await (await ctx.request.get(`${BASE}/api/admin/security-question`)).json();
    check(
      "security question: can be saved and is shown back without the answer",
      secAfter.configured === true && secAfter.question === "我的第一台机器人叫什么？" && !JSON.stringify(secAfter).includes("小工"),
      JSON.stringify(secAfter),
    );

    await page.locator('[data-action="logout"]').click();
    await page.waitForSelector("#login-form");
    check("login: forgot-password entry is visible", (await page.locator("[data-forgot-password]").count()) === 1 && (await page.locator("[data-forgot-password]").innerText()).includes("忘记密码"));
    await page.locator("[data-forgot-password]").click();
    await page.waitForSelector("#recovery-form");
    await page.locator("#recovery-username").fill(ADMIN_USER);
    await page.locator("[data-recovery-next]").click();
    await page.waitForSelector("[data-recovery-step-two]:not([hidden])");
    check("recovery: shows the saved security question", (await page.locator("[data-recovery-question]").innerText()) === "我的第一台机器人叫什么？");
    const wrongRecovery = await ctx.request.post(`${BASE}/api/auth/recovery`, {
      data: { username: ADMIN_USER, answer: "不对", newPassword: RECOVERED_PASS },
    });
    check(
      "recovery: a wrong answer is rejected",
      wrongRecovery.status() === 400 && (await wrongRecovery.json()).error.includes("密保答案不正确"),
      String(wrongRecovery.status()),
    );
    await page.locator("#recovery-answer").fill("小工");
    await page.locator("#recovery-new-password").fill(RECOVERED_PASS);
    await page.locator("#recovery-confirm-password").fill(RECOVERED_PASS);
    await page.locator("[data-recovery-submit]").click();
    await page.waitForSelector("#login-form", { timeout: 8000 });
    check("recovery: success returns to login with a clear message", (await page.locator("[data-login-error]").innerText()).includes("密码已重置"));
    const oldPw = await ctx.request.post(`${BASE}/api/auth/login`, { data: { username: ADMIN_USER, password: NEW_PASS } });
    const recPw = await ctx.request.post(`${BASE}/api/auth/login`, { data: { username: ADMIN_USER, password: RECOVERED_PASS } });
    check(
      "recovery: old password stops working and the new password works",
      oldPw.status() === 401 && recPw.status() === 200,
      `${oldPw.status()}/${recPw.status()}`,
    );
    const resetBack = await ctx.request.post(`${BASE}/api/auth/recovery`, {
      data: { username: ADMIN_USER, answer: "小工", newPassword: NEW_PASS },
    });
    check("recovery: password can be reset again with the security question", resetBack.status() === 200, String(resetBack.status()));
    await login(ADMIN_USER, NEW_PASS);

    // --- Collections + admin article search/pagination -----------------
    const collectionsRes = await ctx.request.get(`${BASE}/api/admin/collections`);
    const seededCols = (await collectionsRes.json()).collections || [];
    check(
      "collections: fresh seed ships two example collections with article counts",
      seededCols.length === 2 &&
        seededCols.find((item) => item.slug === "workshop-build")?.article_count === 2 &&
        seededCols.find((item) => item.slug === "locator")?.article_count === 1,
      JSON.stringify(seededCols.map((item) => [item.slug, item.article_count])),
    );
    const createCol = await ctx.request.post(`${BASE}/api/admin/collections`, {
      headers: { Origin: BASE },
      data: { name_zh: "QA 合集", name_en: "QA Collection", slug: "qa-collection", description_zh: "QA 搜索与分页测试", sort_order: 9 },
    });
    const qaCollection = (await createCol.json()).collection;
    check(
      "collections: can be created via the admin API",
      createCol.status() === 201 && qaCollection?.slug === "qa-collection" && qaCollection.article_count === 0,
      `${createCol.status()} ${JSON.stringify(qaCollection)}`,
    );
    const dupSlug = await ctx.request.post(`${BASE}/api/admin/collections`, {
      headers: { Origin: BASE },
      data: { name_zh: "重复合集", slug: "qa-collection" },
    });
    check("collections: duplicate slug is rejected", dupSlug.status() === 400 && (await dupSlug.json()).error.includes("已经被使用"), String(dupSlug.status()));
    const emptyCol = await ctx.request.post(`${BASE}/api/admin/collections`, { headers: { Origin: BASE }, data: { name_zh: "", name_en: "" } });
    check("collections: a name in at least one language is required", emptyCol.status() === 400, String(emptyCol.status()));

    const tempArticles = [];
    for (let i = 1; i <= 8; i += 1) {
      const res = await ctx.request.post(`${BASE}/api/admin/articles`, {
        headers: { Origin: BASE },
        data: {
          title_zh: `QA 分页 ${i}`,
          title_en: `QA Paging ${i}`,
          excerpt_zh: `分页摘要 ${i}`,
          excerpt_en: `Paging excerpt ${i}`,
          body_zh: `分页正文 ${i} 内容`,
          body_en: `Paging body ${i} content`,
          tags: ["QA分页"],
          status: "published",
          collection_id: qaCollection.id,
        },
      });
      const json = await res.json();
      if (res.status() === 201 && json.article?.collection_id === qaCollection.id) tempArticles.push(json.article);
    }
    check("collections: new articles can be assigned to a collection", tempArticles.length === 8, String(tempArticles.length));
    const unassignedRes = await ctx.request.post(`${BASE}/api/admin/articles`, {
      headers: { Origin: BASE },
      data: {
        title_zh: "QA 临时未归类",
        title_en: "QA Temp Unfiled",
        excerpt_zh: "稍后通过后台编辑器选合集",
        excerpt_en: "Collection chosen later in the editor",
        body_zh: "这篇用来测试在编辑器里选择合集。",
        body_en: "This note tests choosing a collection in the editor.",
        status: "published",
      },
    });
    const unassigned = (await unassignedRes.json()).article;
    if (unassigned?.id) tempArticles.push(unassigned);
    check("articles: a new article starts without a collection", unassignedRes.status() === 201 && unassigned.collection_id === null);

    await page.locator('[data-nav="articles"]').click();
    await page.waitForSelector(".article-row");
    await page.waitForTimeout(300);
    const adminListInfo = await page.evaluate(() => ({
      rows: document.querySelectorAll(".article-row").length,
      pagination: Boolean(document.querySelector(".article-pagination")),
      filter: Boolean(document.querySelector("#article-collection-filter")),
      search: Boolean(document.querySelector("#article-search")),
    }));
    check(
      "admin articles: many notes get search, collection filter and pagination",
      adminListInfo.rows === 10 && adminListInfo.pagination && adminListInfo.filter && adminListInfo.search,
      JSON.stringify(adminListInfo),
    );
    await page.locator("#article-search").fill("QA 分页 3");
    await page.waitForTimeout(250);
    check(
      "admin articles: search finds a note by Chinese title",
      (await page.locator(".article-row").count()) === 1 && (await page.locator(".article-row__title").innerText()).includes("QA 分页 3"),
    );
    await page.locator("#article-search").fill("Paging 5");
    await page.waitForTimeout(250);
    check(
      "admin articles: search matches English titles",
      (await page.locator(".article-row").count()) === 1 && (await page.locator(".article-row__title").innerText()).includes("QA 分页 5"),
    );
    await page.locator("#article-search").fill("");
    await page.locator("#article-collection-filter").selectOption(String(qaCollection.id));
    await page.waitForTimeout(250);
    check("admin articles: collection filter narrows the list", (await page.locator(".article-row").count()) === 8, String(await page.locator(".article-row").count()));

    // Choose the collection in the editor and save.
    await page.goto(`${BASE}/admin#/articles/${unassigned.id}/edit`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#article-collection", { timeout: 8000 });
    const editorOptions = await page.locator("#article-collection option").allInnerTexts();
    await page.locator("#article-collection").selectOption(String(qaCollection.id));
    const [articleSaveResp] = await Promise.all([
      page.waitForResponse((r) => r.url().includes(`/api/admin/articles/${unassigned.id}`) && r.request().method() === "PUT"),
      page.locator("[data-save-button]").first().click(),
    ]);
    const assigned = (await (await ctx.request.get(`${BASE}/api/admin/articles/${unassigned.id}`)).json()).article;
    check(
      "articles: editor lists collections and saves the chosen collection",
      articleSaveResp.status() === 200 &&
        editorOptions.some((text) => text.includes("QA 合集")) &&
        editorOptions.some((text) => text.includes("工房搭建")) &&
        assigned.collection_id === qaCollection.id,
      JSON.stringify({ options: editorOptions, collection_id: assigned.collection_id }),
    );

    // Collections management UI: create, rename, delete.
    await page.locator('[data-nav="collections"]').click();
    await page.waitForSelector(".collection-row");
    const rowsBefore = await page.locator(".collection-row").count();
    await page.locator("[data-collection-new]").first().click();
    await page.locator("#collection-name-zh").fill("QA 界面合集");
    await page.locator("#collection-form button[type=submit]").click();
    await page.waitForFunction(() => [...document.querySelectorAll(".collection-row h2")].some((node) => node.textContent.includes("QA 界面合集")), null, { timeout: 8000 });
    const uiRow = page.locator(".collection-row", { hasText: "QA 界面合集" });
    await uiRow.locator("[data-collection-edit]").click();
    await page.locator("#collection-name-zh").fill("QA 界面合集（改）");
    await page.locator("#collection-form button[type=submit]").click();
    await page.waitForFunction(() => [...document.querySelectorAll(".collection-row h2")].some((node) => node.textContent.includes("QA 界面合集（改）")), null, { timeout: 8000 });
    check("collections UI: create and rename work", (await page.locator(".collection-row").count()) === rowsBefore + 1);
    const renamedRow = page.locator(".collection-row", { hasText: "QA 界面合集（改）" });
    await renamedRow.locator("[data-collection-delete]").click();
    await page.locator("[data-modal-confirm]").click();
    await page.waitForFunction(() => ![...document.querySelectorAll(".collection-row h2")].some((node) => node.textContent.includes("QA 界面合集（改）")), null, { timeout: 8000 });
    check("collections UI: delete removes the collection after confirmation", (await page.locator(".collection-row").count()) === rowsBefore);

    // --- Public journal search / collection filter / pagination --------
    const pub = await ctx.newPage();
    const pubLogs = noteConsole(pub, "round2-public");
    await pub.goto(`${BASE}/articles`, { waitUntil: "domcontentloaded" });
    const list1 = await pub.evaluate(() => ({
      cards: document.querySelectorAll(".note-card").length,
      pagination: document.querySelector(".journal-pagination")?.innerText.replace(/\s+/g, " ").trim() || "",
      chips: [...document.querySelectorAll(".collection-chip")].map((node) => node.textContent.trim()),
      featured: document.querySelectorAll(".note-card--featured").length,
      search: Boolean(document.querySelector(".journal-search")),
      heroRule: document.querySelectorAll(".journal-hero__rule").length,
      headingExtras: document.querySelectorAll(".section-heading span").length,
      footTagline: document.querySelectorAll(".site-footer__tagline, .site-footer__note").length,
      footerText: document.querySelector(".site-footer")?.innerText.replace(/\s+/g, " ").trim() || "",
      footerBorder: getComputedStyle(document.querySelector(".site-footer__bottom")).borderTopWidth,
    }));
    check(
      "journal: page 1 shows 7 cards, search, collection chips and pagination",
      list1.cards === 7 && list1.pagination.includes("1 / 2") && list1.featured === 1 && list1.search && list1.chips.includes("QA 合集") && list1.chips.includes("工房搭建"),
      JSON.stringify(list1),
    );
    check(
      "journal visual cleanup: right-side rules/counts and footer tagline are gone",
      list1.heroRule === 0 && list1.headingExtras === 0 && list1.footTagline === 0 && !list1.footerText.includes("把想法，做成会动的机器") && list1.footerBorder === "0px" && list1.footerText.includes("粤ICP备"),
      JSON.stringify({ heroRule: list1.heroRule, headingExtras: list1.headingExtras, footTagline: list1.footTagline, footerBorder: list1.footerBorder }),
    );
    await pub.screenshot({ path: path.join(shotDir, "qa-17-journal-search.png") });

    const searchZh = `${BASE}/articles?q=${encodeURIComponent("QA 分页")}`;
    await pub.goto(searchZh, { waitUntil: "domcontentloaded" });
    const searchInfo = await pub.evaluate(() => ({
      results: document.querySelector(".journal-results")?.innerText.replace(/\s+/g, " ").trim() || "",
      cards: document.querySelectorAll(".note-card").length,
      featured: document.querySelectorAll(".note-card--featured").length,
      nextHref: document.querySelector(".journal-pagination a[rel=next]")?.getAttribute("href") || "",
      pagination: document.querySelector(".journal-pagination")?.innerText.replace(/\s+/g, " ").trim() || "",
    }));
    check(
      "search: Chinese keyword narrows results and pagination keeps the query",
      searchInfo.results.includes("找到 8 篇") && searchInfo.cards === 7 && searchInfo.featured === 0 && searchInfo.nextHref.includes("q=") && decodeURIComponent(searchInfo.nextHref.replace(/\+/g, " ")).includes("QA 分页") && searchInfo.nextHref.includes("page=2"),
      JSON.stringify(searchInfo),
    );
    await pub.screenshot({ path: path.join(shotDir, "qa-18-journal-search-results.png") });

    await pub.goto(`${BASE}/articles?collection=qa-collection`, { waitUntil: "domcontentloaded" });
    const colInfo = await pub.evaluate(() => ({
      results: document.querySelector(".journal-results")?.innerText.replace(/\s+/g, " ").trim() || "",
      cards: document.querySelectorAll(".note-card").length,
      activeChip: document.querySelector(".collection-chip.is-active")?.textContent.trim(),
      featured: document.querySelectorAll(".note-card--featured").length,
      nextHref: document.querySelector(".journal-pagination a[rel=next]")?.getAttribute("href") || "",
    }));
    await pub.goto(`${BASE}/articles?collection=qa-collection&page=2`, { waitUntil: "domcontentloaded" });
    const colPage2 = await pub.evaluate(() => ({
      cards: document.querySelectorAll(".note-card").length,
      prevHref: document.querySelector(".journal-pagination a[rel=prev]")?.getAttribute("href") || "",
    }));
    check(
      "collections: public filter shows the collection's notes across two pages",
      colInfo.results.includes("合集：QA 合集") &&
        colInfo.results.includes("找到 9 篇") &&
        colInfo.cards === 7 &&
        colInfo.featured === 0 &&
        colInfo.activeChip === "QA 合集" &&
        colPage2.cards === 2 &&
        colPage2.prevHref.includes("collection=qa-collection"),
      JSON.stringify({ colInfo, colPage2 }),
    );
    await pub.goto(`${BASE}/articles?q=zzzz-no-such-note`, { waitUntil: "domcontentloaded" });
    check(
      "search: no matches shows a dedicated empty state with a clear-filters link",
      (await pub.locator(".journal-empty h2").innerText()).includes("没有找到匹配的文章") && (await pub.locator(".journal-empty a.btn--amber").getAttribute("href")) === "/articles",
    );
    await pub.goto(`${BASE}/en/articles?q=paging`, { waitUntil: "domcontentloaded" });
    const enSearch = await pub.evaluate(() => ({
      placeholder: document.querySelector(".journal-search__input")?.getAttribute("placeholder") || "",
      results: document.querySelector(".journal-results")?.innerText.replace(/\s+/g, " ").trim() || "",
      cards: document.querySelectorAll(".note-card").length,
    }));
    check(
      "search (en): English keyword works and the search UI is localised",
      enSearch.placeholder === "Search titles, summaries or tags" && enSearch.results.includes("8 notes found") && enSearch.cards === 7,
      JSON.stringify(enSearch),
    );
    await pub.goto(`${BASE}/articles/${tempArticles[0].slug}`, { waitUntil: "domcontentloaded" });
    const articleCollection = await pub.evaluate(() => ({
      text: document.querySelector(".article-collection")?.innerText.trim() || "",
      href: document.querySelector(".article-collection")?.getAttribute("href") || "",
    }));
    check(
      "article page: shows a link back to its collection",
      articleCollection.text.includes("QA 合集") && articleCollection.href === "/articles?collection=qa-collection",
      JSON.stringify(articleCollection),
    );

    // --- Released projects CRUD + 3D archive / footer cleanup ----------
    const siteBefore = (await (await ctx.request.get(`${BASE}/api/admin/site-content`)).json()).settings;
    check(
      "released projects: defaults ship with full detail data (specs, links, notes)",
      Array.isArray(siteBefore.released) &&
        siteBefore.released.length === 2 &&
        siteBefore.released[0].specs.length >= 3 &&
        siteBefore.released[0].links.some((link) => link.primary) &&
        siteBefore.released[1].cover.includes("locator-v1.jpg"),
      JSON.stringify({ count: siteBefore.released?.length }),
    );
    await page.locator('[data-nav="site"]').click();
    await page.waitForSelector("[data-released-card]");
    await page.locator("[data-toggle-site-en]").click();
    await page.waitForFunction(
      () => {
        const en = document.querySelector('[data-released-field="titleEn"]');
        return en && en.offsetParent !== null;
      },
      null,
      { timeout: 5000 },
    );
    check(
      "site content UI: released projects are editable in the admin",
      (await page.locator("[data-released-card]").count()) === 2 && (await page.locator("[data-released-add]").count()) === 1,
    );
    await page.locator("[data-released-add]").click();
    const newCard = page.locator("[data-released-card]").last();
    await newCard.locator('[data-released-field="titleZh"]').fill("QA 新发布项目");
    await newCard.locator('[data-released-field="titleEn"]').fill("QA New Release");
    await newCard.locator('[data-released-field="summaryZh"]').fill("这是 QA 通过后台添加的已发布项目。");
    await newCard.locator('[data-released-field="tagsZh"]').fill("QA, 新项目");
    await newCard.locator("details.site-more summary").click();
    await newCard.locator('[data-released-field="descriptionZh"]').fill("QA 完整说明。");
    await newCard.locator("[data-spec-add]").click();
    const specRow = newCard.locator("[data-spec-row]").last();
    await specRow.locator('[data-spec-field="labelZh"]').fill("主控");
    await specRow.locator('[data-spec-field="valueZh"]').fill("ESP32");
    await newCard.locator("[data-link-add]").click();
    const linkRow = newCard.locator("[data-link-row]").last();
    await linkRow.locator('[data-link-field="labelZh"]').fill("QA 演示");
    await linkRow.locator('[data-link-field="href"]').fill("https://example.com/qa-demo");
    const [siteSaveResp] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/admin/site-content") && r.request().method() === "PUT"),
      page.locator("[data-site-save]").first().click(),
    ]);
    const savedSite = (await (await ctx.request.get(`${BASE}/api/admin/site-content`)).json()).settings;
    const qaProject = savedSite.released.find((item) => item.titleZh === "QA 新发布项目");
    check(
      "released projects: admin add + save persists specs, links and tags",
      siteSaveResp.status() === 200 &&
        savedSite.released.length === 3 &&
        qaProject?.specs?.[0]?.valueZh === "ESP32" &&
        qaProject?.links?.[0]?.href === "https://example.com/qa-demo" &&
        qaProject?.tagsZh.includes("QA"),
      JSON.stringify({ count: savedSite.released.length, qaProject }),
    );
    await newCard.locator('[data-released-field="titleZh"]').fill("QA 新发布项目（改）");
    await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/admin/site-content") && r.request().method() === "PUT"),
      page.locator("[data-site-save]").first().click(),
    ]);
    const editedSite = (await (await ctx.request.get(`${BASE}/api/admin/site-content`)).json()).settings;
    check(
      "released projects: editing an existing project persists the new title",
      editedSite.released.some((item) => item.titleZh === "QA 新发布项目（改）") && editedSite.released.length === 3,
    );

    const archivePage = await ctx.newPage();
    const archiveLogs = noteConsole(archivePage, "round2-archive");
    const waitArchive = async (target) => {
      await target.goto(`${BASE}/?qa=${Date.now()}#archive`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await target.waitForFunction(() => {
        const loader = document.getElementById("loader");
        return loader && (loader.hidden || loader.classList.contains("is-done"));
      }, { timeout: 30000 });
      await target.waitForSelector("#drawer.is-open", { timeout: 12000 });
      await target.waitForTimeout(800);
    };
    await waitArchive(archivePage);
    const archiveInfo = await archivePage.evaluate(() => {
      const cards = [...document.querySelectorAll("#sec-released .proj")];
      const qaCard = cards.find((card) => card.querySelector(".proj__title")?.textContent.includes("QA 新发布项目"));
      const footer = document.querySelector("#drawer .site-foot");
      const meta = document.querySelector("#drawer .site-foot__meta");
      const footerStyle = footer ? getComputedStyle(footer) : null;
      const metaStyle = meta ? getComputedStyle(meta) : null;
      return {
        qaTitle: qaCard?.querySelector(".proj__title")?.textContent.trim() || "",
        qaDemo: qaCard?.querySelector(".mini-link")?.textContent.trim() || "",
        decorative: document.querySelectorAll("#drawer .sec-head__line, #drawer .sec-head__count, #drawer .p-end, #drawer .archive-foot").length,
        footerText: footer?.innerText.replace(/\s+/g, " ").trim() || "",
        footerBorderTop: footerStyle?.borderTopWidth || "",
        footerPaddingTop: footerStyle?.paddingTop || "",
        metaMarginTop: metaStyle?.marginTop || "",
        metaBorderTop: metaStyle?.borderTopWidth || "",
        drawerBrandCount: (footer?.innerText.match(/DIY机器人工房/g) || []).length,
      };
    });
    check(
      "3D archive: the admin-added released project appears with its demo link",
      archiveInfo.qaTitle === "QA 新发布项目（改）" && archiveInfo.qaDemo === "QA 演示",
      JSON.stringify(archiveInfo),
    );
    check(
      "3D archive visual cleanup: right-side rules, numbers and closing rows are removed",
      archiveInfo.decorative === 0,
      JSON.stringify({ decorative: archiveInfo.decorative }),
    );
    check(
      "3D panel footer: one dark rule sits tightly above copyright/ICP without a duplicate brand",
      archiveInfo.footerBorderTop !== "0px" &&
        archiveInfo.footerPaddingTop === "9px" &&
        archiveInfo.metaMarginTop === "0px" &&
        archiveInfo.metaBorderTop === "0px" &&
        archiveInfo.footerText.includes("© 2026") &&
        archiveInfo.footerText.includes("粤ICP备") &&
        archiveInfo.drawerBrandCount === 1,
      JSON.stringify(archiveInfo),
    );
    await archivePage.screenshot({ path: path.join(shotDir, "qa-19-archive-new-project.png") });

    // Many projects: released folds after 4, WIP after 6.
    const many = JSON.parse(JSON.stringify(editedSite));
    for (let i = 1; i <= 5; i += 1) {
      const clone = JSON.parse(JSON.stringify(editedSite.released[0]));
      clone.id = `qa-extra-${i}`;
      clone.index = String(100 + i);
      clone.titleZh = `QA 额外项目 ${i}`;
      clone.titleEn = `QA Extra Project ${i}`;
      clone.featured = false;
      many.released.push(clone);
    }
    for (let i = 1; i <= 4; i += 1) {
      const clone = JSON.parse(JSON.stringify(editedSite.wip[0]));
      clone.id = `qa-extra-wip-${i}`;
      clone.index = String(200 + i);
      clone.titleZh = `QA 在研额外 ${i}`;
      clone.titleEn = `QA Extra WIP ${i}`;
      many.wip.push(clone);
    }
    const manySave = await ctx.request.put(`${BASE}/api/admin/site-content`, { headers: { Origin: BASE }, data: many });
    check("released projects: many projects can be saved (8 released + 7 WIP)", manySave.status() === 200, String(manySave.status()));
    await waitArchive(archivePage);
    const manyInfo = await archivePage.evaluate(() => ({
      releasedInitial: document.querySelectorAll("#sec-released > .proj").length,
      releasedDetails: document.querySelectorAll("#sec-released + .more-projects").length,
      releasedSummary: document.querySelector("#sec-released + .more-projects summary")?.textContent.trim() || "",
      releasedOpen: document.querySelector("#sec-released + .more-projects")?.open,
      releasedExtra: document.querySelectorAll("#sec-released + .more-projects .proj").length,
      wipInitial: document.querySelectorAll("#sec-wip > .wip").length,
      wipDetails: document.querySelectorAll("#sec-wip + .more-projects").length,
      wipExtra: document.querySelectorAll("#sec-wip + .more-projects .wip").length,
      wipSummary: document.querySelector("#sec-wip + .more-projects summary")?.textContent.trim() || "",
    }));
    check(
      "3D archive: released and WIP lists fold overflow items behind view-all controls",
      manyInfo.releasedInitial === 4 &&
        manyInfo.releasedDetails === 1 &&
        manyInfo.releasedOpen === false &&
        manyInfo.releasedExtra === 4 &&
        manyInfo.releasedSummary.includes("8") &&
        manyInfo.wipInitial === 6 &&
        manyInfo.wipDetails === 1 &&
        manyInfo.wipExtra === 1 &&
        manyInfo.wipSummary.includes("1"),
      JSON.stringify(manyInfo),
    );
    await archivePage.locator("#sec-released + .more-projects summary").click();
    const releasedOpened = await archivePage.evaluate(() => ({
      open: document.querySelector("#sec-released + .more-projects")?.open,
      titles: [...document.querySelectorAll("#drawer .sec--first .proj__title")].map((node) => node.textContent.trim()),
    }));
    check(
      "3D archive: view-all expands to every released project",
      releasedOpened.open === true && releasedOpened.titles.length === 8 && releasedOpened.titles.includes("QA 额外项目 5"),
      JSON.stringify(releasedOpened),
    );
    await archivePage.evaluate(() => {
      const scroller = document.querySelector("#drawer .drawer__scroll");
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    });
    await archivePage.waitForTimeout(350);
    await archivePage.screenshot({ path: path.join(shotDir, "qa-20-archive-many.png") });
    await archivePage.close();

    // Remove the QA project in the UI and restore the initial settings.
    await page.bringToFront();
    await page.locator('[data-nav="site"]').click();
    await page.waitForSelector("[data-released-card]");
    await page.locator("[data-released-card]", { hasText: "QA 新发布项目（改）" }).locator("[data-released-remove]").click();
    await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/admin/site-content") && r.request().method() === "PUT"),
      page.locator("[data-site-save]").first().click(),
    ]);
    const afterRemove = (await (await ctx.request.get(`${BASE}/api/admin/site-content`)).json()).settings;
    check(
      "released projects: remove + save drops the project",
      afterRemove.released.length === 2 && afterRemove.released.every((item) => !item.titleZh.includes("QA 新发布项目")),
      String(afterRemove.released.length),
    );
    const restoreSite = await ctx.request.put(`${BASE}/api/admin/site-content`, { headers: { Origin: BASE }, data: siteBefore });
    check("released projects: defaults are restored after the QA block", restoreSite.status() === 200, String(restoreSite.status()));

    // Clean up temporary articles + collection so later checks see normal data.
    for (const article of tempArticles) {
      await ctx.request.delete(`${BASE}/api/admin/articles/${article.id}`, { headers: { Origin: BASE } });
      await ctx.request.delete(`${BASE}/api/admin/articles/${article.id}`, { headers: { Origin: BASE } });
    }
    const cleanupCol = await ctx.request.delete(`${BASE}/api/admin/collections/${qaCollection.id}`, { headers: { Origin: BASE } });
    check("QA cleanup: temporary notes and collection are removed", cleanupCol.status() === 200, String(cleanupCol.status()));

    // Empty recycle bin: cancelling keeps trashed notes; confirming permanently
    // deletes only what is already in the bin.
    const beforeTrashEmpty = (await (await ctx.request.get(`${BASE}/api/admin/articles`)).json()).articles.length;
    for (let i = 1; i <= 2; i += 1) {
      const createdTrash = await ctx.request.post(`${BASE}/api/admin/articles`, {
        headers: { Origin: BASE },
        data: { title_zh: `QA 回收站清空测试 ${i}`, body_zh: `准备被清空的草稿 ${i}`, status: "draft" },
      });
      const trashArticle = (await createdTrash.json()).article;
      await ctx.request.delete(`${BASE}/api/admin/articles/${trashArticle.id}`, { headers: { Origin: BASE } });
    }
    await page.locator('[data-nav="articles"]').click();
    await page.waitForSelector(".article-row");
    await page.locator('[data-article-mode="trash"]').click();
    await page.waitForSelector("[data-empty-trash]");
    const trashBefore = await page.locator(".article-row").count();
    await page.locator("[data-empty-trash]").click();
    const trashConfirmText = await page.locator(".modal__body").innerText();
    check(
      "empty trash: confirmation warns that trashed notes are deleted permanently",
      trashBefore === 2 && trashConfirmText.includes("永久删除") && trashConfirmText.includes("无法恢复") && trashConfirmText.includes("回收站外"),
      trashConfirmText,
    );
    await page.locator("[data-modal-cancel]").click();
    await page.waitForTimeout(250);
    const afterCancel = (await (await ctx.request.get(`${BASE}/api/admin/articles`)).json()).trash.length;
    check("empty trash: cancelling keeps the trashed notes", afterCancel === 2 && (await page.locator(".article-row").count()) === 2, String(afterCancel));
    await page.locator("[data-empty-trash]").click();
    await page.locator("[data-modal-confirm]").click();
    await page.waitForFunction(() => document.querySelectorAll(".article-row").length === 0, null, { timeout: 8000 });
    const afterTrashData = await (await ctx.request.get(`${BASE}/api/admin/articles`)).json();
    check(
      "empty trash: confirming permanently removes all trashed notes but keeps active notes",
      afterTrashData.trash.length === 0 && afterTrashData.articles.length === beforeTrashEmpty,
      JSON.stringify({ trash: afterTrashData.trash.length, active: afterTrashData.articles.length, before: beforeTrashEmpty }),
    );
    check(
      "empty trash: the button disappears and the empty-bin state is shown",
      (await page.locator("[data-empty-trash]").count()) === 0 && (await page.locator(".empty-state").innerText()).includes("回收站是空的"),
    );

    // Inbox quick delete: one-click trash button on each message row, with a
    // confirmation; there is intentionally no "clear all messages" action.
    await page.locator('[data-nav="messages"]').click();
    await page.waitForSelector(".message-item");
    const messagesBefore = await page.locator(".message-item").count();
    const quickDeleteCount = await page.locator(".message-quick-delete").count();
    await page.locator(".message-quick-delete").first().click();
    const quickDeleteConfirm = await page.locator(".modal__body").innerText();
    check(
      "inbox quick delete: every message row has a delete button and confirmation warns it is permanent",
      messagesBefore >= 3 &&
        quickDeleteCount === messagesBefore &&
        quickDeleteConfirm.includes("永久删除") &&
        quickDeleteConfirm.includes("无法恢复") &&
        (await page.locator("[data-clear-messages]").count()) === 0,
      JSON.stringify({ messagesBefore, quickDeleteCount, quickDeleteConfirm }),
    );
    await page.locator("[data-modal-cancel]").click();
    await page.waitForTimeout(250);
    const messagesAfterCancel = (await (await ctx.request.get(`${BASE}/api/admin/messages`)).json()).messages.length;
    check(
      "inbox quick delete: cancelling keeps the message",
      messagesAfterCancel === messagesBefore && (await page.locator(".message-item").count()) === messagesBefore,
      `${messagesAfterCancel}/${messagesBefore}`,
    );
    await page.locator(".message-quick-delete").first().click();
    await page.locator("[data-modal-confirm]").click();
    await page.waitForFunction((n) => document.querySelectorAll(".message-item").length === n - 1, messagesBefore, { timeout: 8000 });
    const messagesAfterDelete = (await (await ctx.request.get(`${BASE}/api/admin/messages`)).json()).messages.length;
    check(
      "inbox quick delete: confirming removes that message immediately",
      messagesAfterDelete === messagesBefore - 1 && (await page.locator(".message-item").count()) === messagesBefore - 1,
      `${messagesAfterDelete}/${messagesBefore}`,
    );

    // Dashboard: balanced two-column layout with quick actions under messages.
    await page.locator('[data-nav="dashboard"]').click();
    await page.waitForSelector(".dashboard-columns .a-panel");
    await page.waitForTimeout(350);
    const dashLayout = await page.evaluate(() => {
      const rect = (selector) => {
        const node = document.querySelector(selector);
        if (!node) return null;
        const box = node.getBoundingClientRect();
        return { top: Math.round(box.top), bottom: Math.round(box.bottom), left: Math.round(box.left), right: Math.round(box.right), height: Math.round(box.height) };
      };
      return {
        messages: rect(".dashboard-panel--messages"),
        articles: rect(".dashboard-panel--articles"),
        tip: rect(".dashboard-columns > .tip-card"),
        quick: rect(".dashboard-panel--quick"),
        titles: [...document.querySelectorAll(".dashboard-columns .a-panel__title")].map((node) => node.textContent.trim()),
      };
    });
    check(
      "dashboard: message/article panels and tip/quick panels share aligned bottoms and columns",
      dashLayout.messages &&
        dashLayout.articles &&
        dashLayout.tip &&
        dashLayout.quick &&
        dashLayout.titles.includes("最近的留言") &&
        dashLayout.titles.includes("快捷操作") &&
        dashLayout.titles.includes("最近的文章") &&
        Math.abs(dashLayout.messages.bottom - dashLayout.articles.bottom) <= 2 &&
        Math.abs(dashLayout.tip.bottom - dashLayout.quick.bottom) <= 2 &&
        dashLayout.tip.top >= dashLayout.messages.bottom &&
        dashLayout.quick.top >= dashLayout.articles.bottom &&
        dashLayout.messages.left === dashLayout.tip.left &&
        dashLayout.articles.left === dashLayout.quick.left &&
        dashLayout.messages.left < dashLayout.articles.left,
      JSON.stringify(dashLayout),
    );
    await page.screenshot({ path: path.join(shotDir, "qa-21-dashboard-balanced.png") });

    check("round 2 features: zero admin console errors/warnings", logs.length === 0, logs.slice(0, 3).join(" | "));
    check("round 2 features: zero public console errors/warnings", pubLogs.length === 0 && archiveLogs.length === 0, [...pubLogs, ...archiveLogs].slice(0, 3).join(" | "));
  }

  /* ====================================================================== *
   * 4. Mobile: public pages, admin shell, login with the new QA password
   * ====================================================================== */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "zh-CN" });
    contexts.push(ctx);
    const page = await ctx.newPage();
    noteConsole(page, "mobile");
    for (const [name, url] of [
      ["journal mobile", "/articles"],
      ["en journal mobile", "/en/articles"],
      ["contact mobile", "/contact"],
    ]) {
      await page.goto(`${BASE}${url}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(350);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      check(`${name}: no horizontal overflow`, !overflow);
      if (url === "/articles") {
        await page.locator("[data-nav-toggle]").click();
        await page.waitForTimeout(250);
        check("journal mobile: nav toggle opens menu", await page.locator("#site-nav").evaluate((node) => node.classList.contains("is-open")));
        const mobileToggle = await page.evaluate(() => {
          const button = document.querySelector(".site-nav-toggle");
          const label = button?.querySelector(":scope > span");
          return { text: button?.innerText.trim(), transform: label ? getComputedStyle(label).transform : null };
        });
        check("journal mobile: nav toggle label stays upright when open", mobileToggle.text === "目录" && mobileToggle.transform === "none", JSON.stringify(mobileToggle));
        await page.screenshot({ path: path.join(shotDir, "qa-11-journal-mobile-menu.png") });
      }
      if (url === "/contact") await page.screenshot({ path: path.join(shotDir, "qa-12-contact-mobile.png"), fullPage: true });
    }
    // 3D EN mobile topbar (layout only; no need to wait for the full scene)
    await page.goto(`${BASE}/?lang=en`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);
    const mobileHome = await page.evaluate(() => {
      const actions = document.querySelector(".topbar__actions")?.getBoundingClientRect();
      const menu = document.querySelector(".tb-btn--menu");
      return { sw: document.documentElement.scrollWidth, iw: window.innerWidth, actionsRight: actions?.right ?? 0, menuDisplay: menu ? getComputedStyle(menu).display : "none" };
    });
    check("home (en, 390px): topbar fits and menu is available", mobileHome.sw <= mobileHome.iw + 1 && mobileHome.actionsRight <= mobileHome.iw + 1 && mobileHome.menuDisplay !== "none", JSON.stringify(mobileHome));

    await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#login-form");
    await page.locator("#login-username").fill(ADMIN_USER);
    await page.locator("#login-password").fill(NEW_PASS);
    await page.locator("[data-login-submit]").click();
    await page.waitForSelector(".view-title");
    await page.waitForTimeout(800);
    const adminMobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    check("admin mobile: dashboard has no horizontal overflow", !adminMobileOverflow);
    const mobileAdminChrome = await page.evaluate(() => {
      const menu = document.querySelector('[data-action="toggle-sidebar"]')?.getBoundingClientRect();
      return {
        topbar: !!document.querySelector(".admin-topbar"),
        menuX: Math.round(menu?.x ?? 99),
        menuY: Math.round(menu?.y ?? 99),
        viewPadTop: getComputedStyle(document.querySelector(".admin-view")).paddingTop,
      };
    });
    check("admin mobile: no topbar; menu button sits in the content corner", !mobileAdminChrome.topbar && mobileAdminChrome.menuX <= 20 && mobileAdminChrome.menuY <= 30 && mobileAdminChrome.viewPadTop === "66px", JSON.stringify(mobileAdminChrome));
    await page.locator('[data-action="toggle-sidebar"]').click();
    await page.waitForTimeout(350);
    check("admin mobile: sidebar opens", await page.locator(".admin-sidebar").evaluate((node) => node.getBoundingClientRect().x >= -1));
    await page.locator('[data-nav="messages"]').click();
    await page.waitForSelector(".message-item");
    await page.locator(".message-item").first().click();
    await page.waitForTimeout(800);
    check("admin mobile: message detail + back action work", (await page.locator(".message-detail__back").isVisible()) && (await page.locator(".message-detail__name").isVisible()));
    await page.screenshot({ path: path.join(shotDir, "qa-13-admin-mobile-message.png") });
    await page.locator(".message-detail__back").click();
    await page.waitForTimeout(250);
    check("admin mobile: back returns to message list", await page.locator(".message-item").first().isVisible());
  }

  check("whole run: zero browser console errors or warnings", consoleErrors.length === 0, consoleErrors.slice(0, 4).join(" | "));
} catch (error) {
  console.error("\nQA RUN ABORTED:", error);
  failed += 1;
} finally {
  for (const ctx of contexts) {
    try {
      await ctx.close();
    } catch {
      /* ignore */
    }
  }
  if (browser) {
    try {
      await browser.close();
    } catch {
      /* ignore */
    }
  }
  server.kill();
  await new Promise((resolve) => setTimeout(resolve, 400));
  rmSync(qaDataDir, { recursive: true, force: true });
}

const summary = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  passed,
  failed,
  total: passed + failed,
  consoleErrors,
  checks: results,
  serverLogTail: failed ? serverLog.slice(-3000) : undefined,
};
writeFileSync(reportPath, JSON.stringify(summary, null, 2), "utf8");
console.log(`\nSUMMARY: ${passed}/${passed + failed} passed; console issues: ${consoleErrors.length}`);
console.log(`Report: ${reportPath}`);
if (failed) {
  console.log("FAILED:", results.filter((r) => !r.ok).map((r) => `${r.name} ${r.detail}`).join("\n"));
  process.exitCode = 1;
}
