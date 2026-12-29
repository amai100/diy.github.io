import { env } from "./config.mjs";
import { normalizeLang, kindLabels } from "./portal-text.mjs";
import { portalCopyFor } from "./site-content.mjs";
import { estimateReadingMinutes, makeExcerpt, renderMarkdown } from "./markdown.mjs";
import { assetVersion } from "./asset-version.mjs";

export function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function jsonForScript(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c").replaceAll("--", "\\u002d\\u002d");
}

export function localizedPath(lang, basePath) {
  const clean = basePath.startsWith("/") ? basePath : `/${basePath}`;
  if (clean === "/") return lang === "en" ? "/?lang=en" : "/";
  return lang === "en" ? `/en${clean}` : clean;
}

export function formatDate(iso, lang) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "zh-CN", {
    year: "numeric",
    month: lang === "en" ? "short" : "long",
    day: "numeric",
    timeZone: env.timezone,
  }).format(date);
}

export function resolveArticle(article, lang) {
  const isEn = lang === "en";
  const zhTitle = (article.title_zh || "").trim();
  const enTitle = (article.title_en || "").trim();
  const zhBody = (article.body_zh || "").trim();
  const enBody = (article.body_en || "").trim();
  const zhExcerpt = (article.excerpt_zh || "").trim();
  const enExcerpt = (article.excerpt_en || "").trim();

  const title = (isEn ? enTitle || zhTitle : zhTitle || enTitle) || "未命名";
  const body = (isEn ? enBody || zhBody : zhBody || enBody) || "";
  const bodyLang = isEn && enBody ? "en" : "zh";
  const excerpt = (isEn ? enExcerpt || zhExcerpt : zhExcerpt || enExcerpt) || makeExcerpt(body);
  const titleFallback = isEn ? !enTitle && Boolean(zhTitle) : !zhTitle && Boolean(enTitle);
  const bodyFallback = isEn ? !enBody && Boolean(zhBody) : !zhBody && Boolean(enBody);
  const excerptFallback = isEn ? !enExcerpt && Boolean(zhExcerpt) : !zhExcerpt && Boolean(enExcerpt);

  return {
    article,
    title,
    body,
    bodyLang,
    excerpt,
    titleFallback,
    bodyFallback,
    excerptFallback,
    fallback: titleFallback || bodyFallback || excerptFallback,
    readMinutes: estimateReadingMinutes(body, bodyLang),
  };
}

function langSwitch(lang, basePath, copy) {
  const zhHref = localizedPath("zh", basePath);
  const enHref = localizedPath("en", basePath);
  return `<div class="lang-switch" role="group" aria-label="${esc(lang === "zh" ? "语言选择" : "Language")}">
    ${
      lang === "zh"
        ? `<span class="lang-switch__item is-active" aria-current="true">${esc(copy.langZh)}</span>`
        : `<a class="lang-switch__item" href="${esc(zhHref)}" hreflang="zh-CN" lang="zh-CN" aria-label="${esc(copy.langSwitchToZh)}">${esc(copy.langZh)}</a>`
    }
    ${
      lang === "en"
        ? `<span class="lang-switch__item is-active" aria-current="true">${esc(copy.langEn)}</span>`
        : `<a class="lang-switch__item" href="${esc(enHref)}" hreflang="en" lang="en" aria-label="${esc(copy.langSwitchToEn)}">${esc(copy.langEn)}</a>`
    }
  </div>`;
}

