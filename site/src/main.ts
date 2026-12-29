/**
 * DIY机器人工房 · UI layer
 * ---------------------------------------------------------------------------
 * Owns everything 2D: topbar, hero copy, six-zone switcher, the paper archive
 * drawer (workbench / archive / 001 detail / resources / contact), mobile menu,
 * QR lightbox, hash deep links, focus handling, loader + fallback still.
 *
 * Scene contract (src/scene/types.ts):
 *   createWorkshop({ container, onReady, onZoneChange, onLaunchCount, onError })
 *   workshop.focusZone(zone) · setPanelInset({ open, right, bottom })
 *   workshop.triggerLaunch() · setMuted?.(muted)
 */
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/scene.css";
import "./styles/ui.css";

import { siteContent } from "./data/site";
import type { ZoneId } from "./data/types";
import { createWorkshop } from "./scene/index";
import type { LaunchMode, WorkshopHandle } from "./scene/index";
import { isEn, setLang, tr } from "./i18n";
import {
  NAV_ZONES,
  parseRoute,
  renderDrawer,
  renderHero,
  renderLegalStrip,
  renderLightbox,
  renderMenu,
  renderOverlay,
  renderTopbar,
  routeHash,
} from "./ui/chrome";
import { assetUrl } from "./ui/html";
import { icon } from "./ui/icons";
import {
  launcherProject,
  projectById,
  renderProjectPanel,
  renderZonePanel,
  zoneMeta,
  type PanelZone,
} from "./ui/panels";

type SceneState = "loading" | "ready" | "failed";
type DetailOrigin = "archive" | "launcher";

interface UiState {
  panel: PanelZone | null;
  detailId: string | null;
  detailOrigin: DetailOrigin | null;
  launchCount: number;
  launchMode: LaunchMode;
  headPitch: number;
  yaw: number;
  muted: boolean;
  menuOpen: boolean;
  lightboxOpen: boolean;
  fp: boolean;
  touchCrouch: boolean;
  scene: SceneState;
}

const MOBILE_QUERY = "(max-width: 899px)";
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const SOUND_KEY = "workshop_sound";
function readSoundMuted(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) === "off";
  } catch {
    return false;
  }
}
function persistSoundMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, muted ? "off" : "on");
  } catch {
    /* localStorage may be disabled; the toggle still works for this page */
  }
}

const state: UiState = {
  panel: null,
  detailId: null,
  detailOrigin: null,
  launchCount: 0,
  launchMode: "flat",
  headPitch: 0,
  yaw: 0,
  muted: readSoundMuted(),
  menuOpen: false,
  lightboxOpen: false,
  fp: false,
  touchCrouch: false,
  scene: "loading",
};

let workshop: WorkshopHandle | null = null;
let readyDelivered = false;
let loadTimer: number | null = null;
let readyFlushTimer: number | null = null;
let suppressFireClick = false;
let copyResetTimer: number | null = null;
let lastTrigger: HTMLElement | null = null;
let lightboxTrigger: HTMLElement | null = null;

interface SceneCall {
  name: string;
  args: unknown[];
  at: number;
  delivered: boolean;
}
const sceneCalls: SceneCall[] = [];

/* --------------------------------------------------------------------------
   DOM refs (mounted once)
   -------------------------------------------------------------------------- */

const root = document.getElementById("ui-root") as HTMLElement;
const stage = document.getElementById("stage") as HTMLElement;
const loader = document.getElementById("loader");
document.documentElement.lang = isEn ? "en" : "zh-CN";
if (loader) {
  const loaderTitle = loader.querySelector<HTMLElement>(".loader__title");
  const loaderSub = loader.querySelector<HTMLElement>(".loader__sub");
  if (loaderTitle) loaderTitle.textContent = tr("正在点亮工房", "Lighting the workshop");
  if (loaderSub) loaderSub.textContent = tr("请稍等", "One moment…");
  loader.setAttribute("aria-label", tr("正在点亮工房", "Lighting the workshop"));
}

root.innerHTML = [
  `<div class="scrim" data-ref="scrim" aria-hidden="true"></div>`,
  renderTopbar(),
  renderHero(),
  renderOverlay(),
  renderMenu(),
  renderDrawer(),
  renderLightbox(),
  renderLegalStrip(),
  `<div class="fp-hud" data-ref="fpHud" aria-hidden="true">
    <div class="fp-hud__bar">
      <span class="fp-hud__tag">${tr("第一人称 · 工房漫游", "First person · Workshop walk")}</span>
      <span class="fp-hud__hint">${tr("<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / 方向键 走动 · 按住拖动环视 · <kbd>Shift</kbd> 快走 · <kbd>Space</kbd> 跳跃 · <kbd>C</kbd> 蹲下 · 点击物件或标签打开档案", "<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / arrows to walk · drag to look · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · <kbd>C</kbd> crouch · click objects or labels to open files")}</span>
      <button type="button" class="fp-hud__exit" data-action="fp-exit" data-ref="fpExit">${icon("close")}<span>${tr("回到全景", "Back to overview")}</span><kbd>Esc</kbd></button>
    </div>
    <div class="fp-hud__launcher" data-ref="fpLauncher">
      <span class="fp-hud__tag">${tr("发球机", "Launcher")}</span>
      <span class="fp-mode" data-fp-mode="topspin"><kbd>1</kbd> ${tr("上旋", "Topspin")}</span>
      <span class="fp-mode" data-fp-mode="flat"><kbd>2</kbd> ${tr("直球", "Flat")}</span>
      <span class="fp-mode" data-fp-mode="backspin"><kbd>3</kbd> ${tr("下旋", "Backspin")}</span>
      <span class="fp-hud__hint">${tr("<kbd>Q</kbd>/<kbd>E</kbd> 模式 · <kbd>F</kbd> 试发/长按连发 · <kbd>I</kbd>/<kbd>K</kbd> 俯仰 · <kbd>J</kbd>/<kbd>L</kbd> 左右", "<kbd>Q</kbd>/<kbd>E</kbd> mode · <kbd>F</kbd> fire / hold to repeat · <kbd>I</kbd>/<kbd>K</kbd> pitch · <kbd>J</kbd>/<kbd>L</kbd> yaw")}</span>
      <span class="fp-hud__pitch" data-fp-pitch>${tr("俯仰", "Pitch")} 0°</span>
      <span class="fp-hud__pitch" data-fp-yaw>${tr("左右", "Yaw")} 0°</span>
      <span class="fp-hud__count" data-fp-launch-count>${tr("已发 0 球", "0 fired")}</span>
    </div>
    <div class="fp-touch" data-ref="fpTouch">
      <button type="button" class="fp-touch__exit" data-action="fp-exit" data-ref="fpTouchExit">${icon("close")}<span>${tr("回全景", "Overview")}</span></button>
      <div class="fp-stick" data-ref="fpStick" aria-label="${tr("移动摇杆", "Movement joystick")}">
        <span class="fp-stick__ring"></span>
        <span class="fp-stick__knob" data-ref="fpKnob"></span>
        <span class="fp-stick__label">${tr("移动", "Move")}</span>
      </div>
      <div class="fp-touch__actions">
        <span class="fp-touch__count" data-fp-launch-count>${tr("已发 0 球", "0 fired")}</span>
        <button type="button" class="fp-tbtn fp-tbtn--mode" data-action="fp-mode" data-ref="fpModeBtn">${tr("模式", "Mode")} · <span data-fp-mode-label>${tr("直球", "Flat")}</span></button>
        <div class="fp-touch__row">
          <button type="button" class="fp-tbtn" data-action="fp-jump">${tr("跳", "Jump")}</button>
          <button type="button" class="fp-tbtn" data-action="fp-crouch" data-ref="fpCrouchBtn" aria-pressed="false">${tr("蹲", "Crouch")}</button>
          <button type="button" class="fp-tbtn fp-tbtn--fire" data-action="fp-fire" data-ref="fpFireBtn">${tr("发球", "Fire")}</button>
        </div>
      </div>
    </div>
  </div>`,
  `<div class="ui-toast" data-ref="uiToast" role="status" aria-live="polite" aria-atomic="true"></div>`,
  `<div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-ref="live"></div>`,
].join("");

