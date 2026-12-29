import fs from "node:fs";
import path from "node:path";
import { db, nowIso } from "./db.mjs";
import { env, paths } from "./config.mjs";
import { hashPassword } from "./auth.mjs";

function readSeed(name) {
  const file = path.join(paths.serverDir, "seed-content", name);
  try {
    return fs.readFileSync(file, "utf8").trim();
  } catch {
    return "";
  }
}

function ensureDemoMedia() {
  const source = path.join(paths.seedAssetsDir, "launcher-modes-slowmo.mp4");
  const targetDir = path.join(paths.uploadsDir, "demo");
  const target = path.join(targetDir, "launcher-modes-slowmo.mp4");
  if (fs.existsSync(source) && !fs.existsSync(target)) {
    fs.mkdirSync(targetDir, { recursive: true });
    fs.copyFileSync(source, target);
  }
}

function seedAdmin() {
  const count = Number(db.prepare("SELECT COUNT(*) AS n FROM users").get().n);
  if (count > 0) return;
  const now = nowIso();
  db.prepare(
    "INSERT INTO users (username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)",
  ).run(env.adminUsername, hashPassword(env.adminPassword), now, now);
  console.log(`[seed] Admin account created: ${env.adminUsername}`);
}

const SEED_ARTICLES = [
  {
    slug: "workshop-001-browser-workshop",
    status: "published",
    title_zh: "把一间工房装进浏览器",
    title_en: "Putting a Whole Workshop in a Browser",
    excerpt_zh:
      "从一张旧网页到可以走进去的 3D 工房：为什么重做、怎么保留旧档案，以及那些半夜调灯光的琐事。",
    excerpt_en:
      "From an old page to a walk-in 3D workshop: why I rebuilt it, how the old notes survived, and the small hours spent tuning the lights.",
    body_zh: readSeed("workshop-001.zh.md"),
    body_en: readSeed("workshop-001.en.md"),
    cover: "/assets/img/journal-workshop-v2.jpg",
    tags: ["建站", "Three.js", "工房日志"],
    published_at: "2026-12-28T13:30:00.000Z",
    created_at: "2026-12-27T10:00:00.000Z",
    updated_at: "2026-12-28T13:30:00.000Z",
  },
  {
    slug: "field-notes-markdown",
    status: "published",
    title_zh: "工房写作说明：Markdown、图片和视频怎么放",
    title_en: "How Notes Are Written: Markdown, Images and Video",
    excerpt_zh:
      "新后台的写作备忘：Markdown 常用语法、插入图片，以及怎么把视频链接直接变成站内播放器。",
    excerpt_en:
      "A quick manual for the new admin: everyday Markdown, image uploads, and turning a video link into an inline player.",
    body_zh: readSeed("field-notes-markdown.zh.md"),
    body_en: readSeed("field-notes-markdown.en.md"),
    cover: "/assets/img/journal-workshop-v2.jpg",
    tags: ["使用说明", "Markdown", "后台"],
    published_at: "2026-12-27T14:10:00.000Z",
    created_at: "2026-12-27T12:00:00.000Z",
    updated_at: "2026-12-27T14:10:00.000Z",
  },
  {
    slug: "locator-v1-open-source",
    status: "published",
    title_zh: "定位器 V1.0：把图纸、代码和踩过的坑摊开",
    title_en: "Locator V1.0: Blueprints, Code and Every Scar",
    excerpt_zh:
      "4G + GPS 防丢定位器 V1.0 已经开源。它能做什么、为什么长成现在这样，以及复刻时最容易卡住的地方。",
    excerpt_en:
      "The 4G + GPS locator V1.0 is open source. What it does, why it looks the way it does, and where a rebuild tends to get stuck.",
    body_zh: readSeed("locator-v1-open-source.zh.md"),
    body_en: readSeed("locator-v1-open-source.en.md"),
    cover: "/assets/img/projects/locator-v1.jpg",
    tags: ["定位器", "4G", "开源"],
    published_at: "2026-12-20T12:00:00.000Z",
    created_at: "2026-12-19T10:00:00.000Z",
    updated_at: "2026-12-20T12:00:00.000Z",
  },
  {
    slug: "launcher-v2-teardown",
    status: "draft",
    title_zh: "发球机 V2 结构拆解（草稿）",
    title_en: "",
    excerpt_zh: "先把拆下来的结构和问题记在这里，等实验数据补完再发布。",
    excerpt_en: "",
    body_zh: readSeed("launcher-v2-teardown.zh.md"),
    body_en: "",
    cover: "",
    tags: ["发球机", "结构", "草稿"],
    published_at: null,
    created_at: "2026-12-29T01:00:00.000Z",
    updated_at: "2026-12-29T01:00:00.000Z",
  },
];