function siteHeader(lang, basePath, active, copy) {
  const home = localizedPath(lang, "/");
  const links = [
    { key: "workbench", href: `${home}#workbench`, label: copy.navWorkbench || copy.navHome },
    { key: "archive", href: `${home}#archive`, label: copy.navArchive || "作品" },
    { key: "launcher", href: `${home}#launcher`, label: copy.navLauncher || "发球机" },
    { key: "resources", href: `${home}#resources`, label: copy.navResources || "资料" },
    { key: "contactZone", href: `${home}#contact`, label: copy.navContactZone || "联络" },
    { key: "journal", href: localizedPath(lang, "/articles"), label: copy.navJournal },
    { key: "contact", href: localizedPath(lang, "/contact"), label: copy.navContact },
  ];
  const nav = links
    .map(
      (link) =>
        `<a class="site-nav__link${link.key === active ? " is-active" : ""}" href="${esc(link.href)}"${
          link.key === active ? ' aria-current="page"' : ""
        }>${esc(link.label)}</a>`,
    )
    .join("");

  return `<a class="skip-link" href="#main">${esc(copy.skipToContent)}</a>
  <header class="site-header" data-site-header>
    <div class="site-header__inner portal-container">
      <a class="site-brand" href="${esc(home)}" aria-label="${esc(copy.siteName)} · ${esc(copy.navHome)}">
        <img class="site-brand__logo" src="/assets/img/logo-mark-192.webp" alt="" width="46" height="46" decoding="async">
        <span class="site-brand__text">
          <span class="site-brand__name">${esc(copy.siteName)}</span>
        </span>
      </a>
      <nav class="site-nav" id="site-nav" aria-label="${esc(copy.navLabel)}">${nav}</nav>
      <div class="site-header__actions">
        <button class="site-sound-btn" type="button" data-sound-toggle aria-pressed="true" aria-label="${lang === "en" ? "Mute ambient sound" : "关闭环境声音"}">
          <span data-sound-icon><svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.5 7.8h2.8L10 4.6v10.8L6.3 12.2H3.5z"/><path d="M12.8 7.2a4 4 0 010 5.6"/><path d="M15 5.1a7.2 7.2 0 010 9.8"/></svg></span>
          <span class="site-sound-btn__text" data-sound-label>${lang === "en" ? "Sound: on" : "声音：开"}</span>
        </button>
        ${langSwitch(lang, basePath, copy)}
        <button class="site-nav-toggle" type="button" data-nav-toggle aria-controls="site-nav" aria-expanded="false" aria-label="${esc(copy.menuLabel)}">
          <svg class="icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 6.5h14"/><path d="M3 13h9"/></svg>
          <span>${lang === "en" ? "Menu" : "目录"}</span>
        </button>
      </div>
    </div>
  </header>`;
}

function siteFooter(lang, copy) {
  const legal = copy.legal || {};
  const legalParts = [];
  if (legal.icp) {
    legalParts.push(
      `<a href="${esc(legal.icpHref || "https://beian.miit.gov.cn/")}" target="_blank" rel="noopener noreferrer">${esc(legal.icp)}</a>`,
    );
  }
  if (legal.police) {
    legalParts.push(
      `<a href="${esc(legal.policeHref || "https://www.beian.gov.cn/")}" target="_blank" rel="noopener noreferrer">${esc(legal.police)}</a>`,
    );
  }
  const legalLine = legalParts.length
    ? legalParts.join('<span aria-hidden="true"> · </span>')
    : esc(lang === "en" ? "Local preview · works on your domain" : "本地预览 · 可部署到自己的域名");
  return `<footer class="site-footer">
    <div class="site-footer__inner portal-container">
      <a class="site-brand site-brand--footer" href="${esc(localizedPath(lang, "/"))}">
        <img class="site-brand__logo" src="/assets/img/logo-mark-192.webp" alt="" width="32" height="32" loading="lazy">
        <span class="site-brand__text">
          <span class="site-brand__name">${esc(copy.siteName)}</span>
        </span>
      </a>
      <div class="site-footer__cols">
        <div class="site-footer__col">
          <a href="${esc(localizedPath(lang, "/"))}">${esc(copy.footerHome)}</a>
          <a href="${esc(localizedPath(lang, "/articles"))}">${esc(copy.footerJournal)}</a>
          <a href="${esc(localizedPath(lang, "/contact"))}">${esc(copy.footerContact)}</a>
        </div>
        <div class="site-footer__col">
          <a href="mailto:${esc(env.contactEmail)}">${esc(env.contactEmail)}</a>
        </div>
      </div>
    </div>
    <div class="site-footer__bottom portal-container">
      <span>${esc(copy.footerCopyright)}</span>
      ${copy.footerBuilt ? `<span class="site-footer__dots" aria-hidden="true">·</span><span>${esc(copy.footerBuilt)}</span>` : ""}
      <span class="site-footer__legal">${legalLine}</span>
    </div>
  </footer>`;
}

