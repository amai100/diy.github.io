/**
 * Runtime overrides for site content managed in the admin ("站点内容").
 *
 * The server exposes /api/site-content.js as a small same-origin script that
 * sets window.__SITE_CONTENT__ before the 3D bundle boots. Values fall back to
 * the code defaults in site.ts / site.en.ts, so the site still works without
 * the backend (e.g. a plain Vite preview).
 */
import type { Project, SiteContent } from "./types";
import { isEn } from "../i18n";

export type NavKey = "workbench" | "archive" | "launcher" | "resources" | "contact" | "journal" | "note";

interface WipOverride {
  id?: string;
  index?: string;
  year?: string;
  titleZh?: string;
  titleEn?: string;
  categoryZh?: string;
  categoryEn?: string;
  statusZh?: string;
  statusEn?: string;
  summaryZh?: string;
  summaryEn?: string;
  tagsZh?: string;
  tagsEn?: string;
}

interface ReleasedOverride {
  id?: string;
  index?: string;
  year?: string;
  featured?: boolean;
  titleZh?: string;
  titleEn?: string;
  categoryZh?: string;
  categoryEn?: string;
  statusZh?: string;
  statusEn?: string;
  summaryZh?: string;
  summaryEn?: string;
  descriptionZh?: string;
  descriptionEn?: string;
  tagsZh?: string;
  tagsEn?: string;
  cover?: string;
  coverAltZh?: string;
  coverAltEn?: string;
  specs?: Array<{ labelZh?: string; labelEn?: string; valueZh?: string; valueEn?: string }>;
  links?: Array<{ labelZh?: string; labelEn?: string; href?: string; primary?: boolean; external?: boolean }>;
  noteZh?: string;
  noteEn?: string;
  stationNoteZh?: string;
  stationNoteEn?: string;
}

interface PagesOverride {
  hero?: {
    leadZh?: string;
    leadEn?: string;
    annotationZh?: string;
    annotationEn?: string;
    hintZh?: string;
    hintEn?: string;
  };
  about?: {
    titleZh?: string;
    titleEn?: string;
    leadZh?: string;
    leadEn?: string;
    statementZh?: string;
    statementEn?: string;
    paragraphsZh?: string;
    paragraphsEn?: string;
    statusNoteZh?: string;
    statusNoteEn?: string;
  };
  resources?: { titleZh?: string; titleEn?: string; leadZh?: string; leadEn?: string };
  channels?: {
    titleZh?: string;
    titleEn?: string;
    leadZh?: string;
    leadEn?: string;
    communityTitleZh?: string;
    communityTitleEn?: string;
    communityDescriptionZh?: string;
    communityDescriptionEn?: string;
    communityHintZh?: string;
    communityHintEn?: string;
  };
  contact?: {
    titleZh?: string;
    titleEn?: string;
    leadZh?: string;
    leadEn?: string;
    futurePlanZh?: string;
    futurePlanEn?: string;
  };
}

export interface SiteOverrides {
  brand?: {
    zh?: string;
    en?: string;
    taglineZh?: string;
    taglineEn?: string;
    heroZh?: string;
    heroEn?: string;
    highlightZh?: string;
    highlightEn?: string;
  };
  nav?: {
    zh?: Partial<Record<NavKey, string>>;
    en?: Partial<Record<NavKey, string>>;
  };
  wip?: WipOverride[];
  released?: ReleasedOverride[];
  pages?: PagesOverride;
  legal?: {
    icp?: string;
    icpHref?: string;
    police?: string;
    policeHref?: string;
    copyrightZh?: string;
    copyrightEn?: string;
    builtWithZh?: string;
    builtWithEn?: string;
  };
}

declare global {
  interface Window {
    __SITE_CONTENT__?: SiteOverrides;
  }
}

const FALLBACK_NAV: Record<"zh" | "en", Record<NavKey, string>> = {
  zh: {
    workbench: "工房",
    archive: "作品",
    launcher: "发球机",
    resources: "资料",
    contact: "联络",
    journal: "日志",
    note: "写留言",
  },
  en: {
    workbench: "Workshop",
    archive: "Projects",
    launcher: "Launcher",
    resources: "Resources",
    contact: "Contact",
    journal: "Journal",
    note: "Note",
  },
};

