/**
 * Shared content schema for the DIY 机器人工房 site.
 * Ground rule: facts stay, voice gets warmer. Add a project by appending to `projects`.
 */

export type ZoneId =
  | "overview"
  | "workbench"
  | "archive"
  | "launcher"
  | "resources"
  | "contact";

export type ProjectKind = "released" | "wip";

export interface ZoneMeta {
  id: ZoneId;
  index: string;
  label: string;
  short: string;
  kicker: string;
  description: string;
}

export interface ProjectLink {
  label: string;
  href: string;
  primary?: boolean;
  external?: boolean;
}

export interface ProjectSpec {
  label: string;
  value: string;
}

export interface Project {
  id: string;
  index: string;
  kind: ProjectKind;
  featured?: boolean;
  year: string;
  title: string;
  category: string;
  status: string;
  summary: string;
  description: string;
  tags: string[];
  /** Optional. The new site deliberately does NOT use the old ping-pong images. */
  cover?: string;
  coverAlt?: string;
  specs?: ProjectSpec[];
  links?: ProjectLink[];
  note?: string;
  /** Optional line explaining where the physical prototype lives in the 3D room. */
  stationNote?: string;
}

export interface Capability {
  index: string;
  code: string;
  title: string;
  description: string;
}

export interface Principle {
  index: string;
  title: string;
  description: string;
}

export interface Direction {
  index: string;
  title: string;
  description: string;
}

export interface AboutContent {
  eyebrow: string;
  title: string;
  lead: string;
  statement: string;
  paragraphs: string[];
  capabilities: Capability[];
  principles: Principle[];
  directions: Direction[];
  statusNote: string;
}

export interface Platform {
  id: string;
  name: string;
  tag: string;
  description: string;
  href: string;
  handle?: string;
}

export interface Community {
  kicker: string;
  title: string;
  description: string;
  counts: { qq: number; wechat: number };
  qrImage: string;
  qrAlt: string;
  hint: string;
}

export interface Resource {
  id: string;
  kicker: string;
  title: string;
  description: string;
  meta?: string;
  cta: string;
  href: string;
  tone: "amber" | "teal";
}

export interface ContactContent {
  eyebrow: string;
  title: string;
  lead: string;
  email: string;
  emailLabel: string;
  copyLabel: string;
  copiedLabel: string;
  futurePlan: string;
}

export interface Stat {
  value: string;
  label: string;
}

export interface LegalInfo {
  icp?: string;
  icpHref?: string;
  police?: string;
  policeHref?: string;
  policeIcon?: string;
}

export interface SiteContent {
  meta: {
    title: string;
    description: string;
    siteName: string;
    englishName: string;
    tagline: string;
    url?: string;
    email: string;
    ogImage?: string;
    themeColor: string;
  };
  brand: {
    name: string;
    shortName: string;
    english: string;
    mark: string;
    established: string;
  };
  hero: {
    kicker: string;
    titleLines: string[];
    highlight: string;
    lead: string;
    hint: string;
    annotation: string;
  };
  stats: Stat[];
  zones: ZoneMeta[];
  about: AboutContent;
  projects: Project[];
  resources: {
    eyebrow: string;
    title: string;
    lead: string;
    items: Resource[];
  };
  channels: {
    eyebrow: string;
    title: string;
    lead: string;
    platforms: Platform[];
    community: Community;
  };
  contact: ContactContent;
  footer: {
    tagline: string;
    builtWith: string;
    copyright: string;
    legal?: LegalInfo;
  };
}