function lightboxMarkup(lang, copy) {
  return `<div class="lightbox" data-lightbox hidden role="dialog" aria-modal="true" aria-label="${esc(copy.lightboxLabel)}">
    <button class="lightbox__backdrop" type="button" data-lightbox-close tabindex="-1" aria-hidden="true"></button>
    <figure class="lightbox__figure">
      <button class="lightbox__close" type="button" data-lightbox-close aria-label="${esc(copy.lightboxClose)}">×</button>
      <img data-lightbox-img alt="">
      <figcaption data-lightbox-caption></figcaption>
    </figure>
  </div>`;
}

function layout({
  lang,
  basePath,
  active = "",
  title,
  description,
  bodyClass = "",
  content,
  pageData = {},
  image,
  imageAlt,
  ogType = "website",
  noindex = false,
}) {
  const copy = portalCopyFor(lang);
  const zhUrl = `${env.siteUrl}${localizedPath("zh", basePath)}`;
  const enUrl = `${env.siteUrl}${localizedPath("en", basePath)}`;
  const canonicalUrl = `${env.siteUrl}${localizedPath(lang, basePath)}`;
  const ogImage = image
    ? image.startsWith("http")
      ? image
      : `${env.siteUrl}${image}`
    : `${env.siteUrl}/assets/img/og-cover.jpg`;
  const page = {
    lang,
    ...pageData,
  };

  return `<!doctype html>
<html lang="${esc(copy.htmlLang)}">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="theme-color" content="#17130f">
    <meta name="robots" content="${noindex ? "noindex,nofollow" : "index,follow"}">
    <link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32.png">
    <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
    <link rel="canonical" href="${esc(canonicalUrl)}">
    <link rel="alternate" hreflang="zh-CN" href="${esc(zhUrl)}">
    <link rel="alternate" hreflang="en" href="${esc(enUrl)}">
    <link rel="alternate" hreflang="x-default" href="${esc(zhUrl)}">
    <meta property="og:type" content="${esc(ogType)}">
    <meta property="og:site_name" content="${esc(copy.siteName)}">
    <meta property="og:locale" content="${lang === "en" ? "en_US" : "zh_CN"}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${esc(canonicalUrl)}">
    <meta property="og:image" content="${esc(ogImage)}">
    <meta property="og:image:alt" content="${esc(imageAlt || description)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${esc(ogImage)}">
    <link rel="stylesheet" href="/portal/content.css?v=${assetVersion}">
    <link rel="stylesheet" href="/portal/site.css?v=${assetVersion}">
  </head>
  <body class="portal-body ${esc(bodyClass)}">
    ${siteHeader(lang, basePath, active, copy)}
    ${content}
    ${siteFooter(lang, copy)}
    ${lightboxMarkup(lang, copy)}
    <div class="toast" data-toast role="status" aria-live="polite"></div>
    <script id="page-data" type="application/json">${jsonForScript(page)}</script>
    <script src="/portal/sound.js?v=${assetVersion}" defer></script>
    <script src="/portal/site.js?v=${assetVersion}" defer></script>
  </body>
</html>`;
}

function articleListHref(lang, { q = "", collection = "", page = 1 } = {}) {
  const base = localizedPath(lang, "/articles");
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (collection) params.set("collection", collection);
  if (page && page > 1) params.set("page", String(page));
  const queryString = params.toString();
  return queryString ? `${base}?${queryString}` : base;
}

