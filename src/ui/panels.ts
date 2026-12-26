/**
 * Drawer content renderers. Every fact, link and label of substance comes from
 * siteContent; only structural labels (section heads, “合上档案”, etc.) live here.
 */
import { siteContent } from "../data/site";
import type { Project, SiteContent, ZoneId, ZoneMeta } from "../data/types";
import { icon } from "./icons";
import { assetUrl, cnCount, esc, linkAttrs, pad2, paragraphs } from "./html";
import type { LaunchMode } from "../scene/types";

export type PanelZone = Exclude<ZoneId, "overview">;

export interface PanelRenderOptions {
  launchCount: number;
  /** True only when the 3D workshop is ready and can actually launch a ball. */
  launchReady: boolean;
  /** Currently selected launch mode (上旋 / 下旋 / 直球). */
  launchMode: LaunchMode;
}

const LAUNCH_MODE_META: Record<LaunchMode, { zh: string; en: string }> = {
  topspin: { zh: "上旋", en: "TOPSPIN" },
  backspin: { zh: "下旋", en: "BACKSPIN" },
  flat: { zh: "直球", en: "FLAT" },
};

const content: SiteContent = siteContent;

export function zoneMeta(id: ZoneId): ZoneMeta {
  return (
    content.zones.find((zone) => zone.id === id) ?? {
      id,
      index: "00",
      label: "全景",
      short: "全景",
      kicker: "",
      description: "",
    }
  );
}

export function releasedProjects(): Project[] {
  return content.projects.filter((project) => project.kind === "released");
}

export function wipProjects(): Project[] {
  return content.projects.filter((project) => project.kind === "wip");
}

/** The project that lives on the right-hand test bench (001 by default). */
export function launcherProject(): Project | undefined {
  const released = releasedProjects();
  return (
    released.find((project) => project.featured) ??
    released.find((project) => project.id === "pingpong") ??
    released[0]
  );
}

export function projectById(id: string | null | undefined): Project | undefined {
  if (!id) return undefined;
  return content.projects.find((project) => project.id === id);
}

/* --------------------------------------------------------------------------
   Small shared pieces
   -------------------------------------------------------------------------- */

function kicker(no: string, eyebrow: string): string {
  return `<p class="p-kicker"><span class="p-kicker__no">${esc(no)}</span><span class="p-kicker__rule" aria-hidden="true"></span><span>${esc(eyebrow)}</span></p>`;
}

function secHead(no: string, title: string, en: string, count?: string): string {
  return `<div class="sec-head">
    <span class="sec-head__no">${esc(no)}</span>
    <h3 class="sec-head__title">${esc(title)}</h3>
    <span class="sec-head__en">${esc(en)}</span>
    <span class="sec-head__line" aria-hidden="true"></span>
    ${count ? `<span class="sec-head__count">${esc(count)}</span>` : ""}
  </div>`;
}

function tagsHtml(tags: string[] | undefined): string {
  if (!tags?.length) return "";
  return `<ul class="tags" aria-label="标签">${tags
    .map((tag) => `<li class="tag">${esc(tag)}</li>`)
    .join("")}</ul>`;
}

/** Optional real photo for a project (e.g. the locator V1.0 board). */
function coverHtml(project: Project, kind: "card" | "detail"): string {
  if (!project.cover) return "";
  const alt = project.coverAlt ?? `${project.title} 实物`;
  return `<figure class="${kind === "card" ? "proj__cover" : "detail-cover"}">
    <img src="${esc(assetUrl(project.cover))}" alt="${esc(alt)}" width="825" height="574" loading="lazy" decoding="async">
    <figcaption><span>${esc(project.index)} · 实物记录 / FIG. 01</span><span>${esc(project.year)}</span></figcaption>
  </figure>`;
}