function $<T extends HTMLElement = HTMLElement>(name: string): T {
  return root.querySelector(`[data-ref="${name}"]`) as T;
}

const el = {
  scrim: $("scrim"),
  topbar: $("topbar"),
  brand: $("brand"),
  soundBtn: $<HTMLButtonElement>("soundBtn"),
  soundIcon: $("soundIcon"),
  soundLabel: $("soundLabel"),
  menuBtn: $<HTMLButtonElement>("menuBtn"),
  hero: $("hero"),
  overlay: $("overlay"),
  menu: $("menu"),
  menuSheet: $("menuSheet"),
  menuClose: $<HTMLButtonElement>("menuClose"),
  menuSoundBtn: $<HTMLButtonElement>("menuSoundBtn"),
  menuSoundIcon: $("menuSoundIcon"),
  menuSoundLabel: $("menuSoundLabel"),
  drawer: $("drawer"),
  drawerNo: $("drawerNo"),
  drawerPath: $("drawerPath"),
  drawerClose: $<HTMLButtonElement>("drawerClose"),
  drawerScroll: $("drawerScroll"),
  drawerBody: $("drawerBody"),
  lightbox: $("lightbox"),
  lightboxClose: $<HTMLButtonElement>("lightboxClose"),
  lightboxImg: $<HTMLImageElement>("lightboxImg"),
  lightboxCap: $("lightboxCap"),
  lightboxHint: $("lightboxHint"),
  fpHud: $("fpHud"),
  fpExit: $<HTMLButtonElement>("fpExit"),
  uiToast: $("uiToast"),
  live: $("live"),
};

/* --------------------------------------------------------------------------
   Small utilities
   -------------------------------------------------------------------------- */

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isMobileLayout(): boolean {
  return window.matchMedia(MOBILE_QUERY).matches;
}

function announce(message: string): void {
  if (!message) return;
  el.live.textContent = "";
  window.setTimeout(() => {
    el.live.textContent = message;
  }, 30);
}

let toastTimer = 0;
/** A short visible receipt for actions that otherwise have no visible result. */
function showToast(message: string, ms = 2400): void {
  if (!message || !el.uiToast) return;
  window.clearTimeout(toastTimer);
  el.uiToast.textContent = message;
  el.uiToast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    el.uiToast.classList.remove("is-visible");
  }, ms);
}

function isVisible(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.getClientRects().length === 0) return false;
  return window.getComputedStyle(el).visibility !== "hidden";
}

function focusablesIn(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isVisible);
}

/* --------------------------------------------------------------------------
   Scene bridge — every interaction with the 3D layer goes through here.
   -------------------------------------------------------------------------- */

function callScene(
  name:
    | "focusZone"
    | "setPanelInset"
    | "triggerLaunch"
    | "setLaunchMode"
    | "setMuted"
    | "enterFirstPerson"
    | "exitFirstPerson"
    | "setTouchMove"
    | "setTouchCrouch"
    | "jump",
  ...args: unknown[]
): void {
  const entry: SceneCall = { name, args, at: Date.now(), delivered: false };
  sceneCalls.push(entry);
  if (!workshop) return;
  try {
    const fn = (workshop as unknown as Record<string, unknown>)[name];
    if (typeof fn === "function") {
      (fn as (...a: unknown[]) => void).apply(workshop, args);
      entry.delivered = true;
    }
  } catch (error) {
    console.warn(`[ui] workshop.${name} failed`, error);
  }
}

function canLaunch(): boolean {
  return state.scene === "ready" && workshop !== null;
}

function launchCountText(count: number): string {
  return tr(`已发 ${Math.max(0, count)} 球`, `${Math.max(0, count)} fired`);
}

const LAUNCH_MODE_LABEL: Record<LaunchMode, string> = {
  topspin: tr("上旋", "topspin"),
  backspin: tr("下旋", "backspin"),
  flat: tr("直球", "flat"),
};

function syncLaunchModeUI(): void {
  root.querySelectorAll<HTMLElement>("[data-action='launch-mode']").forEach((btn) => {
    const on = btn.dataset.mode === state.launchMode;
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", String(on));
  });
  root.querySelectorAll<HTMLElement>("[data-fp-mode]").forEach((node) => {
    node.classList.toggle("is-active", node.dataset.fpMode === state.launchMode);
  });
  root.querySelectorAll<HTMLElement>("[data-fp-mode-label]").forEach((node) => {
    node.textContent = LAUNCH_MODE_LABEL[state.launchMode];
  });
}

function handleLaunchModeChange(mode: LaunchMode): void {
  if (!(mode in LAUNCH_MODE_LABEL)) return;
  state.launchMode = mode;
  syncLaunchModeUI();
  refreshLaunchControls();
  announce(tr(`发球模式：${LAUNCH_MODE_LABEL[mode]}。`, `Launch mode: ${LAUNCH_MODE_LABEL[mode]}.`));
}

