/**
 * Static chrome renderers: topbar, hero, zone bar, mobile menu, drawer shell,
 * QR lightbox. State changes are applied by main.ts.
 */
import { siteContent } from "../data/site";
import type { ZoneId } from "../data/types";
import { icon } from "./icons";
import { assetUrl, esc, normaliseHash } from "./html";

const content = siteContent;

/** Desktop topbar: all five zones (the old bottom zonebar was merged here;
 *  全景 / overview keeps its own "回全景" button on the right). */
export const NAV_ZONES: ZoneId[] = ["workbench", "archive", "launcher", "resources", "contact"];

/** Mobile menu: all five zones so phones can reach 001 and every room too. */
export const MENU_ZONES: ZoneId[] = ["workbench", "archive", "launcher", "resources", "contact"];

function zone(id: ZoneId) {
  return content.zones.find((z) => z.id === id)!;
}

/* --------------------------------------------------------------------------
   Topbar
   -------------------------------------------------------------------------- */

export function renderTopbar(): string {
  const brand = content.brand;
  const navLinks = NAV_ZONES.map((id) => {
    const z = zone(id);
    return `<a class="topnav__link" href="#${z.id}" data-action="nav" data-zone="${z.id}" data-nav="${z.id}">
      <span class="topnav__no" aria-hidden="true">${esc(z.index)}</span><span>${esc(z.short)}</span>
    </a>`;
  }).join("");

  return `<header class="topbar" data-ref="topbar">
    <a class="brand" href="#overview" data-action="overview" data-ref="brand" aria-label="${esc(brand.name)} · 回到工房全景">
      <img class="brand__logo" src="${esc(assetUrl("assets/img/logo-mark-192.webp"))}" alt="" width="46" height="46" decoding="async">
      <span class="brand__text">
        <span class="brand__name">${esc(brand.name)}</span>
        <span class="brand__sub">
          <span>${esc(brand.english)}</span>
          <i aria-hidden="true">·</i>
          <span>${esc(brand.established)}</span>
        </span>
      </span>
    </a>
    <nav class="topnav" aria-label="主导航">${navLinks}</nav>
    <div class="topbar__actions">
      <button type="button" class="tb-btn tb-btn--overview" data-action="overview" data-ref="overviewBtn" aria-label="回到全景，重置视角" title="回到全景 · 重置视角（拖动过镜头也可以点这里归位）">
        ${icon("home")}<span class="tb-btn__text">回全景</span>
      </button>
      <button type="button" class="tb-btn tb-btn--sound" data-action="sound-toggle" data-ref="soundBtn" aria-pressed="false" aria-label="打开环境声音">
        <span data-ref="soundIcon">${icon("soundOff")}</span><span class="tb-btn__text" data-ref="soundLabel">声音：关</span>
      </button>
      <button type="button" class="tb-btn tb-btn--menu" data-action="menu-toggle" data-ref="menuBtn" aria-expanded="false" aria-controls="site-menu" aria-label="打开站点目录">
        ${icon("menu")}<span>目录</span>
      </button>
    </div>
  </header>`;
}

/* --------------------------------------------------------------------------
   Hero — big serif title bottom-left, highlight rendered with hand underline
   -------------------------------------------------------------------------- */

function heroTitleHtml(): string {
  const hero = content.hero;
  const highlight = hero.highlight ?? "";
  let marked = false;
  const lines = (hero.titleLines ?? []).map((line) => {
    if (!marked && highlight && line.includes(highlight)) {
      marked = true;
      const at = line.indexOf(highlight);
      const before = esc(line.slice(0, at));
      const after = esc(line.slice(at + highlight.length));
      return `<span class="hero__line">${before}<em class="hero__mark"><span class="hero__mark-text">${esc(highlight)}</span><svg class="hero__underline" viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M3 10.2C44 5.4 104 3.6 169 5.4c24 .7 48 2.1 68 4.1" /><path d="M12 13.2c52-4.1 126-4.6 214-1.6" /></svg></em>${after}</span>`;
    }
    return `<span class="hero__line">${esc(line)}</span>`;
  });
  return lines.join("");
}

export function renderHero(): string {
  const hero = content.hero;
  const overview = zone("overview");
  const hint = hero.hint?.trim() || "拖动环视 · 点击物件 · Esc 回全景";
  return `<section class="hero" data-ref="hero" aria-labelledby="hero-title">
    <p class="hero__kicker">
      <span class="hero__kicker-no">${esc(overview.index)}</span>
      <span class="hero__kicker-rule" aria-hidden="true"></span>
      <span>${esc(hero.kicker)}</span>
    </p>
    <h1 class="hero__title" id="hero-title">${heroTitleHtml()}</h1>
    <p class="hero__lead">${esc(hero.lead)}</p>
    <div class="hero__actions">
      <a class="btn btn--ghost" href="#archive" data-action="nav" data-zone="archive">
        <span>先翻作品档案</span>${icon("arrowRight")}
      </a>
      <button type="button" class="btn btn--primary hero__cta-fp" data-action="fp-enter">
        <span>走进工房</span><span class="btn__tag">第一人称</span>${icon("arrowRight")}
      </button>
      <a class="btn btn--primary hero__cta-about" href="#workbench" data-action="nav" data-zone="workbench">
        <span>进工房看看</span>${icon("arrowRight")}
      </a>
    </div>
    <p class="hero__note">
      <span class="hero__note-text">${esc(hero.annotation)}</span>
      ${icon("noteArrow", "hero__note-arrow")}
    </p>
    <p class="hero__hint">${icon("mouse")}<span>${esc(hint)}</span></p>
  </section>`;
}

