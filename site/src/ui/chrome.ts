/**
 * Static chrome renderers: topbar, hero, zone bar, mobile menu, drawer shell,
 * QR lightbox. State changes are applied by main.ts.
 */
import { siteContent } from "../data/site";
import { siteNavLabel } from "../data/site-settings";
import type { ZoneId } from "../data/types";
import { contactHref, journalHref, lang, switchLangHref, tr } from "../i18n";
import { icon } from "./icons";
import { assetUrl, esc, normaliseHash } from "./html";

const content = siteContent;

/** Desktop topbar: all five zones (the old bottom zonebar was merged here);
 *  clicking the brand mark returns to the overview and resets the camera. */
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
      <span>${esc(z.short)}</span>
    </a>`;
  }).join("");
  const journalLink = `<a class="topnav__link topnav__link--journal" href="${journalHref()}">
      <span>${esc(siteNavLabel("journal"))}</span>
    </a>`;
  const contactLink = `<a class="topnav__link topnav__link--contact" href="${contactHref()}">
      <span>${esc(siteNavLabel("note"))}</span>
    </a>`;
  const zhItem =
    lang === "zh"
      ? `<span class="lang-switch__item is-active" aria-current="true">中</span>`
      : `<a class="lang-switch__item" href="${switchLangHref("zh")}" data-action="lang-switch" data-lang="zh" lang="zh-CN" aria-label="${esc(tr("切换到中文", "Switch to Chinese"))}">中</a>`;
  const enItem =
    lang === "en"
      ? `<span class="lang-switch__item is-active" aria-current="true">EN</span>`
      : `<a class="lang-switch__item" href="${switchLangHref("en")}" data-action="lang-switch" data-lang="en" lang="en" aria-label="${esc(tr("切换到英文", "Switch to English"))}">EN</a>`;

  return `<header class="topbar" data-ref="topbar">
    <a class="brand" href="#overview" data-action="overview" data-ref="brand" aria-label="${esc(brand.name)} · ${esc(tr("回到工房全景", "back to the workshop overview"))}" title="${esc(tr("回到工房全景并重置视角", "Back to the overview and reset the camera"))}">
      <img class="brand__logo" src="${esc(assetUrl("assets/img/logo-mark-192.webp"))}" alt="" width="46" height="46" decoding="async">
      <span class="brand__text">
        <span class="brand__name">${esc(brand.name)}</span>
      </span>
    </a>
    <nav class="topnav" aria-label="${esc(tr("主导航", "Main navigation"))}">${navLinks}${journalLink}${contactLink}</nav>
    <div class="topbar__actions">
<button type="button" class="tb-btn tb-btn--sound" data-action="sound-toggle" data-ref="soundBtn" aria-pressed="true" aria-label="${esc(tr("关闭环境声音", "Mute ambient sound"))}">
<span data-ref="soundIcon">${icon("soundOn")}</span><span class="tb-btn__text" data-ref="soundLabel">${esc(tr("声音：开", "Sound: on"))}</span>
      </button>
      <div class="lang-switch" role="group" aria-label="${esc(tr("语言选择", "Language"))}">${zhItem}${enItem}</div>
      <button type="button" class="tb-btn tb-btn--menu" data-action="menu-toggle" data-ref="menuBtn" aria-expanded="false" aria-controls="site-menu" aria-label="${esc(tr("打开站点目录", "Open site menu"))}">
        ${icon("menu")}<span>${esc(tr("目录", "Menu"))}</span>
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
  const hint = hero.hint?.trim() || tr("拖动环视 · 点击物件 · Esc 回全景", "Drag to look around · Click objects · Esc for overview");
  return `<section class="hero" data-ref="hero" aria-labelledby="hero-title">
    <h1 class="hero__title" id="hero-title">${heroTitleHtml()}</h1>
    <p class="hero__lead">${esc(hero.lead)}</p>
    <div class="hero__actions">
      <a class="btn btn--ghost" href="#archive" data-action="nav" data-zone="archive">
        <span>${esc(tr("先翻作品档案", "Browse the projects"))}</span>${icon("arrowRight")}
      </a>
      <button type="button" class="btn btn--primary hero__cta-fp" data-action="fp-enter">
        <span>${esc(tr("走进工房", "Walk in"))}</span><span class="btn__tag">${esc(tr("第一人称", "First person"))}</span>${icon("arrowRight")}
      </button>
      ${icon("noteArrow", "hero__fp-arrow")}
      <a class="btn btn--primary hero__cta-about" href="#workbench" data-action="nav" data-zone="workbench">
        <span>${esc(tr("进工房看看", "Step inside"))}</span>${icon("arrowRight")}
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
      <span class="menu__label">${esc(z.short)}</span>
      <span class="menu__meta">${sub ? `<span class="menu__sub">${esc(sub)}</span>` : ""}${icon("arrowRight")}</span>
    </a>`;
  }).join("");
}