function handleHeadPitchChange(degrees: number): void {
  if (!Number.isFinite(degrees)) return;
  state.headPitch = Math.max(-30, Math.min(30, Math.round(degrees)));
  const text = `${tr("俯仰", "Pitch")} ${state.headPitch > 0 ? "+" : ""}${state.headPitch}°`;
  root.querySelectorAll<HTMLElement>("[data-fp-pitch]").forEach((node) => {
    node.textContent = text;
  });
}

function handleYawChange(degrees: number): void {
  if (!Number.isFinite(degrees)) return;
  state.yaw = Math.max(-30, Math.min(30, Math.round(degrees)));
  const text = `${tr("左右", "Yaw")} ${state.yaw > 0 ? "+" : ""}${state.yaw}°`;
  root.querySelectorAll<HTMLElement>("[data-fp-yaw]").forEach((node) => {
    node.textContent = text;
  });
}

function selectLaunchMode(mode: LaunchMode): void {
  if (!(mode in LAUNCH_MODE_LABEL)) return;
  state.launchMode = mode;
  syncLaunchModeUI();
  refreshLaunchControls();
  callScene("setLaunchMode", mode);
  if (state.panel) showToast(tr(`发球模式：${LAUNCH_MODE_LABEL[mode]}`, `Launch mode: ${LAUNCH_MODE_LABEL[mode]}`), 1400);
  announce(tr(`发球模式：${LAUNCH_MODE_LABEL[mode]}。`, `Launch mode: ${LAUNCH_MODE_LABEL[mode]}.`));
}

function updateLaunchCount(): void {
  root.querySelectorAll<HTMLElement>("[data-launch-count], [data-fp-launch-count]").forEach((node) => {
    node.textContent = launchCountText(state.launchCount);
  });
}

function refreshLaunchControls(): void {
  const ready = canLaunch();
  root.querySelectorAll<HTMLButtonElement>(".launch__btn").forEach((btn) => {
    btn.disabled = !ready;
  });
  root.querySelectorAll<HTMLElement>(".launch__hint").forEach((node) => {
    node.textContent = ready
      ? tr(`LIVE · ${LAUNCH_MODE_LABEL[state.launchMode]} · 从场景里的原型发出`, `LIVE · ${LAUNCH_MODE_LABEL[state.launchMode]} · fired from the prototype in the room`)
      : tr("3D 没点亮，发球机暂时罢工", "3D is offline — the launcher is taking a break");
  });
}

/** Move the camera + set the covered viewport area for the open drawer. */
function syncInset(): void {
  if (!state.panel || !workshop) return;
  if (isMobileLayout()) {
    const height = Math.round(el.drawer.getBoundingClientRect().height);
    callScene("setPanelInset", { open: true, right: 0, bottom: height });
  } else {
    const width = Math.round(el.drawer.getBoundingClientRect().width);
    callScene("setPanelInset", { open: true, right: width, bottom: 0 });
  }
}

function deliverReadyState(): void {
  if (readyDelivered || state.scene !== "ready" || !workshop) return;
  readyDelivered = true;
  callScene("setMuted", state.muted);
  if (state.panel) {
    callScene("focusZone", state.panel);
    syncInset();
  }
  refreshLaunchControls();
}

function handleReady(): void {
  if (state.scene === "failed") return;
  if (state.scene === "ready") return;
  state.scene = "ready";
  finishLoading();
  deliverReadyState();
  refreshLaunchControls();
}

function handleZoneChange(zone: ZoneId): void {
  // Hotspot clicks come from the room — the scene already moves the camera.
  if (zone === "overview") {
    if (state.panel) closePanel({ focusScene: false, updateHistory: true });
    return;
  }
  if (!(NAV_ZONES.includes(zone) || zone === "launcher")) return;
  rememberTrigger(document.activeElement);
  openZone(zone, { focusScene: false, push: true });
}

/* --------------------------------------------------------------------------
   First-person walk-in mode
   -------------------------------------------------------------------------- */