function pEnd(zone: ZoneMeta): string {
  return `<div class="p-end">
    <span class="p-end__mark">${esc(content.brand.english)} · ${esc(content.brand.name)}</span>
    <span class="p-end__rule" aria-hidden="true"></span>
    <button type="button" class="p-end__close" data-action="close-panel">合上档案，回工房 ${icon("arrowRight")}</button>
  </div>`;
}

function pageHead(zone: ZoneMeta, eyebrow: string, title: string, lead: string): string {
  return `<header class="p-head">
    ${kicker(zone.index, eyebrow)}
    <h2 class="p-title" id="drawer-title">${esc(title)}</h2>
    ${lead ? `<p class="p-lead">${esc(lead)}</p>` : ""}
  </header>`;
}

/* --------------------------------------------------------------------------
   01 / workbench — about the workshop
   -------------------------------------------------------------------------- */

function renderWorkbench(zone: ZoneMeta): string {
  const about = content.about;
  const caps = about.capabilities ?? [];
  const principles = about.principles ?? [];
  const directions = about.directions ?? [];
  const stats = content.stats ?? [];

  return `
    ${pageHead(zone, about.eyebrow, about.title, about.lead)}

    <figure class="about-brand">
      <span class="about-brand__logo"><img src="${esc(assetUrl("assets/img/logo-mark-192.webp"))}" alt="DIY机器人工房标识" width="72" height="72" loading="lazy"></span>
      <figcaption>
        <span class="about-brand__kicker">工房标识 / WORKSHOP MARK</span>
        <span class="about-brand__name">DIY 机器人工房</span>
        <span class="about-brand__en">全平台统一的 LOGO · BUILD · CODE · SHARE</span>
      </figcaption>
    </figure>

    <figure class="pullquote">
      <blockquote class="pullquote__text"><span class="pullquote__mark" aria-hidden="true">“</span>${esc(about.statement)}</blockquote>
      <figcaption class="pullquote__by">工房手记 · WORKSHOP NOTE</figcaption>
    </figure>

    <div class="prose prose--lead">
      ${about.paragraphs
        .map((text, i) => {
          // The drop cap is the whole "DIY", not just the "D" (user feedback).
          if (i === 0 && text.startsWith("DIY")) {
            return `<p><span class="dropcap">DIY</span>${esc(text.slice(3))}</p>`;
          }
          return `<p>${esc(text)}</p>`;
        })
        .join("")}
    </div>

    <section class="sec" aria-label="工房概况">
      ${secHead("01", "工房概况", "AT A GLANCE")}
      <dl class="stats">
        ${stats
          .map(
            (stat) => `<div class="stat${stat.value.length > 3 ? " stat--word" : ""}">
              <dt class="stat__label">${esc(stat.label)}</dt>
              <dd class="stat__value">${esc(stat.value)}</dd>
            </div>`,
          )
          .join("")}
      </dl>
      ${about.statusNote ? `<p class="status-note"><span class="status-note__dot" aria-hidden="true"></span>${esc(about.statusNote)}</p>` : ""}
    </section>

    ${
      caps.length
        ? `<section class="sec" aria-label="工房能做的事">
      ${secHead("02", `${cnCount(caps.length)}条能力`, "CAPABILITIES", pad2(caps.length))}
      <ol class="caps">
        ${caps
          .map(
            (cap) => `<li class="cap">
              <div class="cap__aside">
                <span class="cap__index">${esc(cap.index)}</span>
                <span class="cap__code">${esc(cap.code)}</span>
              </div>
              <div class="cap__body">
                <h4 class="cap__title">${esc(cap.title)}</h4>
                <p class="cap__desc">${esc(cap.description)}</p>
              </div>
            </li>`,
          )
          .join("")}
      </ol>
    </section>`
        : ""
    }

    ${
      principles.length
        ? `<section class="sec" aria-label="工房的原则">
      ${secHead("03", `${cnCount(principles.length)}条原则`, "PRINCIPLES", pad2(principles.length))}
      <ol class="principles">
        ${principles
          .map(
            (item) => `<li class="principle">
              <span class="principle__no">${esc(item.index)}</span>
              <div class="principle__body">
                <h4 class="principle__title">${esc(item.title)}</h4>
                <p class="principle__desc">${esc(item.description)}</p>
              </div>
            </li>`,
          )
          .join("")}
      </ol>
    </section>`
        : ""
    }

    ${
      directions.length
        ? `<section class="sec" aria-label="最近在做的事">
      ${secHead("04", `在做${cnCount(directions.length)}件事`, "NOW / IN THE WORKSHOP", pad2(directions.length))}
      <ol class="directions">
        ${directions
          .map(
            (item) => `<li class="direction">
              <span class="direction__no">${esc(item.index)}</span>
              <div class="direction__body">
                <h4 class="direction__title">${esc(item.title)}</h4>
                <p class="direction__desc">${esc(item.description)}</p>
              </div>
            </li>`,
          )
          .join("")}
      </ol>
    </section>`
        : ""
    }

    <div class="cta-row">
      <button type="button" class="btn btn--ink" data-action="nav" data-zone="archive">
        <span class="btn__no">02</span><span>翻作品档案</span>${icon("arrowRight")}
      </button>
      <button type="button" class="btn btn--outline" data-action="nav" data-zone="contact">
        <span class="btn__no">05</span><span>来封信</span>${icon("arrowRight")}
      </button>
    </div>

    ${pEnd(zone)}
  `;
}