export function getSiteOverrides(): SiteOverrides {
  try {
    const value = (window as unknown as { __SITE_CONTENT__?: SiteOverrides }).__SITE_CONTENT__;
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

/** Top-navigation label (journal / note etc.) in the active language. */
export function siteNavLabel(key: NavKey, lang: "zh" | "en" = isEn ? "en" : "zh"): string {
  const out = getSiteOverrides();
  const value = out.nav?.[lang]?.[key];
  return (typeof value === "string" && value.trim()) || FALLBACK_NAV[lang][key];
}

function pickLang(zh: string | undefined, en: string | undefined, lang: "zh" | "en"): string {
  if (lang === "en") return (en || "").trim() || (zh || "").trim();
  return (zh || "").trim() || (en || "").trim();
}

function parseTags(raw: string | undefined, fallback: string[] = []): string[] {
  if (typeof raw !== "string") return fallback;
  const tags = raw
    .split(/[,，]/)
    .map((tag) => tag.trim())
    .filter(Boolean);
  return tags.length ? tags : fallback;
}

/** Hero lines are edited as one field separated by `|` (or real newlines). */
function parseHeroLines(raw: string | undefined, fallback: string[]): string[] {
  if (typeof raw !== "string") return fallback;
  const lines = raw
    .split(/[|\n]/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length ? lines : fallback;
}

function pickCopy(zh: string | undefined, en: string | undefined, lang: "zh" | "en"): string {
  const value = pickLang(zh, en, lang).trim();
  return value;
}

function paragraphLines(raw: string | undefined): string[] {
  if (typeof raw !== "string") return [];
  return raw
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function applyPageCopy(content: SiteContent, lang: "zh" | "en", pages: PagesOverride): void {
  const hero = pages.hero;
  if (hero) {
    const lead = pickCopy(hero.leadZh, hero.leadEn, lang);
    if (lead) content.hero.lead = lead;
    const note = pickCopy(hero.annotationZh, hero.annotationEn, lang);
    if (note) content.hero.annotation = note;
    const hint = pickCopy(hero.hintZh, hero.hintEn, lang);
    if (hint) content.hero.hint = hint;
  }

  const about = pages.about;
  if (about) {
    const title = pickCopy(about.titleZh, about.titleEn, lang);
    if (title) content.about.title = title;
    const lead = pickCopy(about.leadZh, about.leadEn, lang);
    if (lead) content.about.lead = lead;
    const statement = pickCopy(about.statementZh, about.statementEn, lang);
    if (statement) content.about.statement = statement;
    const statusNote = pickCopy(about.statusNoteZh, about.statusNoteEn, lang);
    if (statusNote) content.about.statusNote = statusNote;
    const paragraphs =
      lang === "en"
        ? paragraphLines(about.paragraphsEn?.trim() ? about.paragraphsEn : about.paragraphsZh)
        : paragraphLines(about.paragraphsZh?.trim() ? about.paragraphsZh : about.paragraphsEn);
    if (paragraphs.length) content.about.paragraphs = paragraphs;
  }

  const resources = pages.resources;
  if (resources) {
    const title = pickCopy(resources.titleZh, resources.titleEn, lang);
    if (title) content.resources.title = title;
    const lead = pickCopy(resources.leadZh, resources.leadEn, lang);
    if (lead) content.resources.lead = lead;
  }

  const channels = pages.channels;
  if (channels) {
    const title = pickCopy(channels.titleZh, channels.titleEn, lang);
    if (title) content.channels.title = title;
    const lead = pickCopy(channels.leadZh, channels.leadEn, lang);
    if (lead) content.channels.lead = lead;
    const communityTitle = pickCopy(channels.communityTitleZh, channels.communityTitleEn, lang);
    if (communityTitle) content.channels.community.title = communityTitle;
    const communityDescription = pickCopy(channels.communityDescriptionZh, channels.communityDescriptionEn, lang);
    if (communityDescription) content.channels.community.description = communityDescription;
    const communityHint = pickCopy(channels.communityHintZh, channels.communityHintEn, lang);
    if (communityHint) content.channels.community.hint = communityHint;
  }

  const contact = pages.contact;
  if (contact) {
    const title = pickCopy(contact.titleZh, contact.titleEn, lang);
    if (title) content.contact.title = title;
    const lead = pickCopy(contact.leadZh, contact.leadEn, lang);
    if (lead) content.contact.lead = lead;
    const futurePlan = pickCopy(contact.futurePlanZh, contact.futurePlanEn, lang);
    if (futurePlan) content.contact.futurePlan = futurePlan;
  }
}

function applyWipProjects(content: SiteContent, lang: "zh" | "en", items: WipOverride[]): void {
  const released = content.projects.filter((project) => project.kind !== "wip");
  const wip: Project[] = items
    .map((item, i) => {
      const title = pickLang(item.titleZh, item.titleEn, lang);
      if (!title) return null;
      const summary = pickLang(item.summaryZh, item.summaryEn, lang);
      const tags = parseTags(lang === "en" ? item.tagsEn || item.tagsZh : item.tagsZh || item.tagsEn);
      const project: Project = {
        id: (item.id || "").trim() || `wip-${String(i + 1).padStart(2, "0")}`,
        index: (item.index || "").trim() || String(3 + i).padStart(3, "0"),
        kind: "wip",
        year: (item.year || "").trim() || "2026",
        title,
        category: pickLang(item.categoryZh, item.categoryEn, lang),
        status: pickLang(item.statusZh, item.statusEn, lang),
        summary,
        description: summary,
        tags,
      };
      return project;
    })
    .filter((project): project is Project => Boolean(project));
  content.projects = [...released, ...wip];
}

function applyReleasedProjects(content: SiteContent, lang: "zh" | "en", items: ReleasedOverride[]): void {
  const released: Project[] = items
    .map((item, i) => {
      const title = pickLang(item.titleZh, item.titleEn, lang);
      if (!title) return null;
      const summary = pickLang(item.summaryZh, item.summaryEn, lang);
      const description = pickLang(item.descriptionZh, item.descriptionEn, lang) || summary;
      const tags = parseTags(lang === "en" ? item.tagsEn || item.tagsZh : item.tagsZh || item.tagsEn);
      const cover = (item.cover || "").trim();
      const specs = (Array.isArray(item.specs) ? item.specs : [])
        .map((spec) => ({
          label: pickLang(spec.labelZh, spec.labelEn, lang),
          value: pickLang(spec.valueZh, spec.valueEn, lang),
        }))
        .filter((spec) => spec.label || spec.value);
      const links = (Array.isArray(item.links) ? item.links : [])
        .map((link) => {
          const href = (link.href || "").trim();
          const label = pickLang(link.labelZh, link.labelEn, lang);
          if (!href || !label) return null;
          return {
            label,
            href,
            primary: Boolean(link.primary),
            external: link.external === undefined ? /^https?:\/\//i.test(href) : Boolean(link.external),
          };
        })
        .filter((link): link is NonNullable<typeof link> => Boolean(link));
      const project: Project = {
        id: (item.id || "").trim() || `project-${String(i + 1).padStart(2, "0")}`,
        index: (item.index || "").trim() || String(i + 1).padStart(3, "0"),
        kind: "released",
        year: (item.year || "").trim() || "2026",
        title,
        category: pickLang(item.categoryZh, item.categoryEn, lang),
        status: pickLang(item.statusZh, item.statusEn, lang),
        summary,
        description,
        tags,
      };
      if (item.featured) project.featured = true;
      if (cover) {
        project.cover = cover;
        project.coverAlt = pickLang(item.coverAltZh, item.coverAltEn, lang) || undefined;
      }
      if (specs.length) project.specs = specs;
      if (links.length) project.links = links;
      const note = pickLang(item.noteZh, item.noteEn, lang);
      if (note) project.note = note;
      const stationNote = pickLang(item.stationNoteZh, item.stationNoteEn, lang);
      if (stationNote) project.stationNote = stationNote;
      return project;
    })
    .filter((project): project is Project => Boolean(project));
  const wip = content.projects.filter((project) => project.kind === "wip");
  content.projects = [...released, ...wip];
}

/** Mutate both language copies before the UI / 3D scene reads them. */
export function applySiteSettings(zh: SiteContent, en: SiteContent): void {
  const out = getSiteOverrides();
  if (!out || !Object.keys(out).length) return;

  const brandZh = (out.brand?.zh || "").trim() || zh.brand.name;
  const brandEn = (out.brand?.en || "").trim() || en.brand.name;
  const taglineZh = (out.brand?.taglineZh || "").trim() || zh.meta.tagline;
  const taglineEn = (out.brand?.taglineEn || "").trim() || en.meta.tagline;

  for (const [content, lang, brandName, tagline] of [
    [zh, "zh", brandZh, taglineZh],
    [en, "en", brandEn, taglineEn],
  ] as Array<[SiteContent, "zh" | "en", string, string]>) {
    content.brand.name = brandName;
    content.brand.english = brandEn;
    content.meta.siteName = brandName;
    content.meta.tagline = tagline;
    content.meta.title = tagline ? `${brandName} · ${tagline}` : brandName;
    content.footer.tagline = tagline;
    content.hero.titleLines = parseHeroLines(lang === "zh" ? out.brand?.heroZh : out.brand?.heroEn, content.hero.titleLines);
    const highlight = lang === "zh" ? out.brand?.highlightZh : out.brand?.highlightEn;
    if (typeof highlight === "string") content.hero.highlight = highlight.trim();

    const nav = out.nav?.[lang];
    if (nav) {
      for (const zone of content.zones) {
        if (zone.id === "overview") continue;
        const value = nav[zone.id as NavKey];
        if (typeof value === "string" && value.trim()) zone.short = value.trim();
      }
    }

    if (Array.isArray(out.released)) applyReleasedProjects(content, lang, out.released);
    if (Array.isArray(out.wip)) applyWipProjects(content, lang, out.wip);
    if (out.pages) applyPageCopy(content, lang, out.pages);

    const legal = out.legal;
    if (legal) {
      content.footer.copyright = (lang === "en" ? legal.copyrightEn : legal.copyrightZh)?.trim() || content.footer.copyright;
      content.footer.builtWith = (lang === "en" ? legal.builtWithEn : legal.builtWithZh)?.trim() || content.footer.builtWith;
      content.footer.legal = {
        icp: (legal.icp || "").trim(),
        icpHref: (legal.icpHref || "https://beian.miit.gov.cn/").trim(),
        police: (legal.police || "").trim(),
        policeHref: (legal.policeHref || "https://www.beian.gov.cn/").trim(),
        policeIcon: content.footer.legal?.policeIcon,
      };
    }
  }
}