function handleFirstPersonChange(active: boolean): void {
  state.fp = active;
  document.body.classList.toggle("is-fp", active);
  root.classList.toggle("is-fp", active);
  resetTouchUI();
  if (active) {
    if (state.menuOpen) closeMenu(false);
    if (state.lightboxOpen) closeLightbox(false);
    el.hero.classList.add("is-hidden");
    el.hero.setAttribute("aria-hidden", "true");
    el.hero.toggleAttribute("inert", true);
    el.fpHud.setAttribute("aria-hidden", "false");
    // Keep focus off buttons so Space is free for jumping (Esc still exits).
    requestAnimationFrame(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    const touch = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 900;
    announce(
      touch
        ? tr("已走进工房。左下摇杆走动，右侧拖动环视，右下可跳、蹲、切模式、发球。", "You're in the workshop. Left joystick to move, drag to look, right buttons to jump, crouch, change mode and fire.")
        : tr("已走进工房。WASD 或方向键走动，按住拖动环视，Esc 回到全景。", "You're in the workshop. WASD or arrows to walk, drag to look, Esc to return to overview."),
    );
  } else {
    el.fpHud.setAttribute("aria-hidden", "true");
    if (!state.panel && !state.menuOpen) {
      el.hero.classList.remove("is-hidden");
      el.hero.setAttribute("aria-hidden", "false");
      el.hero.toggleAttribute("inert", false);
    }
  }
}

/** Reset joystick / crouch-button visuals + scene touch inputs. */
function resetTouchUI(): void {
  state.touchCrouch = false;
  const knob = root.querySelector<HTMLElement>('[data-ref="fpKnob"]');
  if (knob) knob.style.transform = "translate(-50%, -50%)";
  const crouchBtn = root.querySelector<HTMLButtonElement>('[data-ref="fpCrouchBtn"]');
  if (crouchBtn) {
    crouchBtn.setAttribute("aria-pressed", "false");
    crouchBtn.classList.remove("is-active");
  }
  callScene("setTouchMove", 0, 0);
  callScene("setTouchCrouch", false);
}

function enterFirstPerson(): void {
  if (state.fp) return;
  if (state.scene !== "ready" || !workshop) {
    showToast(tr("3D 场景还没点亮，暂时进不去", "3D isn't lit yet — you can't walk in just now"));
    return;
  }
  if (state.panel) closePanel({ focusScene: false });
  if (state.menuOpen) closeMenu(false);
  if (state.lightboxOpen) closeLightbox(false);
  rememberTrigger(document.activeElement);
  callScene("enterFirstPerson");
}

function exitFirstPerson(): void {
  if (!state.fp) return;
  callScene("exitFirstPerson");
  if (state.scene === "failed") {
    handleFirstPersonChange(false);
    return;
  }
  announce(tr("已回到工房全景。", "Back to the workshop overview."));
  showToast(tr("已回到工房全景", "Back to the workshop overview"));
  requestAnimationFrame(() => {
    root.querySelector<HTMLElement>('[data-action="fp-enter"]')?.focus({ preventScroll: true });
  });
}

function handleLaunchCount(count: number): void {
  if (typeof count !== "number" || !Number.isFinite(count)) return;
  state.launchCount = Math.max(state.launchCount, Math.round(count));
  updateLaunchCount();
}

function launchOnce(): void {
  if (!canLaunch()) {
    announce(tr("3D 场景还没点亮，暂时发不了球。", "3D isn't lit yet — can't fire just now."));
    return;
  }
  state.launchCount += 1;
  updateLaunchCount();
  callScene("triggerLaunch", state.launchMode);
  announce(tr(`已发 ${state.launchCount} 球（${LAUNCH_MODE_LABEL[state.launchMode]}）。`, `${state.launchCount} fired (${LAUNCH_MODE_LABEL[state.launchMode]}).`));
}

/* --------------------------------------------------------------------------
   Loader / fallback
   -------------------------------------------------------------------------- */

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function mountFallback(): void {
  if (stage.querySelector(".stage-fallback")) return;
  stage.innerHTML = "";
  stage.dataset.fallback = "true";
  const wrap = document.createElement("div");
  wrap.className = "stage-fallback";
  const img = document.createElement("img");
  img.className = "stage-fallback__img";
  img.alt = "";
  img.decoding = "async";
  img.src = assetUrl("assets/img/fallback-room.jpg");
  img.addEventListener("error", () => img.remove());
  const note = document.createElement("p");
  note.className = "stage-fallback__note";
  note.textContent = tr("3D 没点亮，先看张照片 · 档案照常可翻", "3D is offline — here's a photo; the files still open");
  wrap.append(img, note);
  stage.append(wrap);
}

function failScene(error: unknown): void {
  if (state.scene === "failed") return;
  if (state.scene === "ready") {
    console.warn("[ui] scene reported an error after it was ready; keeping the room.", error);
    return;
  }
  state.scene = "failed";
  document.body.classList.add("is-fallback");
  console.warn("[ui] 3D workshop failed; falling back to the still image.", error);
  try {
    workshop?.dispose?.();
  } catch {
    /* ignore dispose errors */
  }
  workshop = null;
  mountFallback();
  refreshLaunchControls();
  syncSoundUI();
  finishLoading(120);
  announce(tr("3D 没点亮，先看张照片；所有档案仍然可以翻阅。", "3D is offline — here's a photo; all files are still readable."));
}

function finishLoading(delay = 0): void {
  if (loadTimer) {
    window.clearTimeout(loadTimer);
    loadTimer = null;
  }
  window.setTimeout(() => {
    document.body.classList.remove("is-loading");
    root.removeAttribute("inert");
    root.removeAttribute("aria-busy");
    if (loader) {
      loader.classList.add("is-done");
      window.setTimeout(() => {
        loader.hidden = true;
      }, 680);
    }
    refreshLaunchControls();
    syncSoundUI();
    if (state.panel) focusDrawer("close");
  }, delay);
}

function startScene(): void {
  state.scene = "loading";
  document.body.classList.add("is-loading");
  root.setAttribute("inert", "");
  root.setAttribute("aria-busy", "true");
  if (loader) loader.classList.remove("is-done");

  loadTimer = window.setTimeout(() => {
    if (state.scene === "loading") failScene(new Error("workshop timed out after 22s"));
  }, 22000);

  if (!detectWebGL()) {
    failScene(new Error("WebGL is not available in this browser"));
    return;
  }

  let pending: Promise<WorkshopHandle>;
  try {
    pending = createWorkshop({
      container: stage,
      onReady: () => handleReady(),
      onZoneChange: (zone) => handleZoneChange(zone),
      onLaunchCount: (count) => handleLaunchCount(count),
      onLaunchModeChange: (mode) => handleLaunchModeChange(mode),
      onHeadPitchChange: (degrees) => handleHeadPitchChange(degrees),
      onYawChange: (degrees) => handleYawChange(degrees),
      onFirstPersonChange: (active) => handleFirstPersonChange(active),
      onError: (error) => failScene(error),
    });
  } catch (error) {
    failScene(error);
    return;
  }

  Promise.resolve(pending)
    .then((handle) => {
      if (state.scene === "failed") return;
      workshop = handle;
      refreshLaunchControls();
      if (state.scene === "ready") {
        deliverReadyState();
        syncInset();
      } else {
        // Contract says onReady fires once fonts + first frame are painted.
        // If a scene resolves before notifying us, recover shortly after.
        if (readyFlushTimer) window.clearTimeout(readyFlushTimer);
        readyFlushTimer = window.setTimeout(() => {
          if (state.scene === "loading") handleReady();
        }, 900);
      }
    })
    .catch((error) => failScene(error));
}

/* --------------------------------------------------------------------------
   Sound toggle
   -------------------------------------------------------------------------- */

function syncSoundUI(): void {
  const muted = state.muted;
  const label = muted ? tr("声音：关", "Sound: off") : tr("声音：开", "Sound: on");
  const disabled = state.scene === "failed";

  el.soundBtn.disabled = disabled;
  el.soundBtn.setAttribute("aria-pressed", String(!muted));
  el.soundBtn.setAttribute("aria-label", disabled ? tr("3D 场景没点亮，声音不可用", "3D is offline — sound is unavailable") : muted ? tr("打开环境声音", "Turn ambient sound on") : tr("关闭环境声音", "Mute ambient sound"));
  el.soundIcon.innerHTML = icon(muted ? "soundOff" : "soundOn");
  el.soundLabel.textContent = label;

  el.menuSoundBtn.disabled = disabled;
  el.menuSoundBtn.setAttribute("aria-pressed", String(!muted));
  el.menuSoundBtn.setAttribute("aria-label", disabled ? tr("3D 场景没点亮，声音不可用", "3D is offline — sound is unavailable") : muted ? tr("打开环境声音", "Turn ambient sound on") : tr("关闭环境声音", "Mute ambient sound"));
  el.menuSoundIcon.innerHTML = icon(muted ? "soundOff" : "soundOn");
  el.menuSoundLabel.textContent = label;
}

function toggleSound(): void {
  if (state.scene === "failed") return;
  state.muted = !state.muted;
  persistSoundMuted(state.muted);
  syncSoundUI();
  if (workshop) callScene("setMuted", state.muted);
  announce(state.muted ? tr("环境声音已关闭。", "Ambient sound muted.") : tr("环境声音已打开。", "Ambient sound on."));
}

/* --------------------------------------------------------------------------
   Routing / state → DOM
   -------------------------------------------------------------------------- */

function resolveDetail(panel: PanelZone, detailId: string | null | undefined): string | null {
  if (panel === "archive") {
    if (detailId && projectById(detailId)) return detailId;
    return null;
  }
  if (panel === "launcher") {
    if (detailId && projectById(detailId)) return detailId;
    return launcherProject()?.id ?? null;
  }
  return null;
}

function rememberTrigger(target: Element | null | undefined): void {
  if (!(target instanceof HTMLElement)) return;
  if (target === document.body || target === document.documentElement) return;
  if (target.closest(".drawer, .menu, .lightbox, .overlay")) return;
  lastTrigger = target;
}

function restoreFocus(): void {
  // Fall back through visible chrome: menu button → brand link (which also
  // resets the view to the overview).
  const candidates = [el.menuBtn, el.brand];
  let target: HTMLElement = candidates.find((node) => isVisible(node)) ?? el.brand;
  if (lastTrigger && lastTrigger.isConnected && isVisible(lastTrigger)) target = lastTrigger;
  else if (lastTrigger && lastTrigger.isConnected && lastTrigger.classList.contains("hotspot")) target = lastTrigger;
  lastTrigger = null;
  target.focus({ preventScroll: true });
}

function updateDocumentTitle(): void {
  const base = siteContent.meta.title || siteContent.brand.name;
  if (!state.panel) {
    document.title = base;
    return;
  }
  const z = zoneMeta(state.panel);
  const project = projectById(state.detailId);
  if (project) {
    document.title = `${project.index} ${project.title} · ${siteContent.brand.name}`;
  } else {
    document.title = `${z.label} · ${siteContent.brand.name}`;
  }
}

function syncNav(): void {
  const activeZone: ZoneId = state.panel ?? "overview";
  root.querySelectorAll<HTMLElement>("[data-nav], [data-menu-link]").forEach((node) => {
    const target = node.dataset.nav ?? node.dataset.menuLink;
    const active = target === activeZone;
    if (active) node.setAttribute("aria-current", "page");
    else node.removeAttribute("aria-current");
  });
}

function renderDrawerContent(): void {
  if (!state.panel) return;
  if (copyResetTimer) {
    window.clearTimeout(copyResetTimer);
    copyResetTimer = null;
  }
  const zone = zoneMeta(state.panel);
  const project = projectById(state.detailId);
  const options = { launchCount: state.launchCount, launchReady: canLaunch(), launchMode: state.launchMode };

  let html: string;
  if (project) {
    html = renderProjectPanel(project, state.detailOrigin ?? (state.panel === "launcher" ? "launcher" : "archive"), options);
  } else {
    html = renderZonePanel(state.panel, options);
  }

  el.drawerNo.textContent = zone.index;
  el.drawerPath.textContent = project ? `${zone.label} / ${project.index}` : zone.label;
  el.drawerBody.innerHTML = html;
  el.drawerScroll.scrollTop = 0;

  const title = el.drawerBody.querySelector<HTMLElement>("#drawer-title");
  if (title) title.setAttribute("tabindex", "-1");
  refreshLaunchControls();
  syncLaunchModeUI();
  updateLaunchCount();
}

function showPanelUI(): void {
  const open = state.panel !== null;
  root.classList.toggle("has-panel", open);
  stage.dataset.panelOpen = open ? "true" : "false";
  el.overlay.classList.toggle("is-open", open);
  el.overlay.setAttribute("aria-hidden", String(!open));
  el.drawer.classList.toggle("is-open", open);
  el.drawer.setAttribute("aria-hidden", String(!open));
  el.drawer.toggleAttribute("inert", !open);
  const heroHidden = open || state.fp;
  el.hero.classList.toggle("is-hidden", heroHidden);
  el.hero.setAttribute("aria-hidden", String(heroHidden));
  el.hero.toggleAttribute("inert", heroHidden);
  el.fpHud.setAttribute("aria-hidden", String(open || !state.fp));
  if (open && state.fp) resetTouchUI();
  el.scrim.classList.toggle("is-hidden", open);
  if (open) {
    syncInset();
    requestAnimationFrame(() => {
      if (state.panel) syncInset();
    });
  }
}

function hidePanelUI(): void {
  state.panel = null;
  state.detailId = null;
  state.detailOrigin = null;
  showPanelUI();
  el.overlay.classList.remove("is-open");
  el.overlay.setAttribute("aria-hidden", "true");
  el.drawer.classList.remove("is-open");
  el.drawer.setAttribute("aria-hidden", "true");
  el.drawer.setAttribute("inert", "");
}

type FocusTarget = "close" | "title" | "back";

function focusDrawer(target: FocusTarget): void {
  if (!state.panel) return;
  requestAnimationFrame(() => {
    if (!state.panel) return;
    if (target === "back") {
      const back = el.drawerBody.querySelector<HTMLElement>(".back-link");
      if (back) {
        back.focus({ preventScroll: true });
        return;
      }
    }
    if (target === "title") {
      const title = el.drawerBody.querySelector<HTMLElement>("#drawer-title");
      if (title) {
        title.setAttribute("tabindex", "-1");
        title.focus({ preventScroll: true });
        return;
      }
    }
    el.drawerClose.focus({ preventScroll: true });
  });
}

function currentRoute() {
  const route = parseRoute(location.hash);
  if (!route.panel) return { panel: null, detailId: null };
  return { panel: route.panel, detailId: resolveDetail(route.panel, route.detailId) };
}

function pushRoute(panel: PanelZone, detailId: string | null): void {
  const hash = routeHash(panel, detailId);
  if (location.hash === hash) return;
  try {
    history.pushState({ panel, detailId }, "", hash);
  } catch {
    location.hash = hash;
  }
}

function clearHash(): void {
  if (!location.hash) return;
  try {
    history.replaceState({ panel: null, detailId: null }, "", location.pathname + location.search);
  } catch {
    /* ignore */
  }
}

function openZone(
  zone: PanelZone,
  opts: { push?: boolean; focusScene?: boolean; detailId?: string | null; focus?: FocusTarget } = {},
): void {
  const { push = true, focusScene = true } = opts;
  const wasOpen = state.panel !== null;
  const detailId = resolveDetail(zone, opts.detailId ?? null);
  const origin: DetailOrigin | null = zone === "launcher" ? "launcher" : detailId ? "archive" : null;

  if (state.menuOpen) closeMenu(false);
  if (state.lightboxOpen) closeLightbox(false);

  state.panel = zone;
  state.detailId = detailId;
  state.detailOrigin = origin;

  if (focusScene && !state.fp) callScene("focusZone", zone);
  if (push) pushRoute(zone, detailId);

  renderDrawerContent();
  showPanelUI();
  syncNav();
  updateDocumentTitle();

  const target: FocusTarget = opts.focus ?? (wasOpen ? (detailId ? "back" : "title") : "close");
  focusDrawer(target);

  const zoneName = zoneMeta(zone).label;
  const project = projectById(detailId);
  announce(project ? tr(`已打开 ${project.title} 的档案。`, `Opened the file for ${project.title}.`) : tr(`已打开${zoneName}。`, `Opened ${zoneName}.`));
}

function openProject(projectId: string): void {
  if (!state.panel) return;
  const project = projectById(projectId);
  if (!project) return;
  const panel = state.panel;
  state.detailId = project.id;
  state.detailOrigin = panel === "launcher" ? "launcher" : "archive";
  pushRoute(panel, project.id);
  renderDrawerContent();
  showPanelUI();
  syncNav();
  updateDocumentTitle();
  focusDrawer("back");
  announce(tr(`已打开 ${project.title} 的档案。`, `Opened the file for ${project.title}.`));
}

function backToArchive(): void {
  if (state.panel === "launcher") {
    openZone("archive", { focusScene: true, push: true });
    return;
  }
  if (state.panel !== "archive" || !state.detailId) return;
  state.detailId = null;
  state.detailOrigin = null;
  pushRoute("archive", null);
  renderDrawerContent();
  showPanelUI();
  syncNav();
  updateDocumentTitle();
  focusDrawer("title");
  announce(tr("已回到作品档案列表。", "Back to the projects list."));
}

interface CloseOptions {
  focusScene?: boolean;
  updateHistory?: boolean;
  restore?: boolean;
}

function closePanel(opts: CloseOptions = {}): void {
  if (!state.panel) return;
  const { focusScene = true, updateHistory = true, restore = true } = opts;
  if (state.lightboxOpen) closeLightbox(false);
  if (state.menuOpen) closeMenu(false);

  state.panel = null;
  state.detailId = null;
  state.detailOrigin = null;

  showPanelUI();
  if (updateHistory) clearHash();
  // In first-person, closing an archive just lifts the drawer: keep the
  // visitor exactly where they were standing and let them keep walking.
  if (focusScene && !state.fp) callScene("focusZone", "overview");
  callScene("setPanelInset", { open: false });
  syncNav();
  updateDocumentTitle();
  if (restore && !state.fp) restoreFocus();
  if (state.fp) {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    announce(tr("已合上档案，继续第一人称漫游。", "File closed — carry on walking in first person."));
  } else {
    announce(tr("已合上档案，回到全景。", "File closed — back to overview."));
  }
}

function goOverview(): void {
  if (state.fp) {
    if (state.panel) closePanel({ focusScene: false, restore: false });
    exitFirstPerson();
    return;
  }
  if (state.panel) {
    closePanel();
    showToast(tr("已合上档案，回到工房全景", "File closed — back to the workshop overview"));
    return;
  }
  callScene("focusZone", "overview");
  if (state.scene === "failed") return;
  showToast(tr("已回到工房全景 · 拖动可 360° 环视", "Back to the overview · drag to look around 360°"));
  announce(tr("回到工房全景。", "Back to the workshop overview."));
}

function applyRouteFromLocation(): void {
  const route = currentRoute();
  if (!route.panel) {
    if (state.panel) {
      closePanel({ focusScene: true, updateHistory: false });
    } else {
      callScene("focusZone", "overview");
    }
    return;
  }
  if (state.panel === route.panel && state.detailId === route.detailId) return;
  const wasOpen = state.panel !== null;
  if (route.panel === "archive" && route.detailId) {
    const origin: DetailOrigin = "archive";
    state.panel = "archive";
    state.detailId = route.detailId;
    state.detailOrigin = origin;
    callScene("focusZone", "archive");
    renderDrawerContent();
    showPanelUI();
    syncNav();
    updateDocumentTitle();
    focusDrawer(wasOpen ? "back" : "close");
  } else {
    openZone(route.panel, { push: false, focusScene: true, detailId: route.detailId });
  }
}

/* --------------------------------------------------------------------------
   Mobile menu
   -------------------------------------------------------------------------- */

function openMenu(): void {
  if (state.menuOpen) return;
  state.menuOpen = true;
  el.menu.classList.add("is-open");
  el.menu.removeAttribute("inert");
  el.menu.setAttribute("aria-hidden", "false");
  el.menuBtn.setAttribute("aria-expanded", "true");
  el.menuBtn.setAttribute("aria-label", tr("合上站点目录", "Close site menu"));
  requestAnimationFrame(() => {
    const first = el.menuSheet.querySelector<HTMLElement>(".menu__link");
    (first ?? el.menuClose).focus({ preventScroll: true });
  });
}

function closeMenu(restore = true): void {
  if (!state.menuOpen) return;
  state.menuOpen = false;
  el.menu.classList.remove("is-open");
  el.menu.setAttribute("inert", "");
  el.menu.setAttribute("aria-hidden", "true");
  el.menuBtn.setAttribute("aria-expanded", "false");
  el.menuBtn.setAttribute("aria-label", tr("打开站点目录", "Open site menu"));
  if (restore) el.menuBtn.focus({ preventScroll: true });
}

/* --------------------------------------------------------------------------
   QR lightbox
   -------------------------------------------------------------------------- */

function openLightbox(): void {
  if (state.lightboxOpen) return;
  const community = siteContent.channels.community;
  lightboxTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  el.lightboxImg.src = assetUrl(community.qrImage);
  el.lightboxImg.alt = community.qrAlt;
  el.lightboxCap.textContent = community.qrAlt;
  el.lightboxHint.textContent = community.hint;
  state.lightboxOpen = true;
  el.lightbox.classList.add("is-open");
  el.lightbox.removeAttribute("inert");
  el.lightbox.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => el.lightboxClose.focus({ preventScroll: true }));
  announce(tr("已放大社群二维码。", "Community QR code enlarged."));
}