function seedArticles() {
  const count = Number(db.prepare("SELECT COUNT(*) AS n FROM articles").get().n);
  if (count > 0) return;
  const stmt = db.prepare(
    `INSERT INTO articles
      (slug, status, title_zh, title_en, excerpt_zh, excerpt_en, body_zh, body_en, cover, tags, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const a of SEED_ARTICLES) {
    stmt.run(
      a.slug,
      a.status,
      a.title_zh,
      a.title_en,
      a.excerpt_zh,
      a.excerpt_en,
      a.body_zh,
      a.body_en,
      a.cover,
      JSON.stringify(a.tags),
      a.published_at,
      a.created_at,
      a.updated_at,
    );
  }
}

function seedCollections() {
  const count = Number(db.prepare("SELECT COUNT(*) AS n FROM collections").get().n);
  if (count > 0) return;
  const now = nowIso();
  const insert = db.prepare(
    `INSERT INTO collections (slug, name_zh, name_en, description_zh, description_en, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const build = insert.run(
    "workshop-build",
    "工房搭建",
    "Workshop Build",
    "从旧网页到 3D 工房，以及后台写作、图片和视频的搭建记录。",
    "From the old page to the 3D workshop, plus notes on writing, images and video in the admin.",
    1,
    now,
    now,
  );
  const locator = insert.run(
    "locator",
    "定位器",
    "Locator",
    "4G + GPS 防丢定位器的开源记录与制作笔记。",
    "Open-source notes and build logs for the 4G + GPS locator.",
    2,
    now,
    now,
  );
  const assign = db.prepare("UPDATE articles SET collection_id = ? WHERE slug = ?");
  assign.run(Number(build.lastInsertRowid), "workshop-001-browser-workshop");
  assign.run(Number(build.lastInsertRowid), "field-notes-markdown");
  assign.run(Number(locator.lastInsertRowid), "locator-v1-open-source");
}

const SEED_MESSAGES = [
  {
    ref: "GF-261228-A1B2",
    name: "小林",
    contact: "lin@example.com",
    kind: "request",
    content:
      "你好，想跟着做一个 4G + GPS 定位器。V1.0 的资料包里有没有完整的接线图和固件？新手第一次打板，想少走点弯路。",
    locale: "zh",
    source: "/articles/locator-v1-open-source",
    status: "unread",
    admin_note: "",
    created_at: "2026-12-29T01:15:00.000Z",
  },
  {
    ref: "GF-261228-C3D4",
    name: "阿杰",
    contact: "微信：ajie-maker",
    kind: "feedback",
    content:
      "3D 工房很有意思，手机上也能走。建议文章页加个返回工房的明显入口，有时候读完想继续逛。",
    locale: "zh",
    source: "/articles/workshop-001-browser-workshop",
    status: "read",
    admin_note: "已在文章页底部加返回工房链接。",
    created_at: "2026-12-28T15:40:00.000Z",
  },
  {
    ref: "GF-261229-E5F6",
    name: "Mika",
    contact: "mika@example.com",
    kind: "collab",
    content:
      "Hi! I'm working on a small open-source robotics zine and would love to feature the launcher project. Is there a press kit or a few high-res photos?",
    locale: "en",
    source: "/en/articles/workshop-001-browser-workshop",
    status: "unread",
    admin_note: "",
    created_at: "2026-12-29T02:05:00.000Z",
  },
];

function seedMessages() {
  const count = Number(db.prepare("SELECT COUNT(*) AS n FROM messages").get().n);
  if (count > 0) return;
  const stmt = db.prepare(
    `INSERT INTO messages
      (ref, name, contact, kind, content, locale, source, status, admin_note, ip_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const m of SEED_MESSAGES) {
    stmt.run(
      m.ref,
      m.name,
      m.contact,
      m.kind,
      m.content,
      m.locale,
      m.source,
      m.status,
      m.admin_note,
      "seed",
      m.created_at,
    );
  }
}

export function ensureSeed() {
  ensureDemoMedia();
  seedAdmin();
  seedArticles();
  seedCollections();
  seedMessages();
}