/* --------------------------------------------------------------------------
   02 / archive — project index + wip list
   -------------------------------------------------------------------------- */

function renderProjectCard(project: Project): string {
  const demo = project.links?.find((link) => link.primary) ?? project.links?.[0];
  return `<article class="proj" aria-labelledby="proj-${esc(project.id)}">
    <div class="proj__top">
      <span class="proj__no">${esc(project.index)}</span>
      <div class="proj__topmeta">
        <span class="proj__year">${esc(project.year)}</span>
        <span class="chip chip--status">${esc(project.status)}</span>
      </div>
    </div>
    ${coverHtml(project, "card")}
    <p class="proj__cat">${esc(project.category)}</p>
    <h3 class="proj__title" id="proj-${esc(project.id)}">${esc(project.title)}</h3>
    <p class="proj__summary">${esc(project.summary)}</p>
    ${tagsHtml(project.tags)}
    <div class="proj__foot">
      <button type="button" class="btn btn--ink btn--sm" data-action="open-project" data-project="${esc(project.id)}">
        <span>翻阅完整档案</span>${icon("arrowRight")}
      </button>
      ${
        demo
          ? `<a class="mini-link"${linkAttrs(demo.href, demo.external)}>${icon("external")}<span>${esc(demo.label)}</span></a>`
          : ""
      }
    </div>
  </article>`;
}

function renderArchive(zone: ZoneMeta): string {
  const released = releasedProjects();
  const wip = wipProjects();

  return `
    ${pageHead(zone, zone.kicker, zone.label, zone.description)}

    <section class="sec sec--first" aria-labelledby="sec-released">
      ${secHead("01", "已发布", "RELEASED", pad2(released.length))}
      <div class="proj-list" id="sec-released">
        ${released.length ? released.map(renderProjectCard).join("") : `<p class="empty-note">第一份档案还在整理，很快贴上来。</p>`}
      </div>
    </section>

    ${
      wip.length
        ? `<section class="sec" aria-labelledby="sec-wip">
      ${secHead("02", "在研", "IN PROGRESS", pad2(wip.length))}
      <ol class="wip-list" id="sec-wip">
        ${wip
          .map(
            (project) => `<li class="wip">
              <div class="wip__rail">
                <span class="wip__no">${esc(project.index)}</span>
                <span class="wip__year">${esc(project.year)}</span>
              </div>
              <div class="wip__body">
                <div class="wip__meta">
                  <span class="chip chip--wip">${esc(project.status)}</span>
                  <span class="wip__cat">${esc(project.category)}</span>
                </div>
                <h4 class="wip__title">${esc(project.title)}</h4>
                <p class="wip__desc">${esc(project.summary)}</p>
                ${tagsHtml(project.tags)}
              </div>
            </li>`,
          )
          .join("")}
      </ol>
    </section>`
        : ""
    }

    <div class="archive-foot">
      <span class="stamp stamp--archive" aria-hidden="true"><span>持续</span><span>归档</span></span>
      <p class="archive-foot__note">项目会陆续归档，这里只改一个数据文件。<br><span>NEW PROJECTS GET FILED HERE AS THEY GROW UP.</span></p>
    </div>

    ${pEnd(zone)}
  `;
}