function closeLightbox(restore = true): void {
  if (!state.lightboxOpen) return;
  state.lightboxOpen = false;
  el.lightbox.classList.remove("is-open");
  el.lightbox.setAttribute("inert", "");
  el.lightbox.setAttribute("aria-hidden", "true");
  if (restore) {
    const back = lightboxTrigger && lightboxTrigger.isConnected ? lightboxTrigger : null;
    lightboxTrigger = null;
    if (back) back.focus({ preventScroll: true });
    else el.drawerClose.focus({ preventScroll: true });
  }
}

/* --------------------------------------------------------------------------
   Copy email
   -------------------------------------------------------------------------- */

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    area.setSelectionRange(0, area.value.length);
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

async function copyEmail(): Promise<void> {
  const contact = siteContent.contact;
  let ok = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(contact.email);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) ok = legacyCopy(contact.email);

  const label = root.querySelector<HTMLElement>("[data-copy-label]");
  const copyIcon = root.querySelector<HTMLElement>("[data-copy-icon]");
  const status = root.querySelector<HTMLElement>("[data-copy-status]");

  if (ok) {
    if (label) label.textContent = contact.copiedLabel;
    if (copyIcon) copyIcon.innerHTML = icon("check");
    if (status) {
      status.textContent = tr("已复制到剪贴板，去发邮件吧。", "Copied — go write that email.");
      status.dataset.state = "ok";
    }
    announce(`${contact.copiedLabel}。`);
  } else {
    if (status) {
      status.textContent = tr("复制没成功，可以长按或手动选中上面的邮箱。", "Copy didn't work — select the address above manually.");
      status.dataset.state = "error";
    }
    announce(tr("复制没成功，请手动选中邮箱。", "Copy failed — select the email address manually."));
  }

  if (copyResetTimer) window.clearTimeout(copyResetTimer);
  copyResetTimer = window.setTimeout(() => {
    const l = root.querySelector<HTMLElement>("[data-copy-label]");
    const i = root.querySelector<HTMLElement>("[data-copy-icon]");
    const s = root.querySelector<HTMLElement>("[data-copy-status]");
    if (l) l.textContent = contact.copyLabel;
    if (i) i.innerHTML = icon("copy");
    if (s) {
      s.textContent = "";
      delete s.dataset.state;
    }
    copyResetTimer = null;
  }, 2800);
}