function noteCard(resolved, lang, copy, featured = false) {
  const { article } = resolved;
  const href = localizedPath(lang, `/articles/${article.slug}`);
  const date = formatDate(article.published_at || article.updated_at, lang);
  const cover = article.cover
    ? `<a class="note-card__cover" href="${esc(href)}" tabindex="-1" aria-hidden="true">
        <img src="${esc(article.cover)}" alt="${esc(resolved.title)}" loading="lazy" decoding="async">
      </a>`
    : "";
  const tags = (article.tags || [])
    .slice(0, 3)
    .map((tag) => `<span class="tag">${esc(tag)}</span>`)
    .join("");
  const autoTranslated = Boolean(article.__auto?.translated);
  const fallbackBadge = autoTranslated
    ? copy.journalAutoBadge
    : resolved.fallback
      ? lang === "en"
        ? copy.journalFallbackBadge
        : copy.journalFallbackZhBadge
      : "";
  return `<article class="note-card${featured ? " note-card--featured" : ""}${article.cover ? "" : " note-card--no-cover"}">
    ${cover}
    <div class="note-card__body">
      <div class="note-card__meta">
        ${featured ? `<span class="note-card__kicker">${esc(copy.journalFeatureLabel)}</span>` : ""}
        <time datetime="${esc(article.published_at || article.updated_at)}">${esc(date)}</time>
        <span class="note-card__dot" aria-hidden="true">·</span>
        <span>${esc(copy.readMinutes(resolved.readMinutes))}</span>
        ${fallbackBadge ? `<span class="note-card__badge${autoTranslated ? " note-card__badge--auto" : ""}">${esc(fallbackBadge)}</span>` : ""}
      </div>
      <h2 class="note-card__title"><a href="${esc(href)}">${esc(resolved.title)}</a></h2>
      <p class="note-card__excerpt">${esc(resolved.excerpt)}</p>
      <div class="note-card__foot">
        <div class="tag-list" aria-label="${esc(copy.articleTags)}">${tags}</div>
        <a class="text-link" href="${esc(href)}">${esc(copy.journalReadMore)} <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </article>`;
}

