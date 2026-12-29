import { chromium } from "playwright-core";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const exe =
  process.env.BROWSER_EXE ||
  ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((candidate) => existsSync(candidate)) ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4190/";
const out = "../deliverables/qa/screenshots";
mkdirSync(out, { recursive: true });

const report = { base: BASE, checks: [], screenshots: [], errors: [], links: {} };
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok: !!ok, detail });
  report.checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
}

const browser = await chromium.launch({
  executablePath: exe,
  headless: true,
    args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-extensions"],
});

async function openPage(opts) {
  const ctx = await browser.newContext({
    viewport: opts.viewport,
    locale: "zh-CN",
    deviceScaleFactor: opts.dsf ?? 1,
    isMobile: opts.isMobile ?? false,
    hasTouch: opts.hasTouch ?? false,
    reducedMotion: opts.reducedMotion,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  const logs = [];
  page.on("console", (m) => {
    const t = m.type();
    if (t === "error" || t === "warning") {
      const line = `[${t}] ${m.text()}`;
      logs.push(line);
      report.errors.push(line);
    }
  });
  page.on("pageerror", (e) => {
    const line = `[pageerror] ${e.stack || e.message}`;
    logs.push(line);
    report.errors.push(line);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) {
      const line = `[http ${r.status()}] ${r.url()}`;
      logs.push(line);
      report.errors.push(line);
    }
  });
  await page.goto(BASE, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => {
    const l = document.getElementById("loader");
    return l && (l.hidden || l.classList.contains("is-done"));
  }, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3600);
  return { ctx, page, logs };
}

async function shot(page, name) {
  const p = `${out}/${name}.png`;
  await page.screenshot({ path: p });
  report.screenshots.push(p);
}

const state = (page) =>
  page.evaluate(() => {
    const d = window.__workshopDebug;
    return {
      hash: location.hash,
      drawerOpen: document.getElementById("drawer")?.classList.contains("is-open"),
      drawerAria: document.getElementById("drawer")?.getAttribute("aria-hidden"),
      title: document.getElementById("drawer-title")?.textContent?.trim() ?? "",
      zone: d?.zone,
      cam: d?.camera.position.toArray().map((v) => +v.toFixed(2)),
      target: d?.controls.target.toArray().map((v) => +v.toFixed(2)),
      panelOpen: document.getElementById("stage")?.dataset.panelOpen,
      stageFallback: document.getElementById("stage")?.dataset.fallback,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });

// ============================================================================
// 1. DESKTOP 1440x900 — the whole journey
// ============================================================================
{
  const { ctx, page, logs } = await openPage({ viewport: { width: 1440, height: 900 } });
  let s = await state(page);
  check("desktop overview: no fallback + no overflow", s.stageFallback === "false" && !s.overflow, JSON.stringify({ fallback: s.stageFallback, overflow: s.overflow }));
  check("desktop overview: 5 hotspots", (await page.locator(".hotspot").count()) === 5);
  check("desktop overview: camera on overview preset", s.zone === "overview" && Math.abs(s.cam[0] - 14.21) < 0.6, JSON.stringify(s.cam));
  const navInfo = await page.evaluate(() => ({
    links: [...document.querySelectorAll(".topnav__link")].map((a) => a.textContent.replace(/\s+/g, "")),
    zonebar: !!document.querySelector(".zonebar"),
    brandOverview: document.querySelector('.brand[data-action="overview"]') !== null,
  }));
  check("single merged nav: 7 top links incl 发球机 + 日志 + 写留言, brand resets overview, no bottom zonebar", navInfo.links.length === 7 && navInfo.links.some((t) => t.includes("发球机")) && navInfo.links.some((t) => t.includes("日志")) && navInfo.links.some((t) => t.includes("写留言")) && !navInfo.zonebar && navInfo.brandOverview, JSON.stringify(navInfo));
  // 3D console yaw buttons: owner asked for the left/right triggers to be swapped.
  await page.evaluate(() => window.__workshopDebug.triggerControl("yaw-left"));
  await page.waitForFunction(() => window.__workshopDebug.yaw >= 5, null, { timeout: 4000 });
  const consoleLeftYaw = await page.evaluate(() => window.__workshopDebug.yaw);
  await page.evaluate(() => window.__workshopDebug.triggerControl("yaw-right"));
  await page.waitForFunction(() => window.__workshopDebug.yaw <= 1, null, { timeout: 4000 });
  const consoleRightYaw = await page.evaluate(() => window.__workshopDebug.yaw);
  check("3D console: left/right arrow triggers are swapped (left → +, right → back)", consoleLeftYaw >= 5 && consoleRightYaw <= 1, JSON.stringify({ consoleLeftYaw, consoleRightYaw }));
  await shot(page, "01-overview-1440");

  // first-person walk-in: enter, jump, walk, Esc out
  await page.locator('[data-action="fp-enter"]').click();
  await page.waitForTimeout(950);
  const fp0 = await page.evaluate(() => ({
    fp: window.__workshopDebug.firstPerson,
    body: document.body.classList.contains("is-fp"),
    heroHidden: document.querySelector('[data-ref="hero"]')?.classList.contains("is-hidden"),
    pos: window.__workshopDebug.camera.position.toArray().map((v) => +v.toFixed(2)),
    fov: window.__workshopDebug.camera.fov,
    hud: document.querySelector(".fp-hud__bar")?.textContent?.includes("Space"),
  }));
  check("first-person: CTA walks in, HUD on, hero hidden", fp0.fp && fp0.body && fp0.heroHidden && Math.abs(fp0.pos[0]) < 5 && fp0.pos[1] < 2.2 && fp0.hud === true, JSON.stringify(fp0));
  await shot(page, "01a-first-person-1440");
  // manual barrel pitch: PgUp raises, PgDn lowers; it persists (no auto-return)
  await page.keyboard.down("i");
  await page.waitForTimeout(420);
  await page.keyboard.up("i");
  await page.waitForTimeout(550);
  const pitchUp = await page.evaluate(() => ({ deg: window.__workshopDebug.headPitch, hud: document.querySelector("[data-fp-pitch]")?.textContent }));
  check("first-person: I raises the barrel, HUD shows pitch", pitchUp.deg >= 6 && /俯仰 \+\d+°/.test(pitchUp.hud ?? ""), JSON.stringify(pitchUp));
  await page.keyboard.down("k");
  await page.waitForTimeout(460);
  await page.keyboard.up("k");
  await page.waitForTimeout(550);
  const pitchBack = await page.evaluate(() => ({ deg: window.__workshopDebug.headPitch, hud: document.querySelector("[data-fp-pitch]")?.textContent }));
  check("first-person: K lowers the barrel back (pitch stays, no auto-return)", pitchBack.deg <= 2, JSON.stringify(pitchBack));
  // manual turntable yaw: J turns right, L turns back (per user feel); HUD shows it
  await page.keyboard.down("j");
  await page.waitForTimeout(420);
  await page.keyboard.up("j");
  await page.waitForTimeout(550);
  const yawRight = await page.evaluate(() => ({ deg: window.__workshopDebug.yaw, hud: document.querySelector("[data-fp-yaw]")?.textContent }));
  check("first-person: J turns the turret right, HUD shows yaw", yawRight.deg >= 5 && /左右 \+\d+°/.test(yawRight.hud ?? ""), JSON.stringify(yawRight));
  await page.keyboard.down("l");
  await page.waitForTimeout(460);
  await page.keyboard.up("l");
  await page.waitForTimeout(550);
  const yawBack = await page.evaluate(() => ({ deg: window.__workshopDebug.yaw, hud: document.querySelector("[data-fp-yaw]")?.textContent }));
  check("first-person: L turns the turret back (yaw stays, no auto-return)", yawBack.deg <= 2, JSON.stringify(yawBack));
  await page.keyboard.press("Space");
  await page.waitForTimeout(340);
  const jumpY = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
  check("first-person: Space jumps high enough to peek at the top shelf", jumpY > 2.35, JSON.stringify({ jumpY }));
  await shot(page, "01b-first-person-jump-1440");
  await page.waitForTimeout(850);
  // keys in first-person: 1 = topspin, F = fire (no drawer!)
  await page.keyboard.press("1");
  await page.waitForTimeout(160);
  await page.keyboard.press("f");
  await page.waitForTimeout(700);
  const fpLaunch = await page.evaluate(() => ({
    mode: window.__workshopDebug.launchMode,
    count: window.__workshopDebug.launchCount,
    drawer: document.getElementById("drawer")?.classList.contains("is-open"),
    hud: document.querySelector("[data-fp-launch-count]")?.textContent,
    active: document.querySelector("[data-fp-mode].is-active")?.dataset.fpMode,
  }));
  check("first-person: 1/2/3 + F fires a topspin ball without opening the drawer", fpLaunch.mode === "topspin" && fpLaunch.count === 1 && !fpLaunch.drawer && (fpLaunch.hud ?? "").includes("1 球") && fpLaunch.active === "topspin", JSON.stringify(fpLaunch));
  await shot(page, "01c-first-person-fire-1440");
  // open an archive from FP, close it -> must stay in FP at the same spot
  const fpBeforePanel = await page.evaluate(() => window.__workshopDebug.camera.position.toArray().map((v) => +v.toFixed(2)));
  await page.locator('[data-nav="archive"]').click();
  await page.waitForTimeout(1700);
  const fpPanel = await page.evaluate(() => ({
    fp: window.__workshopDebug.firstPerson,
    body: document.body.classList.contains("is-fp"),
    open: document.getElementById("drawer")?.classList.contains("is-open"),
    hud: getComputedStyle(document.querySelector(".fp-hud")).display,
    heroHidden: document.querySelector('[data-ref="hero"]')?.classList.contains("is-hidden"),
  }));
  check("first-person: archive opens OVER the room without leaving FP", fpPanel.fp && fpPanel.body && fpPanel.open && fpPanel.hud === "none" && fpPanel.heroHidden === true, JSON.stringify(fpPanel));
  await page.locator('[data-ref="drawerClose"]').click();
  await page.waitForTimeout(900);
  const fpAfterPanel = await page.evaluate(() => ({
    fp: window.__workshopDebug.firstPerson,
    body: document.body.classList.contains("is-fp"),
    open: document.getElementById("drawer")?.classList.contains("is-open"),
    hud: getComputedStyle(document.querySelector(".fp-hud")).display,
    heroHidden: document.querySelector('[data-ref="hero"]')?.classList.contains("is-hidden"),
    pos: window.__workshopDebug.camera.position.toArray().map((v) => +v.toFixed(2)),
  }));
  check("first-person: closing the archive returns to the same FP spot", fpAfterPanel.fp && fpAfterPanel.body && !fpAfterPanel.open && fpAfterPanel.hud !== "none" && fpAfterPanel.heroHidden === true && Math.hypot(fpAfterPanel.pos[0] - fpBeforePanel[0], fpAfterPanel.pos[2] - fpBeforePanel[2]) < 0.4, JSON.stringify({ before: fpBeforePanel, after: fpAfterPanel }));
  await page.keyboard.down("w");
  await page.waitForTimeout(500);
  await page.keyboard.up("w");
  await page.waitForTimeout(150);
  const fpMove = await page.evaluate(() => ({
    pos: window.__workshopDebug.camera.position.toArray().map((v) => +v.toFixed(2)),
    y: +window.__workshopDebug.camera.position.y.toFixed(2),
  }));
  check("first-person: WASD walks and lands back at eye height", Math.hypot(fpMove.pos[0] - fp0.pos[0], fpMove.pos[2] - fp0.pos[2]) > 0.3 && Math.abs(fpMove.y - 1.62) < 0.06, JSON.stringify(fpMove));
  // parts shelf: standing blocked, crouch can duck under; releasing C under it
  // keeps you ducked, stepping back out stands up again.
  await page.evaluate(() => window.__workshopDebug.setFirstPersonView([-4.55, 0, -2.0], 0, 0));
  await page.waitForTimeout(350);
  await page.keyboard.down("a");
  await page.waitForTimeout(1000);
  await page.keyboard.up("a");
  await page.waitForTimeout(200);
  const standBlocked = await page.evaluate(() => +window.__workshopDebug.camera.position.x.toFixed(2));
  await page.keyboard.down("c");
  await page.waitForTimeout(550);
  await page.keyboard.down("a");
  await page.waitForTimeout(1100);
  await page.keyboard.up("a");
  await page.waitForTimeout(250);
  const duckIn = await page.evaluate(() => ({
    x: +window.__workshopDebug.camera.position.x.toFixed(2),
    y: +window.__workshopDebug.camera.position.y.toFixed(2),
  }));
  await page.keyboard.up("c");
  await page.waitForTimeout(700);
  const stayDuck = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
  await page.keyboard.down("d");
  await page.waitForTimeout(1100);
  await page.keyboard.up("d");
  await page.waitForTimeout(900);
  const stoodUp = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
  check("parts shelf: standing walk is blocked at the edge", standBlocked > -4.9 && standBlocked < -4.7, `x=${standBlocked}`);
  check("parts shelf: crouching ducks under it (eye ~1.02 m)", duckIn.x < -5.0 && duckIn.y < 1.15, JSON.stringify(duckIn));
  check("parts shelf: releasing C under it keeps you ducked; stepping out stands up", stayDuck < 1.12 && stoodUp > 1.5, JSON.stringify({ stayDuck, stoodUp }));
  await page.evaluate(() => window.__workshopDebug.setFirstPersonView([0.55, 0, 3.05], 0.34, -0.02));
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await page
    .waitForFunction(
      () => {
        const d = window.__workshopDebug;
        return d && !d.firstPerson && Math.abs(d.camera.position.x - 14.21) < 0.7;
      },
      { timeout: 7000 }
    )
    .catch(() => {});
  await page.waitForTimeout(400);
  const fpExit = await page.evaluate(() => ({
    fp: window.__workshopDebug.firstPerson,
    body: document.body.classList.contains("is-fp"),
    hero: !document.querySelector('[data-ref="hero"]')?.classList.contains("is-hidden"),
    cam: window.__workshopDebug.camera.position.toArray().map((v) => +v.toFixed(2)),
  }));
  check("first-person: Esc exits to overview + hero returns", !fpExit.fp && !fpExit.body && fpExit.hero && Math.abs(fpExit.cam[0] - 14.21) < 0.7, JSON.stringify(fpExit));

  // orbit drag
  await page.mouse.move(560, 520);
  await page.mouse.down();
  await page.mouse.move(700, 500, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  const sDrag = await state(page);
  check("drag orbits camera", Math.abs(sDrag.cam[0] - s.cam[0]) > 0.3 || Math.abs(sDrag.cam[2] - s.cam[2]) > 0.3, JSON.stringify(sDrag.cam));

  // hotspot -> workbench
  await page.locator('.hotspot[data-zone="workbench"]').click();
  await page.waitForTimeout(800);
  await page
    .waitForFunction(
      () => {
        const d = window.__workshopDebug;
        return d && d.zone === "workbench" && Math.abs(d.camera.position.x - 0.62) < 0.6;
      },
      { timeout: 8000 }
    )
    .catch(() => {});
  await page.waitForTimeout(500);
  s = await state(page);
  check("hotspot click opens workbench drawer", s.drawerOpen && s.hash === "#workbench" && s.title === "关于工房", JSON.stringify({ hash: s.hash, title: s.title, zone: s.zone }));
  check("workbench camera reaches preset", s.zone === "workbench" && Math.abs(s.cam[0] - 0.62) < 0.5, JSON.stringify(s.cam));
  check("hotspots hidden while drawer open", (await page.locator(".hotspot-layer").evaluate((el) => getComputedStyle(el).opacity)) === "0");
  await shot(page, "02-workbench-1440");

  // Esc closes and returns to overview
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1700);
  s = await state(page);
  check("Esc closes drawer + returns to overview", !s.drawerOpen && s.hash === "" && s.zone === "overview", JSON.stringify({ hash: s.hash, zone: s.zone }));
  await page.waitForTimeout(400);

  // archive list + detail
  await page.locator('[data-nav="archive"]').click();
  await page.waitForTimeout(1900);
  s = await state(page);
  check("archive drawer opens", s.drawerOpen && s.title === "作品档案" && s.hash === "#archive", JSON.stringify({ hash: s.hash, title: s.title }));
  const archiveText = await page.locator("#drawer").innerText();
  check("archive lists 002 released + 3 WIP", archiveText.includes("乒乓球发球机") && archiveText.includes("4G + GPS 防丢定位器") && archiveText.includes("UWB 室内定位") && archiveText.includes("第二代乒乓球发球机") && archiveText.includes("定位器 V2"));
  check("archive has no old pingpong images", !(await page.locator("#drawer img").evaluateAll((imgs) => imgs.map((i) => i.getAttribute("src")).join(" "))).match(/pingpong-(blueprint|panel)/));
  await shot(page, "03-archive-1440");
  await page.locator('[data-action="open-project"]').first().click();
  await page.waitForTimeout(800);
  s = await state(page);
  check("archive -> project detail", s.title === "乒乓球发球机" && s.hash === "#archive/pingpong", JSON.stringify({ title: s.title, hash: s.hash }));
  check("project detail has launch button", (await page.locator('[data-action="launch"]').count()) === 1);
  await shot(page, "04-archive-detail-1440");
  await page.locator('[data-action="back-to-archive"]').first().click();
  await page.waitForTimeout(600);
  check("back to archive list", (await state(page)).title === "作品档案");
  // 002 locator: real photo + primary B站 link; secondary link rows and the
  // old bottom back button / stamp were intentionally removed.
  await page.locator('[data-action="open-project"][data-project="gps-tracker"]').click();
  await page.waitForTimeout(900);
  const locText = await page.locator("#drawer").innerText();
  const locLinks = await page.locator('#drawer a[href]').evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? "").join(" "));
  const locCover = await page.locator('#drawer img[src*="locator-v1"]').first().evaluate((img) => ({ src: img.getAttribute("src"), natural: img.naturalWidth })).catch(() => null);
  check(
    "002 locator detail: photo + primary link; secondary rows and old bottom back/stamp removed",
    locText.includes("4G + GPS") &&
      locText.includes("已开源") &&
      locLinks.includes("bilibili.com/video/BV1UzMh6xEnK") &&
      !locLinks.includes("oshwhub.com/amai100") &&
      !!locCover &&
      locCover.natural > 0 &&
      (await page.locator("#drawer .link-list, #drawer .detail-actions, #drawer .detail-sign").count()) === 0,
    JSON.stringify({ links: locLinks.slice(0, 220), cover: locCover }),
  );
  await shot(page, "04b-archive-locator-1440");
  await page.locator('[data-action="back-to-archive"]').first().click();
  await page.waitForTimeout(600);

  // launcher + launch twice
  await page.locator('[data-nav="launcher"]').click();
  await page.waitForTimeout(1900);
  s = await state(page);
  check("launcher opens 001 detail", s.drawerOpen && s.title === "乒乓球发球机" && s.hash === "#launcher", JSON.stringify({ hash: s.hash, title: s.title }));
  const launchVisible = await page.locator('[data-action="launch"]').first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight;
  });
  check("launch button is visible without scrolling", launchVisible);
  await shot(page, "05-launcher-1440");
  await page.locator('[data-action="launch-mode"][data-mode="backspin"]').click();
  await page.waitForTimeout(350);
  const modeUI = await page.evaluate(() => ({
    active: document.querySelector('[data-action="launch-mode"].is-active')?.dataset.mode,
    pressed: document.querySelector('[data-action="launch-mode"][data-mode="backspin"]')?.getAttribute("aria-pressed"),
    scene: window.__workshopDebug.launchMode,
    hint: document.querySelector(".launch__hint")?.textContent,
  }));
  check("archive mode buttons switch launcher + console + hint", modeUI.active === "backspin" && modeUI.pressed === "true" && modeUI.scene === "backspin" && (modeUI.hint ?? "").includes("下旋"), JSON.stringify(modeUI));
  await page.locator('[data-action="launch"]').first().click();
  await page.waitForTimeout(220);
  await page.evaluate(() => window.__workshopDebug.pause());
  await shot(page, "06-launcher-ball-1440");
  const ball = await page.evaluate(() => {
    const d = window.__workshopDebug;
    const bs = d.scene.getObjectsByProperty("name", "launch-ball");
    const b = bs[bs.length - 1];
    return b ? { pos: b.position.toArray().map((v) => +v.toFixed(2)), screen: d.project(b.position.x, b.position.y, b.position.z) } : null;
  });
  check("launch spawns a visible ball in frame", ball && ball.screen.x > 40 && ball.screen.x < 900 && ball.screen.y > 70 && ball.screen.y < 880, JSON.stringify(ball));
  await page.evaluate(() => window.__workshopDebug.resume());
  await page.waitForTimeout(1200);
  check("launch count continues from the FP shot (2 balls)", (await page.locator("[data-launch-count]").first().innerText()).includes("2 球"));
  await page.locator('[data-action="launch"]').first().click();
  await page.waitForTimeout(1400);
  check("second launch increments (3 balls)", (await page.locator("[data-launch-count]").first().innerText()).includes("3 球"));
  await shot(page, "07-launcher-after-1440");

  // resources
  await page.locator('[data-nav="resources"]').click();
  await page.waitForTimeout(1900);
  s = await state(page);
  check("resources opens", s.title.includes("资料"), JSON.stringify({ title: s.title, zone: s.zone }));
  const resText = await page.locator("#drawer").innerText();
  check("resources has CSDN + Taobao + 0.99", resText.includes("CSDN") && resText.includes("淘宝") && resText.includes("0.99"));
  await shot(page, "08-resources-1440");

  // contact, copy email, QR lightbox, links
  await page.locator('[data-nav="contact"]').click();
  await page.waitForTimeout(1900);
  s = await state(page);
  check("contact opens", s.title.includes("联络") || s.title.includes("想法"), JSON.stringify({ title: s.title }));
  const contactText = await page.locator("#drawer").innerText();
  check("contact has email + community counts", contactText.includes("1323280131@qq.com") && contactText.includes("3 个 QQ 群") && contactText.includes("2 个微信群"));
  await shot(page, "09-contact-1440");

  // copy email
  await page.locator('[data-action="copy-email"]').click();
  await page.waitForTimeout(500);
  const copyToast = (await page.locator("#toast").innerText().catch(() => "")) + "|" + (await page.locator('[data-action="copy-email"]').innerText());
  check("copy email gives feedback", /复制|已复制/.test(copyToast), copyToast.replace(/\n/g, " ").slice(0, 80));

  // QR lightbox
  await page.locator('[data-action="qr-open"]').scrollIntoViewIfNeeded();
  await page.locator('[data-action="qr-open"]').click();
  await page.waitForTimeout(600);
  const lb = await page.evaluate(() => ({
    open: document.getElementById("qr-lightbox")?.classList.contains("is-open"),
    aria: document.getElementById("qr-lightbox")?.getAttribute("aria-hidden"),
    img: document.querySelector("#qr-lightbox img")?.getAttribute("src"),
  }));
  check("QR lightbox opens with image", lb.open && lb.img?.includes("community-qr"), JSON.stringify(lb));
  await shot(page, "10-qr-lightbox-1440");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  check("Esc closes QR lightbox", !(await page.evaluate(() => document.getElementById("qr-lightbox")?.classList.contains("is-open"))));

  // collect all links across zones
  const links = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")));
  report.links.contact = links;

  // sound toggle
  if (await page.locator('[data-ref="soundBtn"]').isVisible()) {
    const sound0 = await page.evaluate(() => ({ pressed: document.querySelector('[data-ref="soundBtn"]')?.getAttribute("aria-pressed"), label: document.querySelector('[data-ref="soundLabel"]')?.textContent ?? "" }));
    check("sound is ON by default (starts on first gesture)", sound0.pressed === "true" && sound0.label.includes("开"), JSON.stringify(sound0));
    await page.locator('[data-ref="soundBtn"]').click();
    await page.waitForTimeout(300);
    check("sound toggle turns off", (await page.locator('[data-ref="soundBtn"]').getAttribute("aria-pressed")) === "false");
    await page.locator('[data-ref="soundBtn"]').click();
    await page.waitForTimeout(300);
    check("sound toggle turns back on", (await page.locator('[data-ref="soundBtn"]').getAttribute("aria-pressed")) === "true");
  }

  check("desktop run: zero console errors/warnings", logs.length === 0, logs.slice(0, 4).join(" | "));
  await ctx.close();
}