/* --------------------------------------------------------------------------
   Focus trap + keyboard
   -------------------------------------------------------------------------- */

function trapTab(event: KeyboardEvent, container: HTMLElement): void {
  const items = focusablesIn(container);
  if (!items.length) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement as HTMLElement | null;
  if (!active || !container.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    if (state.lightboxOpen) {
      event.preventDefault();
      closeLightbox();
      return;
    }
    if (state.menuOpen) {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (state.panel) {
      event.preventDefault();
      closePanel();
      return;
    }
    if (state.fp) {
      event.preventDefault();
      exitFirstPerson();
      return;
    }
    return;
  }
  if (event.key === "Tab") {
    if (state.lightboxOpen) {
      trapTab(event, el.lightbox);
      return;
    }
    if (state.menuOpen) {
      trapTab(event, el.menuSheet);
      return;
    }
    if (state.panel) trapTab(event, el.drawer);
  }
  if (state.fp && !state.panel) return;
}

/* --------------------------------------------------------------------------
   Click delegation
   -------------------------------------------------------------------------- */

function onRootClick(event: MouseEvent): void {
  const target = event.target as Element | null;
  if (!(target instanceof Element)) return;

  // Clicking the mobile-menu backdrop closes the menu.
  if (target === el.menu) {
    closeMenu();
    return;
  }
  // The QR lightbox backdrop.
  if (target.classList.contains("lightbox__backdrop")) {
    closeLightbox();
    return;
  }

  const actionEl = target.closest<HTMLElement>("[data-action]");
  if (!actionEl || !root.contains(actionEl)) return;
  const action = actionEl.dataset.action;

  switch (action) {
    case "launch-mode": {
      event.preventDefault();
      selectLaunchMode((actionEl.dataset.mode ?? "flat") as LaunchMode);
      break;
    }
    case "fp-enter": {
      event.preventDefault();
      rememberTrigger(actionEl);
      enterFirstPerson();
      break;
    }
    case "fp-exit": {
      event.preventDefault();
      exitFirstPerson();
      break;
    }
    case "fp-jump": {
      event.preventDefault();
      callScene("jump");
      break;
    }
    case "fp-crouch": {
      event.preventDefault();
      state.touchCrouch = !state.touchCrouch;
      const btn = actionEl as HTMLButtonElement;
      btn.setAttribute("aria-pressed", String(state.touchCrouch));
      btn.classList.toggle("is-active", state.touchCrouch);
      callScene("setTouchCrouch", state.touchCrouch);
      break;
    }
    case "fp-mode": {
      event.preventDefault();
      const order: LaunchMode[] = ["topspin", "flat", "backspin"];
      const next = order[(order.indexOf(state.launchMode) + 1) % order.length];
      selectLaunchMode(next);
      break;
    }
    case "fp-fire": {
      event.preventDefault();
      if (suppressFireClick) {
        suppressFireClick = false;
        break;
      }
      launchOnce();
      break;
    }
    case "lang-switch": {
      event.preventDefault();
      const target = actionEl.dataset.lang === "en" ? "en" : "zh";
      setLang(target);
      location.href = `${location.pathname}?lang=${target}${location.hash}`;
      break;
    }
    case "nav": {
      event.preventDefault();
      rememberTrigger(actionEl);
      const zone = (actionEl.dataset.zone ?? "overview") as ZoneId;
      if (state.menuOpen) closeMenu(false);
      if (zone === "overview") {
        goOverview();
      } else {
        openZone(zone, { focusScene: true, push: true });
      }
      break;
    }
    case "overview": {
      event.preventDefault();
      rememberTrigger(actionEl);
      if (state.menuOpen) closeMenu(false);
      goOverview();
      break;
    }
    case "close-panel": {
      event.preventDefault();
      closePanel();
      break;
    }
    case "open-project": {
      event.preventDefault();
      const id = actionEl.dataset.project;
      if (id) openProject(id);
      break;
    }
    case "back-to-archive": {
      event.preventDefault();
      backToArchive();
      break;
    }
    case "launch": {
      event.preventDefault();
      launchOnce();
      break;
    }
    case "copy-email": {
      event.preventDefault();
      void copyEmail();
      break;
    }
    case "qr-open": {
      event.preventDefault();
      openLightbox();
      break;
    }
    case "lightbox-close": {
      event.preventDefault();
      closeLightbox();
      break;
    }
    case "menu-toggle": {
      event.preventDefault();
      if (state.menuOpen) closeMenu();
      else openMenu();
      break;
    }
    case "menu-close": {
      event.preventDefault();
      closeMenu();
      break;
    }
    case "sound-toggle": {
      event.preventDefault();
      toggleSound();
      break;
    }
    default:
      break;
  }
}

/* --------------------------------------------------------------------------
   Meta / OP tagging from siteContent
   -------------------------------------------------------------------------- */

function upsertMeta(attr: "name" | "property", key: string, value: string | undefined): void {
  if (!value) return;
  let node = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.setAttribute(attr, key);
    document.head.append(node);
  }
  node.setAttribute("content", value);
}