export function renderMenu(): string {
  const extraLinks = `<a class="menu__link menu__link--extra" href="${journalHref()}">
      <span class="menu__label">${esc(siteNavLabel("journal"))}</span>
      <span class="menu__meta">${icon("arrowRight")}</span>
    </a>
    <a class="menu__link menu__link--extra" href="${contactHref()}">
      <span class="menu__label">${esc(siteNavLabel("note"))}</span>
      <span class="menu__meta">${icon("arrowRight")}</span>
    </a>`;
  return `<div class="menu" id="site-menu" data-ref="menu" aria-hidden="true" inert>
    <div class="menu__sheet" role="dialog" aria-modal="true" aria-label="${esc(tr("站点目录", "Site menu"))}" data-ref="menuSheet">
      <div class="menu__head">
        <span class="menu__title">${esc(tr("目录", "Menu"))}</span>
        <button type="button" class="menu__close" data-action="menu-close" data-ref="menuClose" aria-label="${esc(tr("合上目录", "Close menu"))}">
          <span>${esc(tr("合上", "Close"))}</span>${icon("close")}
        </button>
      </div>
      <nav class="menu__list" aria-label="${esc(tr("站点导航", "Site navigation"))}">${menuLinks()}${extraLinks}</nav>
      <div class="menu__foot">
        <button type="button" class="menu__foot-btn menu__foot-btn--overview" data-action="overview">${icon("home")}<span>${esc(tr("回全景", "Overview"))}</span></button>
<button type="button" class="menu__foot-btn" data-action="sound-toggle" data-ref="menuSoundBtn" aria-pressed="true">
<span data-ref="menuSoundIcon">${icon("soundOn")}</span><span data-ref="menuSoundLabel">${esc(tr("声音：开", "Sound: on"))}</span>
        </button>
      </div>
    </div>
  </div>`;
}

/**
 * Very light legal/ICP strip pinned to the bottom of the 3D homepage.
 * Hidden while a drawer, menu or first-person HUD is open (see ui.css).
 */
export function renderLegalStrip(): string {
  const footer = content.footer;
  const legal = footer.legal;
  const icp = (legal?.icp || "").trim();
  const police = (legal?.police || "").trim();
  if (!icp && !police) return "";
  const placeholder = /XXXX|示例/.test(`${icp} ${police}`);
  const icpHref = legal?.icpHref || "https://beian.miit.gov.cn/";
  const policeHref = legal?.policeHref || "https://www.beian.gov.cn/";
  return `<div class="stage-legal" role="contentinfo" aria-label="${esc(tr("备案与版权信息", "Legal and copyright"))}" data-ref="stageLegal">
    <span>${esc(footer.copyright)}</span>
    ${icp ? `<span class="stage-legal__sep" aria-hidden="true">·</span><a href="${esc(icpHref)}" target="_blank" rel="noopener noreferrer">${esc(icp)}</a>` : ""}
    ${police ? `<span class="stage-legal__sep" aria-hidden="true">·</span><a href="${esc(policeHref)}" target="_blank" rel="noopener noreferrer">${esc(police)}</a>` : ""}
    ${placeholder ? '<span class="stage-legal__demo">模板占位</span>' : ""}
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
          <span>${esc(tr("档案", "File"))} <b class="drawer__no" data-ref="drawerNo">00</b></span>
          <span class="drawer__file-slash" aria-hidden="true">·</span>
          <span class="drawer__path" data-ref="drawerPath">全景</span>
        </div>
        <button type="button" class="drawer__close" data-action="close-panel" data-ref="drawerClose" aria-label="${esc(tr("合上档案，回到全景", "Close file and return to overview"))}">
          <span>${esc(tr("合上", "Close"))}</span>${icon("close")}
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
        <span class="lightbox__kicker">${esc(content.brand.name)} · ${esc(tr("社群入口", "Community"))}</span>
        <button type="button" class="lightbox__close" data-action="lightbox-close" data-ref="lightboxClose" aria-label="${esc(tr("合上二维码", "Close QR code"))}">
          <span>${esc(tr("合上", "Close"))}</span>${icon("close")}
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