/* --------------------------------------------------------------------------
   001 detail (opened from archive, or straight from the 03 / launcher zone)
   -------------------------------------------------------------------------- */

function renderProjectDetail(project: Project, origin: "archive" | "launcher", options: PanelRenderOptions): string {
  const zone = zoneMeta(origin === "launcher" ? "launcher" : "archive");
  const isLauncherProject = launcherProject()?.id === project.id;
  const links = project.links ?? [];
  const primary = links.find((link) => link.primary) ?? links.find((link) => link.external);
  const secondary = links.filter((link) => link !== primary);
  const specs = project.specs ?? [];

  const primaryIsBilibili = !!primary && /bilibili\.com/i.test(primary.href);
  const launchCount = Math.max(0, options.launchCount || 0);
  const launchMode = options.launchMode ?? "flat";

  // The live launch panel sits right below the summary/tags so it is visible
  // without scrolling on a 1440×900 screen (both from the 03 zone and archive).
  const launchBlock = isLauncherProject
    ? `<section class="launch" aria-label="试发一球">
      <div class="launch__head">
        <span class="launch__lamp" aria-hidden="true"></span>
        <span class="launch__kicker">试验台 · LAUNCH TEST</span>
        <span class="launch__count" data-launch-count aria-live="polite">已发 ${launchCount} 球</span>
      </div>
      <p class="launch__text">${esc(project.stationNote ?? "右前试验台上还摆着 001 号原型。按一下按钮，让它真的发一个球。")}</p>
      <div class="launch__modes" role="group" aria-label="发球模式">
        <span class="launch__modes-label">模式</span>
        ${(["topspin", "flat", "backspin"] as const)
          .map(
            (m) => `<button type="button" class="launch__mode${m === launchMode ? " is-active" : ""}" data-action="launch-mode" data-mode="${m}" aria-pressed="${m === launchMode}">
              <span class="launch__mode-zh">${LAUNCH_MODE_META[m].zh}</span><span class="launch__mode-en">${LAUNCH_MODE_META[m].en}</span>
            </button>`,
          )
          .join("")}
      </div>
      <div class="launch__row">
        <button type="button" class="btn btn--orange launch__btn" data-action="launch"${options.launchReady ? "" : " disabled"}>
          ${icon("ball")}<span>试发一球</span>${icon("arrowRight")}
        </button>
        <span class="launch__hint">${options.launchReady ? `LIVE · ${LAUNCH_MODE_META[launchMode].zh} · 从场景里的原型发出` : "3D 没点亮，发球机暂时罢工"}</span>
      </div>
    </section>`
    : project.stationNote
      ? `<aside class="callout callout--station">
      <span class="callout__label">${icon("pin")} 现场 / IN THE ROOM</span>
      <p>${esc(project.stationNote)}</p>
    </aside>`
      : "";

  return `
    <button type="button" class="back-link" data-action="back-to-archive">
      ${icon("arrowLeft")}<span>返回作品档案</span>
    </button>

    <header class="p-head p-head--detail">
      ${kicker(zone.index, zone.kicker)}
      <div class="detail-meta">
        <span class="detail-no">${esc(project.index)}</span>
        <div class="detail-meta__list">
          <span class="detail-meta__year">${esc(project.year)}</span>
          <span class="detail-meta__cat">${esc(project.category)}</span>
          <span class="chip chip--status">${esc(project.status)}</span>
        </div>
      </div>
      <h2 class="p-title" id="drawer-title">${esc(project.title)}</h2>
      <p class="p-lead">${esc(project.summary)}</p>
      ${tagsHtml(project.tags)}
    </header>

    ${launchBlock}
    ${coverHtml(project, "detail")}

    <section class="sec" aria-label="项目说明">
      ${secHead("01", "项目说明", "ABOUT THE BUILD")}
      <div class="prose">${paragraphs(project.description)}</div>
    </section>

    ${
      specs.length
        ? `<section class="sec" aria-label="技术参数">
      ${secHead("02", "技术参数", "SPECS")}
      <dl class="specs">
        ${specs
          .map(
            (spec) => `<div class="specs__row">
              <dt class="specs__label">${esc(spec.label)}</dt>
              <dd class="specs__value">${esc(spec.value)}</dd>
            </div>`,
          )
          .join("")}
      </dl>
    </section>`
        : ""
    }

    ${
      project.note
        ? `<aside class="callout callout--note">
      <span class="callout__label">注记 / NOTE</span>
      <p>${esc(project.note)}</p>
    </aside>`
        : ""
    }

    ${
      links.length
        ? `<section class="sec detail-links" aria-label="演示与记录">
      ${secHead("03", "演示与记录", "WATCH & READ")}
      ${
        primary
          ? `<a class="btn btn--ink btn--link"${linkAttrs(primary.href, primary.external)}>
              <span class="btn__stack">
                <span class="btn__eyebrow">${primaryIsBilibili ? "去 B 站看演示" : "演示 / DEMO"}</span>
                <span class="btn__label">${esc(primary.label)}</span>
              </span>
              ${icon("arrowUpRight")}
            </a>`
          : ""
      }
      ${
        secondary.length
          ? `<ul class="link-list">
              ${secondary
                .map(
                  (link) => `<li><a class="link-row"${linkAttrs(link.href, link.external)}>
                    <span>${esc(link.label)}</span>${icon("arrowUpRight")}
                  </a></li>`,
                )
                .join("")}
            </ul>`
          : ""
      }
    </section>`
        : ""
    }

    <div class="detail-actions">
      <button type="button" class="btn btn--outline btn--block" data-action="back-to-archive">
        ${icon("arrowLeft")}<span>返回作品档案</span>
      </button>
    </div>

    <div class="detail-sign">
      <span class="stamp stamp--detail" aria-hidden="true">
        <span class="stamp__top">工房存档</span>
        <span class="stamp__big">${esc(project.index)}</span>
      </span>
      <span class="detail-sign__rule" aria-hidden="true"></span>
    </div>

    ${pEnd(zone)}
  `;
}