export function renderArticleListPage({
  lang,
  articles,
  collections = [],
  query = "",
  activeCollection = "",
  page = 1,
  pageCount = 1,
  total = articles.length,
  totalPublished = total,
}) {
  const normalized = normalizeLang(lang);
  const copy = portalCopyFor(normalized);
  const resolved = [...articles].map((article) => resolveArticle(article, normalized));
  const isEn = normalized === "en";
  const filtered = Boolean(query || activeCollection);
  const showFeatured = !filtered && page === 1 && resolved.length > 0;
  const featured = showFeatured ? resolved[0] : null;
  const rest = showFeatured ? resolved.slice(1) : resolved;
  const cards = rest.map((item) => noteCard(item, normalized, copy)).join("");

  const searchLabel = isEn ? "Search notes" : "搜索文章";
  const searchPlaceholder = isEn ? "Search titles, summaries or tags" : "搜索标题、摘要或标签";
  const searchButton = isEn ? "Search" : "搜索";
  const clearSearchLabel = isEn ? "Clear search" : "清除搜索";
  const clearFiltersLabel = isEn ? "Clear filters" : "清除筛选";
  const allLabel = isEn ? "All" : "全部";
  const collectionsLabel = isEn ? "Collections" : "合集";

  const visibleCollections = collections.filter((item) => item.count > 0 || item.slug === activeCollection);
  const collectionNav = visibleCollections.length
    ? `<nav class="journal-collections" aria-label="${esc(collectionsLabel)}">
        <a class="collection-chip${!activeCollection ? " is-active" : ""}" href="${esc(articleListHref(normalized, { q: query }))}"${!activeCollection ? ' aria-current="true"' : ""}>${esc(allLabel)}</a>
        ${visibleCollections
          .map((item) => {
            const active = item.slug === activeCollection;
            return `<a class="collection-chip${active ? " is-active" : ""}" href="${esc(articleListHref(normalized, { q: query, collection: item.slug }))}"${active ? ' aria-current="true"' : ""}>${esc(item.name)}</a>`;
          })
          .join("")}
      </nav>`
    : "";

  const activeName = collections.find((item) => item.slug === activeCollection)?.name || "";
  const summaryParts = [];
  if (query) summaryParts.push(isEn ? `Search “${query}”` : `搜索「${query}」`);
  if (activeName) summaryParts.push(isEn ? `Collection: ${activeName}` : `合集：${activeName}`);
  const resultCountText = isEn ? `${total} ${total === 1 ? "note" : "notes"} found` : `找到 ${total} 篇`;
  const resultLine = summaryParts.length
    ? `<div class="journal-results" role="status">
        <p>${esc(summaryParts.join(" · "))} · ${esc(resultCountText)}</p>
        <a class="journal-results__clear" href="${esc(articleListHref(normalized))}">${esc(clearFiltersLabel)}</a>
      </div>`
    : "";

  const tools = `<section class="journal-tools portal-container" aria-label="${esc(searchLabel)}">
      <form class="journal-search" action="${esc(localizedPath(normalized, "/articles"))}" method="get" role="search">
        ${activeCollection ? `<input type="hidden" name="collection" value="${esc(activeCollection)}">` : ""}
        <label class="visually-hidden" for="journal-q">${esc(searchLabel)}</label>
        <input class="journal-search__input" id="journal-q" name="q" type="search" maxlength="100" value="${esc(query)}" placeholder="${esc(searchPlaceholder)}" autocomplete="off">
        <button class="journal-search__submit" type="submit">${esc(searchButton)}</button>
        ${query ? `<a class="journal-search__clear" href="${esc(articleListHref(normalized, { collection: activeCollection }))}">${esc(clearSearchLabel)}</a>` : ""}
      </form>
      ${collectionNav}
      ${resultLine}
    </section>`;

  const emptyState = `<section class="journal-empty portal-container">
        <h2>${esc(copy.journalEmptyTitle)}</h2>
        <p>${esc(copy.journalEmptyLead)}</p>
        <a class="btn btn--amber" href="${esc(localizedPath(normalized, "/"))}">${esc(copy.journalEmptyCta)} <span aria-hidden="true">→</span></a>
      </section>`;

  const noMatchState = `<section class="journal-empty portal-container">
        <h2>${isEn ? "No matching notes." : "没有找到匹配的文章。"}</h2>
        <p>${isEn ? "Try a different keyword, or clear the filters and look again." : "换个关键词，或清除筛选后再看看。"}</p>
        <a class="btn btn--amber" href="${esc(articleListHref(normalized))}">${esc(clearFiltersLabel)} <span aria-hidden="true">→</span></a>
      </section>`;

  const featuredHtml = featured
    ? `<div class="journal-featured portal-container">${noteCard(featured, normalized, copy, true)}</div>`
    : "";
  const cardsHtml = rest.length
    ? `<section class="journal-section portal-container" aria-label="${esc(filtered ? (isEn ? "Search results" : "搜索结果") : copy.journalMoreLabel)}">
        ${showFeatured ? `<div class="section-heading"><h2>${esc(copy.journalMoreLabel)}</h2></div>` : ""}
        <div class="note-grid">${cards}</div>
      </section>`
    : "";
  const pagination =
    pageCount > 1
      ? `<nav class="journal-pagination portal-container" aria-label="${isEn ? "Pagination" : "分页"}">
        ${
          page > 1
            ? `<a class="page-link" href="${esc(articleListHref(normalized, { q: query, collection: activeCollection, page: page - 1 }))}" rel="prev">← ${isEn ? "Previous" : "上一页"}</a>`
            : `<span class="page-link is-disabled" aria-disabled="true">← ${isEn ? "Previous" : "上一页"}</span>`
        }
        <span class="page-status">${isEn ? `Page ${page} of ${pageCount}` : `第 ${page} / ${pageCount} 页`}</span>
        ${
          page < pageCount
            ? `<a class="page-link" href="${esc(articleListHref(normalized, { q: query, collection: activeCollection, page: page + 1 }))}" rel="next">${isEn ? "Next" : "下一页"} →</a>`
            : `<span class="page-link is-disabled" aria-disabled="true">${isEn ? "Next" : "下一页"} →</span>`
        }
      </nav>`
      : "";

  const list =
    total === 0
      ? filtered
        ? noMatchState
        : totalPublished === 0
          ? emptyState
          : noMatchState
      : `${featuredHtml}${cardsHtml}`;

  const content = `<div class="reading-progress" aria-hidden="true"><span data-reading-progress></span></div>
  <main id="main" class="portal-main journal-page">
    <section class="journal-hero">
      <div class="journal-hero__glow" aria-hidden="true"></div>
      <div class="portal-container journal-hero__inner">
        <div class="journal-hero__row">
          <h1 class="display-title">${esc(copy.journalTitle)}</h1>
          <div class="journal-hero__aside">
            <p class="journal-hero__lead">${esc(copy.journalLead)}</p>
          </div>
        </div>
      </div>
    </section>
    ${tools}
    ${list}
    ${pagination}
    <section class="cta-band portal-container">
      <div class="cta-band__inner">
        <div>
          <h2>${esc(copy.articleContactHeading)}</h2>
          <p>${esc(copy.articleContactLead)}</p>
        </div>
        <a class="btn btn--amber" href="${esc(localizedPath(normalized, "/contact"))}">${esc(copy.articleContactButton)} <span aria-hidden="true">→</span></a>
      </div>
    </section>
  </main>`;

  return layout({
    lang: normalized,
    basePath: "/articles",
    active: "journal",
    title: copy.journalMetaTitle,
    description: copy.journalMetaDescription,
    bodyClass: "journal-body",
    content,
    pageData: { type: "journal", lang: normalized },
  });
}