/* --------------------------------------------------------------------------
   Mobile menu
   -------------------------------------------------------------------------- */

function menuLinks(): string {
  return MENU_ZONES.map((id) => {
    const z = zone(id);
    const sub = z.short === z.label ? "" : z.label;
    return `<a class="menu__link" href="#${z.id}" data-action="nav" data-zone="${z.id}" data-menu-link="${z.id}">
      <span class="menu__no" aria-hidden="true">${esc(z.index)}</span>
      <span class="menu__label">${esc(z.short)}</span>
      <span class="menu__meta">${sub ? `<span class="menu__sub">${esc(sub)}</span>` : ""}${icon("arrowRight")}</span>
    </a>`;
  }).join("");
}

export function renderMenu(): string {
  return `<div class="menu" id="site-menu" data-ref="menu" aria-hidden="true" inert>
    <div class="menu__sheet" role="dialog" aria-modal="true" aria-label="站点目录" data-ref="menuSheet">
      <div class="menu__head">
        <span class="menu__title">目录 <em>/ INDEX</em></span>
        <button type="button" class="menu__close" data-action="menu-close" data-ref="menuClose" aria-label="合上目录">
          <span>合上</span>${icon("close")}
        </button>
      </div>
      <nav class="menu__list" aria-label="站点导航">${menuLinks()}</nav>
      <div class="menu__foot">
        <button type="button" class="menu__foot-btn" data-action="overview">${icon("home")}<span>回全景</span></button>
        <button type="button" class="menu__foot-btn" data-action="sound-toggle" data-ref="menuSoundBtn" aria-pressed="false">
          <span data-ref="menuSoundIcon">${icon("soundOff")}</span><span data-ref="menuSoundLabel">声音：关</span>
        </button>
      </div>
    </div>
  </div>`;
}

/* --------------------------------------------------------------------------
   Overlay + paper drawer shell
   -------------------------------------------------------------------------- */

export function renderOverlay(): string {
  return `<div class="overlay" data-ref="overlay" data-action="close-panel" aria-hidden="true"></div>`;
}

export function renderDrawer(): string {
  return `<aside class="drawer" id="drawer" data-ref="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" aria-hidden="true" inert>
    <div class="drawer__back" aria-hidden="true"></div>
    <div class="drawer__sheet">
      <span class="drawer__tape" aria-hidden="true"></span>
      <header class="drawer__head">
        <div class="drawer__file">
          <span class="drawer__file-brand">${esc(content.brand.name)}</span>
          <span class="drawer__file-slash" aria-hidden="true">/</span>
          <span>档案 <b class="drawer__no" data-ref="drawerNo">00</b></span>
          <span class="drawer__file-slash" aria-hidden="true">·</span>
          <span class="drawer__path" data-ref="drawerPath">全景</span>
        </div>
        <button type="button" class="drawer__close" data-action="close-panel" data-ref="drawerClose" aria-label="合上档案，回到全景">
          <span>合上</span>${icon("close")}
        </button>
      </header>
      <div class="drawer__scroll" data-ref="drawerScroll" tabindex="-1">
        <div class="drawer__body" data-ref="drawerBody"></div>
      </div>
    </div>
  </aside>`;
}

/* --------------------------------------------------------------------------
   QR lightbox
   -------------------------------------------------------------------------- */

export function renderLightbox(): string {
  return `<div class="lightbox" id="qr-lightbox" data-ref="lightbox" role="dialog" aria-modal="true" aria-labelledby="lightbox-cap" aria-hidden="true" inert>
    <div class="lightbox__backdrop" data-action="lightbox-close"></div>
    <figure class="lightbox__card">
      <div class="lightbox__head">
        <span class="lightbox__kicker">${esc(content.brand.name)} · 社群入口</span>
        <button type="button" class="lightbox__close" data-action="lightbox-close" data-ref="lightboxClose" aria-label="合上二维码">
          <span>合上</span>${icon("close")}
        </button>
      </div>
      <div class="lightbox__frame">
        <img class="lightbox__img" data-ref="lightboxImg" alt="" width="500" height="500">
      </div>
      <figcaption class="lightbox__cap" id="lightbox-cap">
        <span class="lightbox__cap-title" data-ref="lightboxCap"></span>
        <span class="lightbox__cap-hint" data-ref="lightboxHint"></span>
      </figcaption>
    </figure>
  </div>`;
}

/* --------------------------------------------------------------------------
   Hash → route helpers
   -------------------------------------------------------------------------- */

export interface Route {
  panel: Exclude<ZoneId, "overview"> | null;
  detailId: string | null;
}

const PANELS: Exclude<ZoneId, "overview">[] = ["workbench", "archive", "launcher", "resources", "contact"];

export function parseRoute(hash: string): Route {
  const token = normaliseHash(hash);
  if (!token || token === "overview") return { panel: null, detailId: null };
  const [head, tail] = token.split("/");
  const panel = PANELS.find((p) => p === head);
  if (!panel) return { panel: null, detailId: null };
  if (panel === "archive" || panel === "launcher") {
    return { panel, detailId: tail || null };
  }
  return { panel, detailId: null };
}

export function routeHash(panel: Exclude<ZoneId, "overview"> | null, detailId?: string | null): string {
  if (!panel) return "";
  // Deep links stay simple: #archive (#archive/<project> inside the archive),
  // #workbench, #launcher, #resources, #contact. Launcher always means 001.
  if (panel === "archive" && detailId) return `#archive/${encodeURIComponent(detailId)}`;
  return `#${panel}`;
}