/* --------------------------------------------------------------------------
   04 / resources — docs, shop, platforms
   -------------------------------------------------------------------------- */

function renderResources(zone: ZoneMeta): string {
  const res = content.resources;
  const channels = content.channels;
  // The Taobao pack already has its own card above; keep the platform list to
  // places where updates are published (B站 / 小红书 / 抖音 / CSDN).
  const platforms = (channels.platforms ?? []).filter((platform) => platform.id !== "taobao");

  return `
    ${pageHead(zone, res.eyebrow, res.title, res.lead)}

    <div class="res-list">
      ${(res.items ?? [])
        .map(
          (item, index) => `<article class="res-card res-card--${item.tone}">
            <div class="res-card__head">
              <span class="res-card__kicker">${esc(item.kicker)}</span>
              <span class="res-card__no">R/${pad2(index + 1)}</span>
            </div>
            <h3 class="res-card__title">${esc(item.title)}</h3>
            <p class="res-card__desc">${esc(item.description)}</p>
            <div class="res-card__foot">
              <a class="res-card__cta"${linkAttrs(item.href, true)}>
                <span>${esc(item.cta)}</span>${icon("arrowUpRight")}
              </a>
              ${item.meta ? `<span class="res-card__meta">${esc(item.meta)}</span>` : ""}
            </div>
          </article>`,
        )
        .join("")}
    </div>

    <section class="sec" aria-labelledby="sec-channels">
      <div class="block-head">
        <p class="p-kicker"><span class="p-kicker__rule" aria-hidden="true"></span><span>${esc(channels.eyebrow)}</span></p>
        <h3 class="block-title" id="sec-channels">${esc(channels.title)}</h3>
        <p class="block-lead">${esc(channels.lead)}</p>
      </div>
      <ul class="platforms">
        ${platforms
          .map(
            (platform) => `<li class="platform-item">
              <a class="platform"${linkAttrs(platform.href, true)}>
                <span class="platform__main">
                  <span class="platform__line">
                    <span class="platform__name">${esc(platform.name)}</span>
                    <span class="platform__tag">${esc(platform.tag)}</span>
                  </span>
                  <span class="platform__desc">${esc(platform.description)}</span>
                </span>
                <span class="platform__go" aria-hidden="true">${icon("arrowUpRight")}</span>
              </a>
            </li>`,
          )
          .join("")}
      </ul>
      <p class="fineprint"><span aria-hidden="true">※</span> 资料会持续补；想到什么，就往这面墙上再钉一张。</p>
    </section>

    ${pEnd(zone)}
  `;
}