export function renderArticlePage({ lang, article, collection = null }) {
  const normalized = normalizeLang(lang);
  const copy = portalCopyFor(normalized);
  const resolved = resolveArticle(article, normalized);
  const html = renderMarkdown(resolved.body);
  const dateIso = article.published_at || article.updated_at;
  const date = formatDate(dateIso, normalized);
  const tags = (article.tags || []).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("");
  const basePath = `/articles/${article.slug}`;
  const auto = article.__auto;
  const otherLang = normalized === "en" ? "zh" : "en";
  const originalHref = localizedPath(auto?.sourceLang || otherLang, `/articles/${article.slug}`);
  let noticeHtml = "";
  if (auto?.translated) {
    noticeHtml = `<aside class="translation-notice translation-notice--auto" role="note">
      <span class="translation-notice__mark" aria-hidden="true">译</span>
      <p><strong>${esc(copy.articleAutoLabel)}</strong> · ${esc(copy.articleAutoNotice)} <a href="${esc(originalHref)}">${esc(copy.viewOriginal)} →</a></p>
    </aside>`;
  } else if (resolved.fallback) {
    noticeHtml = `<aside class="translation-notice" role="note">
      <span class="translation-notice__mark" aria-hidden="true">i</span>
      <p>${esc(normalized === "en" ? copy.articleFallback : copy.articleFallbackZh)} <a href="${esc(originalHref)}">${esc(copy.viewOriginal)} →</a></p>
    </aside>`;
  }
  const cover = article.cover
    ? `<figure class="article-cover portal-container">
        <img src="${esc(article.cover)}" alt="${esc(resolved.title)}" width="1200" height="675" decoding="async">
      </figure>`
    : "";

  const content = `<div class="reading-progress" aria-hidden="true"><span data-reading-progress></span></div>
  <main id="main" class="portal-main article-page">
    <header class="article-hero">
      <div class="article-hero__glow" aria-hidden="true"></div>
      <div class="portal-container article-hero__inner">
        <a class="back-link" href="${esc(localizedPath(normalized, "/articles"))}"><span aria-hidden="true">←</span> ${esc(copy.articleBack)}</a>
        ${
          collection
            ? `<a class="article-collection" href="${esc(articleListHref(normalized, { collection: collection.slug }))}">${normalized === "en" ? "Collection" : "合集"} · ${esc(collection.name)}</a>`
            : ""
        }
        <h1 class="article-title">${esc(resolved.title)}</h1>
        <p class="article-deck">${esc(resolved.excerpt)}</p>
        <div class="article-meta">
          <span>${esc(copy.articlePublished)} <time datetime="${esc(dateIso)}">${esc(date)}</time></span>
          <span class="article-meta__dot" aria-hidden="true">·</span>
          <span>${esc(copy.readMinutes(resolved.readMinutes))}</span>
          ${tags ? `<div class="tag-list tag-list--article" aria-label="${esc(copy.articleTags)}">${tags}</div>` : ""}
        </div>
      </div>
    </header>
    ${cover}
    <div class="portal-container article-layout">
      ${noticeHtml}
      <article class="article-body" id="article-body" data-article-body>
        ${html}
      </article>
      <div class="article-end">
        <span class="article-end__mark">${esc(copy.articleEndMark)}</span>
        <div class="article-end__actions">
          <button class="text-button" type="button" data-copy-link data-label-copied="${esc(copy.articleCopied)}">${esc(copy.articleCopyLink)}</button>
          <a class="text-link" href="${esc(localizedPath(normalized, "/articles"))}">${esc(copy.articleBack)} <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </div>
    <section class="cta-band portal-container">
      <div class="cta-band__inner">
        <div>
          <h2>${esc(copy.articleContactHeading)}</h2>
          <p>${esc(copy.articleContactLead)}</p>
        </div>
        <div class="cta-band__actions">
          <a class="btn btn--amber" href="${esc(localizedPath(normalized, "/contact"))}">${esc(copy.articleContactButton)} <span aria-hidden="true">→</span></a>
          <a class="btn btn--ghost" href="${esc(localizedPath(normalized, "/"))}">${esc(copy.articleBackHome)}</a>
        </div>
      </div>
    </section>
  </main>`;

  return layout({
    lang: normalized,
    basePath,
    active: "journal",
    title: `${resolved.title} · ${copy.siteName}`,
    description: resolved.excerpt,
    bodyClass: "article-page-body",
    content,
    image: article.cover || undefined,
    imageAlt: resolved.title,
    ogType: "article",
    pageData: { type: "article", lang: normalized, slug: article.slug, copied: copy.articleCopied },
  });
}