function syncMeta(): void {
  const meta = siteContent.meta;
  if (meta.title) document.title = meta.title;
  upsertMeta("name", "description", meta.description);
  upsertMeta("property", "og:title", meta.title);
  upsertMeta("property", "og:description", meta.description);
  upsertMeta("property", "og:site_name", meta.siteName);
  upsertMeta("name", "theme-color", meta.themeColor);
  if (meta.url) {
    upsertMeta("property", "og:url", meta.url);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.append(canonical);
    }
    canonical.href = meta.url;
  }
  if (meta.ogImage) {
    try {
      const absolute = new URL(assetUrl(meta.ogImage), meta.url || location.href).href;
      upsertMeta("property", "og:image", absolute);
    } catch {
      /* leave the static tag as-is */
    }
  }
}

/* --------------------------------------------------------------------------
   Wire everything up
   -------------------------------------------------------------------------- */

function wireEvents(): void {
  root.addEventListener("click", onRootClick);
  document.addEventListener("keydown", onKeydown);

  window.addEventListener("popstate", applyRouteFromLocation);
  window.addEventListener("hashchange", applyRouteFromLocation);

  const mobileMedia = window.matchMedia(MOBILE_QUERY);
  mobileMedia.addEventListener("change", () => {
    if (state.menuOpen && !mobileMedia.matches) closeMenu(false);
    if (state.panel) syncInset();
  });

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => {
      if (state.panel) syncInset();
    });
    observer.observe(el.drawer);
  }
  window.addEventListener("resize", () => {
    if (state.panel) syncInset();
  });

  // --- Mobile first-person touch controls ---------------------------------
  // Left joystick → movement axes; dragging the scene looks around; the
  // right-hand buttons jump / crouch (toggle) / cycle mode / fire (hold = auto).
  const stick = root.querySelector<HTMLElement>('[data-ref="fpStick"]');
  const knob = root.querySelector<HTMLElement>('[data-ref="fpKnob"]');
  if (stick && knob) {
    let stickPointer: number | null = null;
    const applyStick = (ev: PointerEvent) => {
      const rect = stick.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const max = rect.width * 0.32;
      let dx = ev.clientX - cx;
      let dy = ev.clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > max) {
        dx = (dx / len) * max;
        dy = (dy / len) * max;
      }
      knob.style.transform = `translate(-50%, -50%) translate(${dx}px, ${dy}px)`;
      callScene("setTouchMove", -dy / max, dx / max);
    };
    const endStick = () => {
      if (stickPointer === null) return;
      stickPointer = null;
      knob.style.transform = "translate(-50%, -50%)";
      callScene("setTouchMove", 0, 0);
    };
    stick.addEventListener("pointerdown", (ev) => {
      if (!state.fp) return;
      ev.preventDefault();
      stickPointer = ev.pointerId;
      try {
        stick.setPointerCapture(ev.pointerId);
      } catch {
        /* noop */
      }
      applyStick(ev);
    });
    stick.addEventListener("pointermove", (ev) => {
      if (stickPointer !== ev.pointerId) return;
      ev.preventDefault();
      applyStick(ev);
    });
    stick.addEventListener("pointerup", endStick);
    stick.addEventListener("pointercancel", endStick);
    stick.addEventListener("lostpointercapture", endStick);
  }
  const fireBtn = root.querySelector<HTMLButtonElement>('[data-ref="fpFireBtn"]');
  if (fireBtn) {
    let holdDelay = 0;
    let holdInterval = 0;
    const stopHold = () => {
      window.clearTimeout(holdDelay);
      window.clearInterval(holdInterval);
      holdDelay = 0;
      holdInterval = 0;
    };
    fireBtn.addEventListener("pointerdown", (ev) => {
      if (!state.fp) return;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      suppressFireClick = false;
      stopHold();
      holdDelay = window.setTimeout(() => {
        suppressFireClick = true;
        launchOnce();
        holdInterval = window.setInterval(() => launchOnce(), 550);
      }, 420);
    });
    fireBtn.addEventListener("pointerup", stopHold);
    fireBtn.addEventListener("pointercancel", stopHold);
    fireBtn.addEventListener("lostpointercapture", stopHold);
    fireBtn.addEventListener("pointerleave", () => {
      if (holdInterval) stopHold();
    });
  }
}

function initStateFromLocation(): void {
  const route = currentRoute();
  state.panel = route.panel;
  state.detailId = route.detailId;
  state.detailOrigin = route.panel === "launcher" ? "launcher" : route.detailId ? "archive" : null;
}

function init(): void {
  syncMeta();
  initStateFromLocation();
  syncSoundUI();
  syncNav();
  if (state.panel) {
    renderDrawerContent();
    showPanelUI();
  } else {
    hidePanelUI();
  }
  updateDocumentTitle();
  syncLaunchModeUI();
  updateLaunchCount();
  wireEvents();
  startScene();

  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__workshopUi = {
      state,
      calls: sceneCalls,
      openZone,
      openProject,
      closePanel,
      goOverview,
      enterFirstPerson,
      exitFirstPerson,
      selectLaunchMode,
      get workshop() {
        return workshop;
      },
    };
  }
}

init();