// ============================================================================
// 2. DESKTOP OTHER SIZES
// ============================================================================
for (const [w, h, tag] of [
  [1280, 800, "1280x800"],
  [1024, 768, "1024x768"],
  [768, 1024, "768x1024"],
]) {
  const { ctx, page, logs } = await openPage({ viewport: { width: w, height: h } });
  const s = await state(page);
  check(`${tag}: loads, no overflow`, s.stageFallback === "false" && !s.overflow, JSON.stringify({ overflow: s.overflow }));
  await shot(page, `size-${tag}-overview`);
  if (w < 900) {
    await page.locator('[data-ref="menuBtn"]').click();
    await page.waitForTimeout(500);
    await page.locator('[data-menu-link="launcher"]').click();
  } else {
    await page.locator('[data-nav="launcher"]').click();
  }
  await page.waitForTimeout(1900);
  await shot(page, `size-${tag}-launcher`);
  const s2 = await state(page);
  check(`${tag}: launcher drawer + camera`, s2.drawerOpen && s2.zone === "launcher", JSON.stringify({ title: s2.title, zone: s2.zone, overflow: s2.overflow }));
  check(`${tag}: zero console errors`, logs.length === 0, logs.slice(0, 3).join(" | "));
  await ctx.close();
}

// ============================================================================
// 3. MOBILE 390x844
// ============================================================================
{
  const { ctx, page, logs } = await openPage({ viewport: { width: 390, height: 844 }, dsf: 2, isMobile: true, hasTouch: true });
  let s = await state(page);
  check("mobile overview: no overflow, no fallback", !s.overflow && s.stageFallback === "false");
  const hot = await page.evaluate(() => [...document.querySelectorAll(".hotspot")].filter((b) => getComputedStyle(b).opacity !== "0").map((b) => b.dataset.zone));
  check("mobile overview: workbench/archive/launcher/resources hotspots visible", ["workbench", "archive", "launcher", "resources"].every((z) => hot.includes(z)), hot.join(","));
  await shot(page, "mobile-01-overview");

  await page.locator('[data-ref="menuBtn"]').click();
  await page.waitForTimeout(700);
  await shot(page, "mobile-02-menu");
  const menuText = await page.locator("#site-menu").innerText();
  check("mobile menu includes 发球机", menuText.includes("发球机"));
  await page.locator('[data-menu-link="launcher"]').click();
  await page.waitForTimeout(2000);
  s = await state(page);
  check("mobile menu -> 001 detail", s.drawerOpen && s.title === "乒乓球发球机", JSON.stringify({ title: s.title }));
  const sheet = await page.locator("#drawer").boundingBox();
  check("mobile sheet leaves >= 240px for the room", sheet && sheet.y >= 240, JSON.stringify({ top: Math.round(sheet?.y ?? -1), height: Math.round(sheet?.height ?? -1) }));
  await shot(page, "mobile-03-launcher");
  const btn = page.locator('[data-action="launch"]').first();
  await btn.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await btn.click();
  await page.waitForTimeout(300);
  const mball = await page.evaluate(() => {
    const d = window.__workshopDebug;
    const bs = d.scene.getObjectsByProperty("name", "launch-ball");
    const b = bs[bs.length - 1];
    return b ? { pos: b.position.toArray().map((v) => +v.toFixed(2)), screen: d.project(b.position.x, b.position.y, b.position.z) } : null;
  });
  check("mobile launch ball is below the topbar and above the sheet", mball && mball.screen.y > 64 && mball.screen.y < sheet.y + 10, JSON.stringify(mball));
  await shot(page, "mobile-04-launcher-ball");
  await page.waitForTimeout(900);
  check("mobile launch count updates", (await page.locator("[data-launch-count]").first().innerText()).includes("1 球"));

  // close + contact via menu
  await page.locator('[data-ref="drawerClose"]').click();
  await page.waitForTimeout(1200);
  await page.locator('[data-ref="menuBtn"]').click();
  await page.waitForTimeout(600);
  await page.locator('[data-menu-link="contact"]').click();
  await page.waitForTimeout(1900);
  await shot(page, "mobile-05-contact");
  const contactText = await page.locator("#drawer").innerText();
  check("mobile contact has email + QR", contactText.includes("1323280131@qq.com") && (await page.locator('[data-action="qr-open"]').count()) === 1);

  // mobile first-person: hero CTA, touch joystick, jump/crouch/mode/fire, exit
  await page.locator('[data-ref="drawerClose"]').click();
  await page.waitForTimeout(1100);
  const mHero = await page.evaluate(() => ({
    fp: getComputedStyle(document.querySelector(".hero__cta-fp")).display,
    about: getComputedStyle(document.querySelector(".hero__cta-about")).display,
  }));
  check("mobile: hero offers first-person entry", mHero.fp !== "none" && mHero.about === "none", JSON.stringify(mHero));
  const mHeroRow = await page.evaluate(() => {
    const box = (n) => {
      if (!n) return null;
      const b = n.getBoundingClientRect();
      return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), width: Math.round(b.width), height: Math.round(b.height) };
    };
    const buttons = [...document.querySelectorAll(".hero__actions .btn")].filter((n) => getComputedStyle(n).display !== "none");
    const rects = buttons.map(box);
    const note = box(document.querySelector(".hero__note"));
    const arrowEl = document.querySelector(".hero__note .hero__note-arrow");
    const arrow = box(arrowEl);
    const arrowStyle = arrowEl ? getComputedStyle(arrowEl) : null;
    return {
      rects,
      sameRow: rects.length === 2 && Math.abs(rects[0].top - rects[1].top) <= 2,
      sideBySide: rects.length === 2 && rects[0].right <= rects[1].left + 1,
      inViewport: rects.every((r) => r.left >= 0 && r.right <= window.innerWidth),
      clipped: buttons.filter((n) => n.scrollWidth > n.clientWidth + 1).length,
      arrowVisible: !!arrowStyle && arrowStyle.display !== "none" && arrowStyle.visibility !== "hidden" && arrow.right > arrow.left,
      arrowInsideNote: !!(note && arrow && arrow.left >= note.left - 2 && arrow.right <= note.right + 2 && arrow.top >= note.top - 8 && arrow.bottom <= note.bottom + 8),
      arrowUnderPrimary: !!(rects[1] && arrow && arrow.left >= rects[1].left - 4 && arrow.right <= rects[1].right + 4),
      orphanArrow: !!document.querySelector(".hero__fp-arrow"),
    };
  });
  check(
    "mobile: both hero CTAs share one row; arrow stays with the handwritten note and points at the primary button",
    mHeroRow.sameRow &&
      mHeroRow.sideBySide &&
      mHeroRow.inViewport &&
      mHeroRow.clipped === 0 &&
      mHeroRow.arrowVisible &&
      mHeroRow.arrowInsideNote &&
      mHeroRow.arrowUnderPrimary &&
      !mHeroRow.orphanArrow,
    JSON.stringify(mHeroRow),
  );
  await page.locator('[data-action="fp-enter"]').click();
  await page.waitForTimeout(1100);
  const mFp = await page.evaluate(() => ({
    fp: window.__workshopDebug.firstPerson,
    body: document.body.classList.contains("is-fp"),
    touch: getComputedStyle(document.querySelector(".fp-touch")).display,
    bar: getComputedStyle(document.querySelector(".fp-hud__bar")).display,
    exit: getComputedStyle(document.querySelector(".fp-touch__exit")).display,
  }));
  check("mobile: enters FP with joystick + buttons; separate overview button hidden (keyboard bar hidden)", mFp.fp && mFp.body && mFp.touch !== "none" && mFp.bar === "none" && mFp.exit === "none", JSON.stringify(mFp));
  const mStick = await page.locator('[data-ref="fpStick"]').boundingBox();
  const mBefore = await page.evaluate(() => window.__workshopDebug.camera.position.toArray().map((v) => +v.toFixed(2)));
  await page.mouse.move(mStick.x + mStick.width / 2, mStick.y + mStick.height / 2);
  await page.mouse.down();
  await page.mouse.move(mStick.x + mStick.width / 2, mStick.y + mStick.height / 2 - 42, { steps: 5 });
  await page.waitForTimeout(850);
  await page.mouse.up();
  await page.waitForTimeout(250);
  const mAfter = await page.evaluate(() => window.__workshopDebug.camera.position.toArray().map((v) => +v.toFixed(2)));
  check("mobile: joystick walks forward", Math.hypot(mAfter[0] - mBefore[0], mAfter[2] - mBefore[2]) > 0.4, JSON.stringify({ before: mBefore, after: mAfter }));
  await page.locator('[data-ref="fpCrouchBtn"]').click();
  await page.waitForTimeout(650);
  const mCrouch = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
  await page.locator('[data-ref="fpCrouchBtn"]').click();
  await page.waitForTimeout(650);
  const mStand = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
  check("mobile: crouch toggle lowers/raises the eye", mCrouch < 1.12 && mStand > 1.5, JSON.stringify({ mCrouch, mStand }));
  const mMode0 = await page.locator("[data-fp-mode-label]").innerText();
  await page.locator('[data-ref="fpModeBtn"]').click();
  await page.waitForTimeout(350);
  const mMode1 = await page.locator("[data-fp-mode-label]").innerText();
  const mFireBefore = await page.evaluate(() => window.__workshopDebug.launchCount);
  await page.locator('[data-ref="fpFireBtn"]').click();
  await page.waitForTimeout(450);
  const mFire = await page.evaluate(() => ({ n: window.__workshopDebug.launchCount, txt: document.querySelector(".fp-touch__count")?.textContent ?? "" }));
  check("mobile: mode button + fire button work", mMode0 !== mMode1 && mFire.n === mFireBefore + 1 && mFire.txt.includes(`${mFire.n} 球`), JSON.stringify({ mMode0, mMode1, mFireBefore, mFire }));
  await page.locator('[data-action="fp-jump"]').click();
  await page.waitForTimeout(330);
  const mJump = await page.evaluate(() => +window.__workshopDebug.camera.position.y.toFixed(2));
  check("mobile: jump button hops", mJump > 2.1, `y=${mJump}`);
  await page.locator(".brand").click();
  await page.waitForTimeout(1100);
  const mExit = await page.evaluate(() => ({
    fp: window.__workshopDebug.firstPerson,
    body: document.body.classList.contains("is-fp"),
    hero: !document.querySelector(".hero").classList.contains("is-hidden"),
  }));
  check("mobile: brand mark returns to the 3D overview (no separate mobile exit button)", !mExit.fp && !mExit.body && mExit.hero, JSON.stringify(mExit));
  check("mobile run: zero console errors/warnings", logs.length === 0, logs.slice(0, 4).join(" | "));
  await ctx.close();
}