export function renderContactPage({ lang }) {
  const normalized = normalizeLang(lang);
  const copy = portalCopyFor(normalized);
  const basePath = "/contact";
  const sourcePath = localizedPath(normalized, basePath);
  const options = copy.kindOptions
    .map((option) => `<option value="${esc(option.value)}">${esc(option.label)}</option>`)
    .join("");
  const pageData = {
    type: "contact",
    lang: normalized,
    source: sourcePath,
    maxContent: 2000,
    minContent: 5,
    kindValues: copy.kindOptions.map((option) => option.value),
    errors: copy.formErrors,
    strings: {
      submitting: copy.formSubmitting,
      errorTitle: copy.formErrorTitle,
      generic: copy.formErrors.serverError,
      contentShort: copy.formErrors.contentShort,
      contentLong: copy.formErrors.contentLong,
    },
    success: {
      kicker: copy.successKicker,
      title: copy.successTitle,
      lead: copy.successLead,
      refLabel: copy.successRef,
      again: copy.successAgain,
      home: copy.successHome,
      homeHref: localizedPath(normalized, "/"),
    },
  };

  const content = `<main id="main" class="portal-main contact-page">
    <section class="contact-hero">
      <div class="contact-hero__glow" aria-hidden="true"></div>
      <div class="portal-container contact-layout">
        <div class="contact-intro">
          <h1 class="display-title contact-title">${copy.contactTitleLines.map((line) => `<span>${esc(line)}</span>`).join("")}</h1>
          <p class="contact-lead">${esc(copy.contactLead)}</p>
          <div class="mailbox-card">
            <div class="mailbox-card__body">
              <span class="mailbox-card__label">${esc(copy.mailboxLabel)}</span>
              <a class="mailbox-card__email" href="mailto:${esc(env.contactEmail)}">${esc(env.contactEmail)}</a>
              <button class="text-button text-button--light" type="button" data-copy-email data-email="${esc(env.contactEmail)}" data-label-copied="${esc(copy.mailboxCopied)}" data-label-failed="${esc(copy.mailboxCopyFailed)}">${esc(copy.mailboxCopy)}</button>
              <p class="mailbox-card__hint">${esc(copy.mailboxHint)}</p>
            </div>
          </div>
          <p class="contact-aside-note"><span aria-hidden="true">✳</span> ${esc(copy.formSendingNote)}</p>
        </div>

        <section class="note-form-card" aria-labelledby="note-form-title">
          <div class="note-form-card__head">
            <h2 id="note-form-title">${esc(copy.formTitle)}</h2>
            <p>${esc(copy.formNote)}</p>
          </div>
          <form class="note-form" id="note-form" novalidate>
            <div class="hp-field" aria-hidden="true">
              <label for="company">Company</label>
              <input id="company" name="company" type="text" tabindex="-1" autocomplete="off">
            </div>
            <div class="form-alert" data-form-alert role="alert" hidden></div>
            <div class="field">
              <label for="note-name">${esc(copy.formName)} <span class="field__req">*</span></label>
              <input id="note-name" name="name" type="text" maxlength="40" autocomplete="name" placeholder="${esc(copy.formNamePlaceholder)}" required>
              <p class="field__error" data-error-for="name"></p>
            </div>
            <div class="field">
              <label for="note-contact">${esc(copy.formContact)}</label>
              <input id="note-contact" name="contact" type="text" maxlength="120" placeholder="${esc(copy.formContactPlaceholder)}">
              <p class="field__hint">${esc(copy.formContactHint)}</p>
              <p class="field__error" data-error-for="contact"></p>
            </div>
            <div class="field">
              <label for="note-kind">${esc(copy.formKind)} <span class="field__req">*</span></label>
              <div class="select-wrap">
                <select id="note-kind" name="kind" required>
                  <option value="" selected disabled>${normalized === "en" ? "Choose one…" : "选一个…"}</option>
                  ${options}
                </select>
              </div>
              <p class="field__error" data-error-for="kind"></p>
            </div>
            <div class="field">
              <div class="field__label-row">
                <label for="note-content">${esc(copy.formContent)} <span class="field__req">*</span></label>
                <span class="field__count"><span data-char-count>0</span> / 2000</span>
              </div>
              <textarea id="note-content" name="content" rows="7" maxlength="2000" placeholder="${esc(copy.formContentPlaceholder)}" required></textarea>
              <p class="field__hint">${esc(copy.formContentHint)}</p>
              <p class="field__error" data-error-for="content"></p>
            </div>
            <div class="privacy-box">
              <details>
                <summary>${esc(copy.privacySummary)}</summary>
                <p>${esc(copy.privacyBody)}</p>
              </details>
            </div>
            <label class="checkbox-field" for="note-consent">
              <input id="note-consent" name="consent" type="checkbox" required>
              <span>${esc(copy.formPrivacyCheck)}</span>
            </label>
            <p class="field__error" data-error-for="consent"></p>
            <div class="form-submit-row">
              <button class="btn btn--amber btn--submit" type="submit" data-submit-button>
                <span data-submit-label>${esc(copy.formSubmit)}</span> <span aria-hidden="true">→</span>
              </button>
              <span class="form-submit-note">${esc(copy.formSendingNote)}</span>
            </div>
          </form>
          <div class="note-success" data-note-success hidden>
            <div class="note-success__mark" aria-hidden="true">✓</div>
            <h2 tabindex="-1" data-success-title>${esc(copy.successTitle)}</h2>
            <p>${esc(copy.successLead)}</p>
            <p class="note-success__ref">${esc(copy.successRef)} · <code data-success-ref></code></p>
            <div class="note-success__actions">
              <button class="btn btn--ink" type="button" data-note-again>${esc(copy.successAgain)}</button>
              <a class="btn btn--outline" href="${esc(localizedPath(normalized, "/"))}">${esc(copy.successHome)}</a>
            </div>
          </div>
        </section>
      </div>
    </section>
  </main>`;

  return layout({
    lang: normalized,
    basePath,
    active: "contact",
    title: copy.contactMetaTitle,
    description: copy.contactMetaDescription,
    bodyClass: "contact-page-body",
    content,
    pageData,
  });
}

export function renderErrorPage({ lang, title, message, active = "" }) {
  const normalized = normalizeLang(lang);
  const copy = portalCopyFor(normalized);
  const content = `<main id="main" class="portal-main error-page">
    <section class="error-card portal-container">
      <div class="error-card__code" aria-hidden="true">404</div>
      <h1 class="display-title">${esc(title || copy.errorTitle)}</h1>
      <p>${esc(message || copy.errorLead)}</p>
      <div class="error-card__actions">
        <a class="btn btn--amber" href="${esc(localizedPath(normalized, "/"))}">${esc(copy.errorBackHome)} <span aria-hidden="true">→</span></a>
        <a class="btn btn--ghost" href="${esc(localizedPath(normalized, "/articles"))}">${esc(copy.errorBackJournal)}</a>
      </div>
    </section>
  </main>`;
  return layout({
    lang: normalized,
    basePath: "/",
    active,
    title: copy.errorMetaTitle,
    description: copy.errorLead,
    bodyClass: "error-page-body",
    content,
    pageData: { type: "error", lang: normalized },
    noindex: true,
  });
}

export function articleKindsForAdmin() {
  return kindLabels;
}