/* --------------------------------------------------------------------------
   05 / contact — email, community QR, future plan, footer / legal
   -------------------------------------------------------------------------- */

function legalRow(): string {
  const legal = content.footer.legal;
  if (!legal) return "";
  const icp = legal.icp?.trim();
  const police = legal.police?.trim();
  if (!icp && !police) return "";

  const icpMarkup = icp
    ? legal.icpHref
      ? `<a href="${esc(legal.icpHref)}" target="_blank" rel="noopener noreferrer">${esc(icp)}</a>`
      : `<span>${esc(icp)}</span>`
    : "";
  const policeIcon = legal.policeIcon
    ? `<img class="legal__icon" src="${esc(assetUrl(legal.policeIcon))}" alt="" width="14" height="14" loading="lazy" onerror="this.style.display='none'">`
    : "";
  const policeMarkup = police
    ? legal.policeHref
      ? `<a href="${esc(legal.policeHref)}" target="_blank" rel="noopener noreferrer">${policeIcon}${esc(police)}</a>`
      : `<span>${policeIcon}${esc(police)}</span>`
    : "";

  return `<div class="site-foot__legal">${icpMarkup}${policeMarkup}</div>`;
}

function renderContact(zone: ZoneMeta): string {
  const contact = content.contact;
  const channels = content.channels;
  const community = channels.community;
  const footer = content.footer;
  const [localPart, domainPart] = contact.email.split("@");

  return `
    ${pageHead(zone, contact.eyebrow, contact.title, contact.lead)}

    <section class="email-block" aria-labelledby="email-label">
      <div class="email-block__head">
        <span class="email-block__label" id="email-label">${esc(contact.emailLabel)} <span class="email-block__en">/ EMAIL</span></span>
        <span class="email-block__hint">一键复制，或者直接写信。</span>
      </div>
      <a class="email" href="mailto:${esc(contact.email)}" aria-label="发邮件到 ${esc(contact.email)}">
        <span>${esc(localPart)}</span><span class="email__at">@</span><span>${esc(domainPart ?? "")}</span>
      </a>
      <div class="email-actions">
        <button type="button" class="btn btn--ink btn--sm copy-btn" data-action="copy-email">
          <span data-copy-label>${esc(contact.copyLabel)}</span>
          <span class="copy-btn__icon" data-copy-icon>${icon("copy")}</span>
        </button>
        <a class="btn btn--outline btn--sm" href="mailto:${esc(contact.email)}">
          <span>写封信</span>${icon("arrowRight")}
        </a>
      </div>
      <p class="copy-status" data-copy-status role="status" aria-live="polite"></p>
    </section>

    <section class="sec" aria-labelledby="sec-future">
      ${secHead("01", "接下来", "NEXT ON THE BENCH")}
      <p class="future" id="sec-future">${esc(contact.futurePlan)}</p>
    </section>

    <section class="sec community" aria-labelledby="sec-community">
      ${secHead("02", "社群", "COMMUNITY")}
      <div class="community__grid">
        <div class="community__text">
          <p class="p-kicker p-kicker--plain">${esc(community.kicker)}</p>
          <h3 class="block-title" id="sec-community">${esc(community.title)}</h3>
          <p class="block-lead">${esc(community.description)}</p>
          <div class="counts" aria-label="社群数量">
            <span class="count"><b>${pad2(community.counts?.qq ?? 0)}</b><span>个 QQ 群</span></span>
            <span class="count"><b>${pad2(community.counts?.wechat ?? 0)}</b><span>个微信群</span></span>
          </div>
        </div>
        <div class="qr-wrap">
          <button type="button" class="qr" data-action="qr-open" aria-label="放大查看：${esc(community.qrAlt)}">
            <img class="qr__img" src="${esc(assetUrl(community.qrImage))}" alt="${esc(community.qrAlt)}" width="500" height="500" loading="lazy">
            <span class="qr__expand">${icon("expand")}<span>放大</span></span>
          </button>
          <p class="qr__hint">${esc(community.hint)}</p>
        </div>
      </div>
    </section>

    <section class="sec contact-elsewhere" aria-labelledby="sec-elsewhere">
      ${secHead("03", "在别处", "ELSEWHERE")}
      <ul class="mini-links" id="sec-elsewhere">
        ${(channels.platforms ?? [])
          .map(
            (platform) => `<li><a class="mini-link mini-link--row"${linkAttrs(platform.href, true)}>
              <span class="mini-link__name">${esc(platform.name)}</span>
              <span class="mini-link__tag">${esc(platform.tag)}</span>
              ${icon("arrowUpRight")}
            </a></li>`,
          )
          .join("")}
      </ul>
    </section>

    <footer class="site-foot">
      <div class="site-foot__top">
        <p class="site-foot__tagline">${esc(footer.tagline)}</p>
        <button type="button" class="foot-top" data-action="close-panel">${icon("overview")}<span>回工房全景</span></button>
      </div>
      <div class="site-foot__meta">
        <span>${esc(footer.copyright)}</span>
        <span class="site-foot__dots" aria-hidden="true">·</span>
        <span>${esc(footer.builtWith)}</span>
        <span class="site-foot__dots" aria-hidden="true">·</span>
        <span>${esc(content.brand.english)}</span>
      </div>
      ${legalRow()}
    </footer>
  `;
}

/* --------------------------------------------------------------------------
   Entry points
   -------------------------------------------------------------------------- */

export function renderZonePanel(zone: PanelZone, options: PanelRenderOptions): string {
  const meta = zoneMeta(zone);
  switch (zone) {
    case "workbench":
      return renderWorkbench(meta);
    case "archive":
      return renderArchive(meta);
    case "resources":
      return renderResources(meta);
    case "contact":
      return renderContact(meta);
    case "launcher": {
      const project = launcherProject();
      return project ? renderProjectDetail(project, "launcher", options) : renderArchive(meta);
    }
    default:
      return "";
  }
}

export function renderProjectPanel(
  project: Project,
  origin: "archive" | "launcher",
  options: PanelRenderOptions,
): string {
  return renderProjectDetail(project, origin, options);
}