// ============================================================================
// 4. FALLBACK (WebGL disabled)
// ============================================================================
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (String(type).includes("webgl")) return null;
      return orig.call(this, type, ...args);
    };
  });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(4200);
  const fb = await page.evaluate(() => {
    const stage = document.getElementById("stage");
    const img = stage.querySelector(".stage-fallback__img");
    return {
      fallback: stage?.dataset.fallback,
      img: img?.getAttribute("src"),
      natural: img?.naturalWidth ?? 0,
      nav: !!document.querySelector('[data-nav="archive"]'),
      fpCta: getComputedStyle(document.querySelector(".hero__cta-fp")).display,
      aboutCta: getComputedStyle(document.querySelector(".hero__cta-about")).display,
    };
  });
  check("WebGL off -> fallback still appears, FP CTA hidden", fb.fallback === "true" && (fb.natural ?? 0) > 0 && fb.fpCta === "none" && fb.aboutCta !== "none", JSON.stringify(fb));
  await page.locator('[data-nav="archive"]').click();
  await page.waitForTimeout(700);
  check("fallback still allows panels", await page.locator("#drawer-title").evaluate((el) => el.textContent?.includes("作品") ?? false));
  await page.screenshot({ path: `${out}/fallback-1440.png` });
  report.screenshots.push(`${out}/fallback-1440.png`);
  await ctx.close();
}

// ============================================================================
// 5. REDUCED MOTION
// ============================================================================
{
  const { ctx, page, logs } = await openPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const s = await state(page);
  check("reduced motion: loads + overview stays calm", s.zone === "overview" && Math.abs(s.cam[0] - 14.21) < 0.8, JSON.stringify(s.cam));
  check("reduced motion: no console errors", logs.length === 0, logs.slice(0, 3).join(" | "));
  await ctx.close();
}

await browser.close();

const failed = results.filter((r) => !r.ok);
report.summary = { total: results.length, passed: results.length - failed.length, failed: failed.length };
report.failures = failed;
writeFileSync(`${out}/qa-report.json`, JSON.stringify(report, null, 2));
console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed; console issues: ${report.errors.length}`);
if (failed.length) console.log("FAILED:", failed.map((f) => f.name + " " + f.detail).join("\n"));
process.exit(failed.length ? 1 : 0);
