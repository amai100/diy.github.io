import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import multer from "multer";
import sharp from "sharp";

import { env, paths } from "./config.mjs";
import { db, nowIso, parseArticleRow } from "./db.mjs";
import { ensureSeed } from "./seed.mjs";
import {
  clearSessionCookieOptions,
  createSession,
  destroyAllSessionsForUser,
  destroySessionFromRequest,
  getUserFromRequest,
  hashPassword,
  publicUser,
  sessionCookieOptions,
  verifyPassword,
} from "./auth.mjs";
import { renderMarkdown } from "./markdown.mjs";
import { localizeArticle, localizeArticleList } from "./localize.mjs";
import { assetVersion } from "./asset-version.mjs";
import { getSiteSettings, saveSiteSettings, siteContentScript } from "./site-content.mjs";
import { publicFormErrors, normalizeLang, kindLabels } from "./portal-text.mjs";
import {
  esc,
  localizedPath,
  renderArticleListPage,
  renderArticlePage,
  renderContactPage,
  renderErrorPage,
} from "./templates.mjs";

ensureSeed();

const app = express();
app.disable("x-powered-by");

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src https://player.bilibili.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

app.use((req, res, next) => {
  res.setHeader("Content-Security-Policy", CSP);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(express.json({ limit: "350kb" }));
app.use(cookieParser());

/* --------------------------------------------------------------------------
   Small helpers
   -------------------------------------------------------------------------- */

function clientIp(req) {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function hashIp(ip) {
  return crypto.createHash("sha256").update(`workshop|${ip}`).digest("hex").slice(0, 24);
}

function makeRateLimiter({ windowMs, max }) {
  const bucket = new Map();
  return {
    check(key) {
      const now = Date.now();
      const entry = bucket.get(key);
      if (!entry || entry.resetAt <= now) {
        bucket.set(key, { count: 1, resetAt: now + windowMs });
        return { ok: true, remaining: max - 1, retryAfter: Math.ceil(windowMs / 1000) };
      }
      if (entry.count >= max) {
        return { ok: false, remaining: 0, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
      }
      entry.count += 1;
      return { ok: true, remaining: max - entry.count, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
    },
    reset(key) {
      bucket.delete(key);
    },
  };
}

const loginLimiter = makeRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });
const recoveryLimiter = makeRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });
const messageLimiter = makeRateLimiter({ windowMs: 10 * 60 * 1000, max: 8 });

function sameOrigin(req, res, next) {
  const origin = req.get("origin");
  if (!origin) return next();
  try {
    const originHost = new URL(origin).host;
    if (originHost === req.get("host")) return next();
  } catch {
    /* fall through */
  }
  return res.status(403).json({ ok: false, error: "请求来源不正确，请刷新页面后重试。" });
}

function requireAdmin(req, res, next) {
  const user = getUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ ok: false, error: "请先登录后台。" });
  }
  req.user = user;
  return next();
}

function noStore(req, res, next) {
  res.setHeader("Cache-Control", "no-store");
  next();
}

function sendPage(res, html, status = 200) {
  res.status(status).set("Content-Type", "text/html; charset=utf-8").set("Cache-Control", "no-cache").send(html);
}

function formError(locale, key) {
  const lang = normalizeLang(locale);
  return publicFormErrors[lang]?.[key] || publicFormErrors.zh?.[key] || "请求失败";
}

function normalizeTags(input) {
  let raw = [];
  if (Array.isArray(input)) raw = input;
  else if (typeof input === "string") raw = input.split(/[,，]/);
  const seen = new Set();
  const tags = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const tag = item.trim().replace(/\s+/g, " ");
    if (!tag) continue;
    if (tag.length > 24) continue;
    if (seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
    if (tags.length >= 12) break;
  }
  return tags;
}

function isSafeMediaUrl(value, { allowAssets = true } = {}) {
  if (!value) return true;
  if (value.startsWith("/uploads/")) return true;
  if (allowAssets && value.startsWith("/assets/")) return true;
  return /^https?:\/\//i.test(value);
}

function slugifyAscii(input) {
  return String(input || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function dateSlugStamp() {
  const d = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
}

function uniqueSlug(base, excludeId = null) {
  let candidate = base;
  let n = 2;
  for (;;) {
    const existing = db.prepare("SELECT id FROM articles WHERE slug = ?").get(candidate);
    if (!existing || (excludeId && Number(existing.id) === Number(excludeId))) return candidate;
    candidate = `${base}-${n}`;
    n += 1;
    if (n > 500) return `${base}-${crypto.randomBytes(3).toString("hex")}`;
  }
}

function normalizeArticlePayload(body, existing = null) {
  const value = (key, fallback = "") =>
    typeof body[key] === "string" ? body[key].trim() : existing?.[key] ?? fallback;
  const status = body.status === "published" || body.status === "draft" ? body.status : existing?.status || "draft";
  const fields = {
    title_zh: value("title_zh"),
    title_en: value("title_en"),
    excerpt_zh: value("excerpt_zh"),
    excerpt_en: value("excerpt_en"),
    body_zh: typeof body.body_zh === "string" ? body.body_zh : existing?.body_zh || "",
    body_en: typeof body.body_en === "string" ? body.body_en : existing?.body_en || "",
    cover: value("cover"),
    tags: body.tags !== undefined ? normalizeTags(body.tags) : existing?.tags || [],
    status,
  };
  if (fields.title_zh.length > 160 || fields.title_en.length > 160) {
    return { error: "标题最多 160 个字符。" };
  }
  if (fields.excerpt_zh.length > 600 || fields.excerpt_en.length > 600) {
    return { error: "摘要最多 600 个字符。" };
  }
  if (fields.body_zh.length > 120000 || fields.body_en.length > 120000) {
    return { error: "正文太长了，最多 120000 个字符。" };
  }
  if (!fields.title_zh && !fields.title_en) return { error: "至少填写一种语言的标题。" };
  if (!fields.body_zh.trim() && !fields.body_en.trim()) return { error: "至少填写一种语言的正文。" };
  if (!isSafeMediaUrl(fields.cover)) return { error: "封面地址只能是站内图片或 http/https 链接。" };

  let collectionId = existing?.collection_id ?? null;
  if (body.collection_id !== undefined) {
    if (body.collection_id === null || body.collection_id === "" || body.collection_id === 0) {
      collectionId = null;
    } else {
      const candidate = Number(body.collection_id);
      if (!Number.isInteger(candidate) || candidate <= 0 || !db.prepare("SELECT id FROM collections WHERE id = ?").get(candidate)) {
        return { error: "所选合集不存在。" };
      }
      collectionId = candidate;
    }
  }

  const providedSlug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : existing?.slug || "";
  let slug;
  if (providedSlug) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(providedSlug) || providedSlug.length > 80) {
      return { error: "链接别名只能使用小写英文字母、数字和连字符，最长 80 个字符。" };
    }
    const duplicate = db.prepare("SELECT id FROM articles WHERE slug = ?").get(providedSlug);
    if (duplicate && Number(duplicate.id) !== Number(existing?.id || 0)) {
      return { error: "这个链接别名已经被另一篇文章使用了。" };
    }
    slug = providedSlug;
  } else {
    const base =
      slugifyAscii(fields.title_en) ||
      slugifyAscii(fields.title_zh) ||
      `note-${dateSlugStamp()}`;
    slug = uniqueSlug(base, existing?.id ?? null);
  }

  return { fields: { ...fields, slug, collection_id: collectionId } };
}

function listPublished() {
  return db
    .prepare("SELECT * FROM articles WHERE status = 'published' AND deleted_at IS NULL ORDER BY COALESCE(published_at, updated_at) DESC, id DESC")
    .all()
    .map(parseArticleRow);
}

function listAllArticles() {
  return db
    .prepare("SELECT * FROM articles WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC")
    .all()
    .map(parseArticleRow);
}

function listTrashedArticles() {
  return db
    .prepare("SELECT * FROM articles WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC, id DESC")
    .all()
    .map(parseArticleRow);
}

function collectionCounts() {
  return db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM articles a
                WHERE a.collection_id = c.id AND a.deleted_at IS NULL) AS article_count
         FROM collections c
        ORDER BY c.sort_order ASC, c.id ASC`,
    )
    .all()
    .map((row) => ({ ...row, id: Number(row.id), sort_order: Number(row.sort_order), article_count: Number(row.article_count) }));
}

function collectionName(row, lang) {
  if (lang === "en") return row.name_en || row.name_zh || row.slug;
  return row.name_zh || row.name_en || row.slug;
}

function findCollectionBySlug(slug) {
  const clean = typeof slug === "string" ? slug.trim() : "";
  if (!clean) return null;
  return db.prepare("SELECT * FROM collections WHERE slug = ?").get(clean) || null;
}

function collectionForArticle(article, lang) {
  if (!article?.collection_id) return null;
  const row = db.prepare("SELECT id, slug, name_zh, name_en FROM collections WHERE id = ?").get(article.collection_id);
  if (!row) return null;
  return { slug: row.slug, name: collectionName(row, lang) };
}

function normalizeCollectionPayload(body, existing = null) {
  const value = (key, fallback = "") =>
    typeof body[key] === "string" ? body[key].trim() : existing?.[key] ?? fallback;
  const nameZh = value("name_zh");
  const nameEn = value("name_en");
  if (!nameZh && !nameEn) return { error: "至少填写一种语言的合集名称。" };
  if (nameZh.length > 80 || nameEn.length > 80) return { error: "合集名称最多 80 个字符。" };
  const descriptionZh = value("description_zh");
  const descriptionEn = value("description_en");
  if (descriptionZh.length > 400 || descriptionEn.length > 400) return { error: "合集描述最多 400 个字符。" };

  let sortOrder = existing?.sort_order ?? 0;
  if (body.sort_order !== undefined && body.sort_order !== "") {
    const parsed = Number(body.sort_order);
    if (!Number.isFinite(parsed)) return { error: "排序必须是数字。" };
    sortOrder = Math.trunc(parsed);
  }

  let slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : existing?.slug || "";
  if (slug) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) {
      return { error: "合集别名只能使用小写英文字母、数字和连字符，最长 80 个字符。" };
    }
    const duplicate = db.prepare("SELECT id FROM collections WHERE slug = ?").get(slug);
    if (duplicate && Number(duplicate.id) !== Number(existing?.id || 0)) {
      return { error: "这个合集别名已经被使用了。" };
    }
  } else {
    const base = slugifyAscii(nameEn) || slugifyAscii(nameZh) || `collection-${Date.now().toString(36)}`;
    slug = base.slice(0, 72);
    let n = 2;
    while (db.prepare("SELECT id FROM collections WHERE slug = ?").get(slug)) {
      slug = `${base.slice(0, 66)}-${n}`;
      n += 1;
      if (n > 500) return { error: "无法生成合集别名，请手动填写。" };
    }
  }

  return {
    fields: {
      slug,
      name_zh: nameZh,
      name_en: nameEn,
      description_zh: descriptionZh,
      description_en: descriptionEn,
      sort_order: sortOrder,
    },
  };
}

function parseRevisionRow(row) {
  let tags = [];
  try {
    const parsed = JSON.parse(row.tags || "[]");
    if (Array.isArray(parsed)) tags = parsed.filter((tag) => typeof tag === "string");
  } catch {
    tags = [];
  }
  return {
    id: Number(row.id),
    article_id: Number(row.article_id),
    title_zh: row.title_zh || "",
    title_en: row.title_en || "",
    excerpt_zh: row.excerpt_zh || "",
    excerpt_en: row.excerpt_en || "",
    body_zh: row.body_zh || "",
    body_en: row.body_en || "",
    cover: row.cover || "",
    tags,
    status: row.status || "draft",
    reason: row.reason || "",
    created_at: row.created_at,
  };
}

const MAX_REVISIONS = 30;

/**
 * Keep a snapshot of the article as it was before an edit/restore. Only the
 * newest 30 snapshots per article are kept.
 */
function recordRevision(article, reason = "编辑前自动备份") {
  if (!article?.id) return;
  db.prepare(
    `INSERT INTO article_revisions
      (article_id, title_zh, title_en, excerpt_zh, excerpt_en, body_zh, body_en, cover, tags, status, reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    article.id,
    article.title_zh || "",
    article.title_en || "",
    article.excerpt_zh || "",
    article.excerpt_en || "",
    article.body_zh || "",
    article.body_en || "",
    article.cover || "",
    JSON.stringify(Array.isArray(article.tags) ? article.tags : []),
    article.status || "draft",
    reason,
    nowIso(),
  );
  db.prepare(
    `DELETE FROM article_revisions
     WHERE article_id = ?
       AND id NOT IN (SELECT id FROM article_revisions WHERE article_id = ? ORDER BY id DESC LIMIT ?)`,
  ).run(article.id, article.id, MAX_REVISIONS);
}

function articleContentChanged(existing, fields) {
  return (
    existing.slug !== fields.slug ||
    existing.status !== fields.status ||
    (existing.collection_id ?? null) !== (fields.collection_id ?? null) ||
    existing.title_zh !== fields.title_zh ||
    existing.title_en !== fields.title_en ||
    existing.excerpt_zh !== fields.excerpt_zh ||
    existing.excerpt_en !== fields.excerpt_en ||
    existing.body_zh !== fields.body_zh ||
    existing.body_en !== fields.body_en ||
    existing.cover !== fields.cover ||
    JSON.stringify(existing.tags || []) !== JSON.stringify(fields.tags || [])
  );
}

function listMessages() {
  return db
    .prepare("SELECT id, ref, name, contact, kind, content, locale, source, status, admin_note, created_at FROM messages ORDER BY created_at DESC, id DESC")
    .all()
    .map((row) => ({ ...row, id: Number(row.id) }));
}

/**
 * Warm the cache in the background when an article is published. Visitors
 * normally hit the cache immediately; if this fails the first visit simply
 * triggers the same translation (or falls back to the original text).
 */
function warmTranslations(article) {
  if (!article || article.status !== "published") return;
  for (const target of ["zh", "en"]) {
    void localizeArticle(article, target, { includeBody: true }).catch(() => {});
  }
}

function getMessage(id) {
  const row = db
    .prepare("SELECT id, ref, name, contact, kind, content, locale, source, status, admin_note, created_at FROM messages WHERE id = ?")
    .get(id);
  return row ? { ...row, id: Number(row.id) } : null;
}

function makeMessageRef() {
  const d = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  const datePart = `${String(d.getUTCFullYear()).slice(-2)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}`;
  for (let i = 0; i < 12; i += 1) {
    const ref = `GF-${datePart}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    if (!db.prepare("SELECT 1 FROM messages WHERE ref = ?").get(ref)) return ref;
  }
  return `GF-${datePart}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

/* --------------------------------------------------------------------------
   Auth API
   -------------------------------------------------------------------------- */

app.post("/api/auth/login", sameOrigin, noStore, (req, res) => {
  const limit = loginLimiter.check(clientIp(req));
  if (!limit.ok) {
    res.setHeader("Retry-After", String(limit.retryAfter));
    return res.status(429).json({ ok: false, error: "登录尝试有点频繁，请稍后再试。" });
  }
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!username || !password) {
    return res.status(400).json({ ok: false, error: "请输入账号和密码。" });
  }
  const user = db.prepare("SELECT id, username, password_hash FROM users WHERE username = ?").get(username);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ ok: false, error: "账号或密码不正确。" });
  }
  const { token, expires } = createSession(Number(user.id));
  res.cookie(env.sessionCookie, token, sessionCookieOptions(req, expires));
  loginLimiter.reset(clientIp(req));
  return res.json({ ok: true, user: publicUser(user) });
});

app.post("/api/auth/logout", sameOrigin, noStore, (req, res) => {
  destroySessionFromRequest(req);
  res.clearCookie(env.sessionCookie, clearSessionCookieOptions(req));
  res.json({ ok: true });
});

app.get("/api/auth/me", noStore, (req, res) => {
  const user = getUserFromRequest(req);
  // A session probe: unauthenticated is a normal state, not a failed request.
  if (!user) return res.json({ ok: true, user: null });
  return res.json({ ok: true, user: publicUser(user) });
});

/* Password recovery with the admin's security question. */
app.get("/api/auth/recovery", noStore, (req, res) => {
  const limit = recoveryLimiter.check(clientIp(req));
  if (!limit.ok) {
    res.setHeader("Retry-After", String(limit.retryAfter));
    return res.status(429).json({ ok: false, error: "尝试有点频繁，请稍后再试。" });
  }
  const username = typeof req.query?.username === "string" ? req.query.username.trim() : "";
  if (!username) return res.status(400).json({ ok: false, error: "请输入账号。" });
  const user = db.prepare("SELECT security_question FROM users WHERE username = ?").get(username);
  if (!user || !user.security_question) {
    return res.status(404).json({ ok: false, error: "这个账号没有设置密保问题，无法通过密保找回。" });
  }
  return res.json({ ok: true, question: user.security_question });
});

app.post("/api/auth/recovery", sameOrigin, noStore, (req, res) => {
  const limit = recoveryLimiter.check(clientIp(req));
  if (!limit.ok) {
    res.setHeader("Retry-After", String(limit.retryAfter));
    return res.status(429).json({ ok: false, error: "尝试有点频繁，请稍后再试。" });
  }
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const answer = typeof req.body?.answer === "string" ? req.body.answer.trim() : "";
  const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
  if (!username || !answer) return res.status(400).json({ ok: false, error: "请填写账号和密保答案。" });
  if (newPassword.length < 8) return res.status(400).json({ ok: false, error: "新密码至少 8 位。" });
  if (newPassword.length > 128) return res.status(400).json({ ok: false, error: "新密码太长。" });
  const user = db
    .prepare("SELECT id, security_question, security_answer_hash FROM users WHERE username = ?")
    .get(username);
  if (!user || !user.security_question || !user.security_answer_hash || !verifyPassword(answer, user.security_answer_hash)) {
    return res.status(400).json({ ok: false, error: "密保答案不正确。" });
  }
  db.prepare("UPDATE users SET password_hash = ?, security_updated_at = ?, updated_at = ? WHERE id = ?").run(
    hashPassword(newPassword),
    nowIso(),
    nowIso(),
    user.id,
  );
  destroyAllSessionsForUser(Number(user.id));
  res.clearCookie(env.sessionCookie, clearSessionCookieOptions(req));
  recoveryLimiter.reset(clientIp(req));
  return res.json({ ok: true });
});

app.post("/api/auth/password", sameOrigin, noStore, requireAdmin, (req, res) => {
  const current = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
  const next = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
  if (next.length < 8) return res.status(400).json({ ok: false, error: "新密码至少 8 位。" });
  if (next.length > 128) return res.status(400).json({ ok: false, error: "新密码太长。" });
  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user.id);
  if (!row || !verifyPassword(current, row.password_hash)) {
    return res.status(400).json({ ok: false, error: "当前密码不正确。" });
  }
  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hashPassword(next), nowIso(), req.user.id);
  return res.json({ ok: true });
});

app.post("/api/auth/username", sameOrigin, noStore, requireAdmin, (req, res) => {
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
  if (!username) return res.status(400).json({ ok: false, error: "请输入新账号名。" });
  if (!/^[A-Za-z0-9._-]{3,32}$/.test(username)) {
    return res.status(400).json({ ok: false, error: "账号名需为 3–32 位字母、数字、点、下划线或短横线。" });
  }
  if (!currentPassword) return res.status(400).json({ ok: false, error: "请输入当前密码确认。" });
  const row = db.prepare("SELECT id, username, password_hash FROM users WHERE id = ?").get(req.user.id);
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    return res.status(400).json({ ok: false, error: "当前密码不正确。" });
  }
  if (row.username === username) {
    return res.status(400).json({ ok: false, error: "新账号名与当前账号一致，没有需要保存的修改。" });
  }
  const taken = db
    .prepare("SELECT id FROM users WHERE lower(username) = lower(?) AND id != ?")
    .get(username, req.user.id);
  if (taken) return res.status(409).json({ ok: false, error: "这个账号名已经被使用，请换一个。" });
  db.prepare("UPDATE users SET username = ?, updated_at = ? WHERE id = ?").run(username, nowIso(), req.user.id);
  return res.json({ ok: true, user: { id: Number(row.id), username } });
});

app.get("/api/admin/security-question", noStore, requireAdmin, (req, res) => {
  const row = db.prepare("SELECT security_question FROM users WHERE id = ?").get(req.user.id);
  const question = row?.security_question || "";
  res.json({ ok: true, configured: Boolean(question), question });
});

app.put("/api/admin/security-question", sameOrigin, noStore, requireAdmin, (req, res) => {
  const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
  const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
  const answer = typeof req.body?.answer === "string" ? req.body.answer.trim() : "";
  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user.id);
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    return res.status(400).json({ ok: false, error: "当前密码不正确。" });
  }
  const now = nowIso();
  if (!question && !answer) {
    db.prepare("UPDATE users SET security_question = '', security_answer_hash = '', security_updated_at = ?, updated_at = ? WHERE id = ?").run(
      now,
      now,
      req.user.id,
    );
    return res.json({ ok: true, configured: false, question: "" });
  }
  if (!question || !answer) {
    return res.status(400).json({ ok: false, error: "请同时填写密保问题和答案。" });
  }
  if (question.length < 4 || question.length > 120) {
    return res.status(400).json({ ok: false, error: "密保问题需要 4–120 个字符。" });
  }
  if (answer.length < 2 || answer.length > 80) {
    return res.status(400).json({ ok: false, error: "密保答案需要 2–80 个字符。" });
  }
  db.prepare("UPDATE users SET security_question = ?, security_answer_hash = ?, security_updated_at = ?, updated_at = ? WHERE id = ?").run(
    question,
    hashPassword(answer),
    now,
    now,
    req.user.id,
  );
  return res.json({ ok: true, configured: true, question });
});

app.get("/api/admin/site-content", noStore, requireAdmin, (req, res) => {
  res.json({ ok: true, settings: getSiteSettings() });
});

app.put("/api/admin/site-content", sameOrigin, noStore, requireAdmin, (req, res) => {
  const settings = saveSiteSettings(req.body || {});
  res.json({ ok: true, settings });
});

app.get("/api/site-content.js", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.type("application/javascript").send(siteContentScript());
});

app.get("/api/site-content", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ ok: true, settings: getSiteSettings() });
});

/* --------------------------------------------------------------------------
   Admin API: article collections
   -------------------------------------------------------------------------- */

app.get("/api/admin/collections", noStore, requireAdmin, (req, res) => {
  res.json({ ok: true, collections: collectionCounts() });
});

app.post("/api/admin/collections", sameOrigin, noStore, requireAdmin, (req, res) => {
  const normalized = normalizeCollectionPayload(req.body || {});
  if (normalized.error) return res.status(400).json({ ok: false, error: normalized.error });
  const f = normalized.fields;
  const now = nowIso();
  const result = db
    .prepare(
      `INSERT INTO collections (slug, name_zh, name_en, description_zh, description_en, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(f.slug, f.name_zh, f.name_en, f.description_zh, f.description_en, f.sort_order, now, now);
  const created = collectionCounts().find((item) => item.id === Number(result.lastInsertRowid));
  return res.status(201).json({ ok: true, collection: created });
});

app.put("/api/admin/collections/:id", sameOrigin, noStore, requireAdmin, (req, res) => {
  const existing = db.prepare("SELECT * FROM collections WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ ok: false, error: "合集不存在。" });
  const normalized = normalizeCollectionPayload(req.body || {}, existing);
  if (normalized.error) return res.status(400).json({ ok: false, error: normalized.error });
  const f = normalized.fields;
  db.prepare(
    `UPDATE collections SET slug = ?, name_zh = ?, name_en = ?, description_zh = ?, description_en = ?, sort_order = ?, updated_at = ?
     WHERE id = ?`,
  ).run(f.slug, f.name_zh, f.name_en, f.description_zh, f.description_en, f.sort_order, nowIso(), existing.id);
  const updated = collectionCounts().find((item) => item.id === Number(existing.id));
  return res.json({ ok: true, collection: updated });
});

app.delete("/api/admin/collections/:id", sameOrigin, noStore, requireAdmin, (req, res) => {
  const existing = db.prepare("SELECT id FROM collections WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ ok: false, error: "合集不存在。" });
  const cleared = db.prepare("UPDATE articles SET collection_id = NULL, updated_at = ? WHERE collection_id = ?").run(nowIso(), existing.id);
  db.prepare("DELETE FROM collections WHERE id = ?").run(existing.id);
  return res.json({ ok: true, cleared_articles: Number(cleared.changes || 0) });
});

/* --------------------------------------------------------------------------
   Admin API: articles
   -------------------------------------------------------------------------- */

app.get("/api/admin/overview", noStore, requireAdmin, (req, res) => {
  const articles = listAllArticles();
  const trashed = listTrashedArticles();
  const messages = listMessages();
  res.json({
    ok: true,
    stats: {
      published: articles.filter((a) => a.status === "published").length,
      drafts: articles.filter((a) => a.status === "draft").length,
      trashed: trashed.length,
      unread: messages.filter((m) => m.status === "unread").length,
      messages: messages.length,
    },
    recentArticles: articles.slice(0, 4),
    recentMessages: messages.slice(0, 3),
  });
});

app.get("/api/admin/articles", noStore, requireAdmin, (req, res) => {
  res.json({ ok: true, articles: listAllArticles(), trash: listTrashedArticles() });
});

app.get("/api/admin/articles/:id", noStore, requireAdmin, (req, res) => {
  const row = db.prepare("SELECT * FROM articles WHERE id = ?").get(req.params.id);
  if (!row || row.deleted_at) return res.status(404).json({ ok: false, error: "文章不存在，或已在回收站中。" });
  return res.json({ ok: true, article: parseArticleRow(row) });
});

app.post("/api/admin/articles", sameOrigin, noStore, requireAdmin, (req, res) => {
  const normalized = normalizeArticlePayload(req.body || {});
  if (normalized.error) return res.status(400).json({ ok: false, error: normalized.error });
  const f = normalized.fields;
  const now = nowIso();
  const publishedAt = f.status === "published" ? now : null;
  const result = db
    .prepare(
      `INSERT INTO articles
        (slug, status, title_zh, title_en, excerpt_zh, excerpt_en, body_zh, body_en, cover, tags, collection_id, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      f.slug,
      f.status,
      f.title_zh,
      f.title_en,
      f.excerpt_zh,
      f.excerpt_en,
      f.body_zh,
      f.body_en,
      f.cover,
      JSON.stringify(f.tags),
      f.collection_id,
      publishedAt,
      now,
      now,
    );
  const article = parseArticleRow(db.prepare("SELECT * FROM articles WHERE id = ?").get(Number(result.lastInsertRowid)));
  warmTranslations(article);
  res.status(201).json({ ok: true, article });
});

app.put("/api/admin/articles/:id", sameOrigin, noStore, requireAdmin, (req, res) => {
  const existingRow = db.prepare("SELECT * FROM articles WHERE id = ?").get(req.params.id);
  if (!existingRow) return res.status(404).json({ ok: false, error: "文章不存在。" });
  if (existingRow.deleted_at) return res.status(409).json({ ok: false, error: "这篇文章在回收站里，请先恢复再编辑。" });
  const existing = parseArticleRow(existingRow);
  const normalized = normalizeArticlePayload(req.body || {}, existing);
  if (normalized.error) return res.status(400).json({ ok: false, error: normalized.error });
  const f = normalized.fields;
  const now = nowIso();
  let publishedAt = existing.published_at;
  if (f.status === "published" && !publishedAt) publishedAt = now;
  if (f.status !== "published") publishedAt = null;
  if (articleContentChanged(existing, f)) recordRevision(existing, "编辑前自动备份");
  db.prepare(
    `UPDATE articles SET
      slug = ?, status = ?, title_zh = ?, title_en = ?, excerpt_zh = ?, excerpt_en = ?,
      body_zh = ?, body_en = ?, cover = ?, tags = ?, collection_id = ?, published_at = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    f.slug,
    f.status,
    f.title_zh,
    f.title_en,
    f.excerpt_zh,
    f.excerpt_en,
    f.body_zh,
    f.body_en,
    f.cover,
    JSON.stringify(f.tags),
    f.collection_id,
    publishedAt,
    now,
    existing.id,
  );
  const article = parseArticleRow(db.prepare("SELECT * FROM articles WHERE id = ?").get(existing.id));
  warmTranslations(article);
  res.json({ ok: true, article });
});

app.get("/api/admin/articles/:id/revisions", noStore, requireAdmin, (req, res) => {
  const row = db.prepare("SELECT id, deleted_at FROM articles WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ ok: false, error: "文章不存在。" });
  if (row.deleted_at) return res.status(409).json({ ok: false, error: "文章在回收站里，请先恢复再查看历史版本。" });
  const revisions = db
    .prepare("SELECT * FROM article_revisions WHERE article_id = ? ORDER BY id DESC")
    .all(req.params.id)
    .map(parseRevisionRow);
  return res.json({ ok: true, revisions, max_revisions: MAX_REVISIONS });
});

app.post("/api/admin/articles/:id/revisions/:revisionId/restore", sameOrigin, noStore, requireAdmin, (req, res) => {
  const row = db.prepare("SELECT * FROM articles WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ ok: false, error: "文章不存在。" });
  if (row.deleted_at) return res.status(409).json({ ok: false, error: "文章在回收站里，请先恢复再恢复历史版本。" });
  const revisionRow = db
    .prepare("SELECT * FROM article_revisions WHERE id = ? AND article_id = ?")
    .get(req.params.revisionId, req.params.id);
  if (!revisionRow) return res.status(404).json({ ok: false, error: "这个历史版本不存在或已被清理。" });
  const existing = parseArticleRow(row);
  const revision = parseRevisionRow(revisionRow);
  // Back up what is live right now, so restoring a version can itself be undone.
  recordRevision(existing, "恢复历史版本前自动备份");
  db.prepare(
    `UPDATE articles SET
      title_zh = ?, title_en = ?, excerpt_zh = ?, excerpt_en = ?,
      body_zh = ?, body_en = ?, cover = ?, tags = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    revision.title_zh,
    revision.title_en,
    revision.excerpt_zh,
    revision.excerpt_en,
    revision.body_zh,
    revision.body_en,
    revision.cover,
    JSON.stringify(revision.tags || []),
    nowIso(),
    existing.id,
  );
  const article = parseArticleRow(db.prepare("SELECT * FROM articles WHERE id = ?").get(existing.id));
  warmTranslations(article);
  res.json({ ok: true, article, restored_from: revision.id });
});

app.post("/api/admin/articles/:id/restore", sameOrigin, noStore, requireAdmin, (req, res) => {
  const row = db.prepare("SELECT * FROM articles WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ ok: false, error: "文章不存在，可能已被彻底删除。" });
  if (!row.deleted_at) {
    return res.json({ ok: true, article: parseArticleRow(row), already_active: true });
  }
  db.prepare("UPDATE articles SET deleted_at = NULL, updated_at = ? WHERE id = ?").run(nowIso(), row.id);
  const article = parseArticleRow(db.prepare("SELECT * FROM articles WHERE id = ?").get(row.id));
  warmTranslations(article);
  return res.json({ ok: true, article, restored: true });
});

app.delete("/api/admin/articles/:id", sameOrigin, noStore, requireAdmin, (req, res) => {
  const row = db.prepare("SELECT * FROM articles WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ ok: false, error: "文章不存在。" });
  if (!row.deleted_at) {
    const now = nowIso();
    db.prepare("UPDATE articles SET deleted_at = ?, updated_at = ? WHERE id = ?").run(now, now, row.id);
    return res.json({ ok: true, trashed: true, article: parseArticleRow(db.prepare("SELECT * FROM articles WHERE id = ?").get(row.id)) });
  }
  // A second delete (from the recycle bin) permanently purges the article.
  db.prepare("DELETE FROM articles WHERE id = ?").run(row.id);
  return res.json({ ok: true, purged: true, id: Number(row.id) });
});

app.delete("/api/admin/trash", sameOrigin, noStore, requireAdmin, (req, res) => {
  const result = db.prepare("DELETE FROM articles WHERE deleted_at IS NOT NULL").run();
  return res.json({ ok: true, deleted: Number(result.changes || 0) });
});

app.post("/api/admin/preview", sameOrigin, noStore, requireAdmin, (req, res) => {
  const markdown = typeof req.body?.markdown === "string" ? req.body.markdown : "";
  res.json({ ok: true, html: renderMarkdown(markdown) });
});

/* --------------------------------------------------------------------------
   Admin API: image uploads
   -------------------------------------------------------------------------- */

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowed.has(file.mimetype)) {
      return cb(new Error("UNSUPPORTED_IMAGE"));
    }
    return cb(null, true);
  },
});

app.post("/api/admin/uploads", sameOrigin, noStore, requireAdmin, (req, res, next) => {
  upload.single("image")(req, res, async (error) => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ ok: false, error: "图片超过 12MB，请先压缩一下再上传。" });
      }
      if (error.message === "UNSUPPORTED_IMAGE") {
        return res.status(400).json({ ok: false, error: "只支持 JPG、PNG 或 WebP 图片。" });
      }
      return next(error);
    }
    if (!req.file) return res.status(400).json({ ok: false, error: "没有收到图片文件。" });
    try {
      const d = new Date();
      const folder = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}`;
      const targetDir = path.join(paths.uploadsDir, folder);
      fs.mkdirSync(targetDir, { recursive: true });
      const filename = `${crypto.randomBytes(8).toString("hex")}.webp`;
      const output = path.join(targetDir, filename);
      const info = await sharp(req.file.buffer)
        .rotate()
        .resize({ width: 2200, height: 2200, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 84 })
        .toFile(output);
      const url = `/uploads/${folder}/${filename}`;
      const now = nowIso();
      db.prepare(
        "INSERT INTO uploads (filename, url, original_name, mime, size, width, height, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ).run(filename, url, req.file.originalname || "image", "image/webp", info.size, info.width, info.height, now);
      return res.status(201).json({ ok: true, url, width: info.width, height: info.height, size: info.size });
    } catch (err) {
      console.error("[upload] failed:", err);
      return res.status(500).json({ ok: false, error: "图片处理失败，请换一张再试。" });
    }
  });
});

/* --------------------------------------------------------------------------
   Admin API: messages
   -------------------------------------------------------------------------- */

app.get("/api/admin/messages", noStore, requireAdmin, (req, res) => {
  res.json({ ok: true, messages: listMessages(), kinds: kindLabels.zh });
});

app.patch("/api/admin/messages/:id", sameOrigin, noStore, requireAdmin, (req, res) => {
  const existing = getMessage(req.params.id);
  if (!existing) return res.status(404).json({ ok: false, error: "留言不存在。" });
  const body = req.body || {};
  const nextStatus = body.status === undefined ? existing.status : body.status;
  if (!["unread", "read", "archived"].includes(nextStatus)) {
    return res.status(400).json({ ok: false, error: "状态不正确。" });
  }
  let note = existing.admin_note;
  if (body.admin_note !== undefined) {
    if (typeof body.admin_note !== "string" || body.admin_note.length > 2000) {
      return res.status(400).json({ ok: false, error: "备注最多 2000 个字符。" });
    }
    note = body.admin_note.trim();
  }
  db.prepare("UPDATE messages SET status = ?, admin_note = ? WHERE id = ?").run(nextStatus, note, existing.id);
  res.json({ ok: true, message: getMessage(existing.id) });
});

app.post("/api/admin/messages/read-all", sameOrigin, noStore, requireAdmin, (req, res) => {
  const result = db.prepare("UPDATE messages SET status = 'read' WHERE status = 'unread'").run();
  res.json({ ok: true, changed: Number(result.changes || 0) });
});

app.delete("/api/admin/messages/:id", sameOrigin, noStore, requireAdmin, (req, res) => {
  const existing = db.prepare("SELECT id FROM messages WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ ok: false, error: "留言不存在。" });
  db.prepare("DELETE FROM messages WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

/* --------------------------------------------------------------------------
   Public message API (write-only; reads require admin login)
   -------------------------------------------------------------------------- */

app.post("/api/messages", sameOrigin, noStore, (req, res) => {
  const body = req.body || {};
  const locale = normalizeLang(body.locale);
  const fail = (status, key) => res.status(status).json({ ok: false, error: formError(locale, key) });
  if (typeof body.company === "string" && body.company.trim()) {
    return fail(400, "badRequest");
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const contact = typeof body.contact === "string" ? body.contact.trim() : "";
  const kind = typeof body.kind === "string" ? body.kind : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const consent = body.consent === true;
  const allowedKinds = ["request", "feedback", "collab", "other"];
  if (!name) return res.status(400).json({ ok: false, error: formError(locale, "nameRequired"), field: "name" });
  if (name.length > 40) return res.status(400).json({ ok: false, error: formError(locale, "nameTooLong"), field: "name" });
  if (contact.length > 120) return res.status(400).json({ ok: false, error: formError(locale, "contactTooLong"), field: "contact" });
  if (!allowedKinds.includes(kind)) return res.status(400).json({ ok: false, error: formError(locale, "kindInvalid"), field: "kind" });
  if (content.length < 5) return res.status(400).json({ ok: false, error: formError(locale, "contentShort"), field: "content" });
  if (content.length > 2000) return res.status(400).json({ ok: false, error: formError(locale, "contentLong"), field: "content" });
  if (!consent) return res.status(400).json({ ok: false, error: formError(locale, "consentRequired"), field: "consent" });
  if (typeof body.source === "string" && body.source.length > 240) {
    return fail(400, "badRequest");
  }

  const ip = clientIp(req);
  const limit = messageLimiter.check(hashIp(ip));
  if (!limit.ok) {
    res.setHeader("Retry-After", String(limit.retryAfter));
    return res.status(429).json({ ok: false, error: formError(locale, "rateLimited") });
  }

  const source = typeof body.source === "string" && body.source.startsWith("/") ? body.source.slice(0, 240) : "";
  const ref = makeMessageRef();
  const now = nowIso();
  db.prepare(
    `INSERT INTO messages (ref, name, contact, kind, content, locale, source, status, admin_note, ip_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'unread', '', ?, ?)`,
  ).run(ref, name, contact, kind, content, locale, source, hashIp(ip), now);
  return res.status(201).json({ ok: true, ref });
});

/* --------------------------------------------------------------------------
   Public pages (server-rendered)
   -------------------------------------------------------------------------- */

function pageLanguage(req) {
  return req.path === "/en" || req.path.startsWith("/en/") ? "en" : "zh";
}

const ARTICLE_PAGE_SIZE = 7;

function publishedCollections(lang) {
  const published = listPublished();
  const counts = new Map();
  for (const article of published) {
    if (article.collection_id) counts.set(article.collection_id, (counts.get(article.collection_id) || 0) + 1);
  }
  return collectionCounts().map((row) => ({
    slug: row.slug,
    name: collectionName(row, lang),
    count: counts.get(row.id) || 0,
  }));
}

function articleMatchesTerms(article, terms) {
  if (!terms.length) return true;
  const haystack = [
    article.title_zh,
    article.title_en,
    article.excerpt_zh,
    article.excerpt_en,
    article.body_zh,
    article.body_en,
    Array.isArray(article.tags) ? article.tags.join(" ") : "",
  ]
    .join("\n")
    .toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

async function sendArticleList(req, res, lang) {
  const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
  const rawCollection = typeof req.query.collection === "string" ? req.query.collection.trim() : "";
  const activeRow = findCollectionBySlug(rawCollection);
  const activeId = activeRow ? Number(activeRow.id) : null;
  const allPublished = listPublished();
  const filtered = allPublished.filter(
    (article) => (!activeId || article.collection_id === activeId) && articleMatchesTerms(article, terms),
  );
  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / ARTICLE_PAGE_SIZE));
  let page = Number.parseInt(typeof req.query.page === "string" ? req.query.page : "1", 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (page > pageCount) page = pageCount;
  const pageItems = filtered.slice((page - 1) * ARTICLE_PAGE_SIZE, page * ARTICLE_PAGE_SIZE);
  const articles = await localizeArticleList(pageItems, lang);
  sendPage(
    res,
    renderArticleListPage({
      lang,
      articles,
      collections: publishedCollections(lang),
      query,
      activeCollection: activeRow ? activeRow.slug : "",
      page,
      pageCount,
      total,
      totalPublished: allPublished.length,
    }),
  );
}

app.get(["/en", "/en/"], (req, res) => {
  res.redirect(302, "/?lang=en");
});

app.get(["/articles", "/articles/"], async (req, res) => {
  await sendArticleList(req, res, "zh");
});

app.get(["/en/articles", "/en/articles/"], async (req, res) => {
  await sendArticleList(req, res, "en");
});

app.get(["/articles/:slug", "/articles/:slug/"], async (req, res) => {
  const article = db
    .prepare("SELECT * FROM articles WHERE slug = ? AND status = 'published' AND deleted_at IS NULL")
    .get(req.params.slug);
  if (!article) {
    return sendPage(res, renderErrorPage({ lang: "zh" }), 404);
  }
  const display = await localizeArticle(parseArticleRow(article), "zh", { includeBody: true });
  return sendPage(res, renderArticlePage({ lang: "zh", article: display, collection: collectionForArticle(display, "zh") }));
});

app.get(["/en/articles/:slug", "/en/articles/:slug/"], async (req, res) => {
  const article = db
    .prepare("SELECT * FROM articles WHERE slug = ? AND status = 'published' AND deleted_at IS NULL")
    .get(req.params.slug);
  if (!article) {
    return sendPage(res, renderErrorPage({ lang: "en" }), 404);
  }
  const display = await localizeArticle(parseArticleRow(article), "en", { includeBody: true });
  return sendPage(res, renderArticlePage({ lang: "en", article: display, collection: collectionForArticle(display, "en") }));
});

app.get(["/contact", "/contact/"], (req, res) => {
  sendPage(res, renderContactPage({ lang: "zh" }));
});

app.get(["/en/contact", "/en/contact/"], (req, res) => {
  sendPage(res, renderContactPage({ lang: "en" }));
});

/* --------------------------------------------------------------------------
   Static assets + admin shell
   -------------------------------------------------------------------------- */

app.use(
  "/uploads",
  express.static(paths.uploadsDir, {
    fallthrough: false,
    index: false,
    maxAge: "7d",
    setHeaders(res) {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);

app.use(
  "/portal",
  express.static(path.join(paths.webDir, "portal"), {
    fallthrough: false,
    index: false,
    maxAge: "1h",
  }),
);

app.use(
  "/admin/assets",
  express.static(path.join(paths.webDir, "admin"), {
    fallthrough: false,
    index: false,
    maxAge: "1h",
  }),
);

app.get(["/admin", "/admin/"], (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  let html = fs.readFileSync(path.join(paths.webDir, "admin", "index.html"), "utf8");
  html = html.replaceAll("__ADMIN_VERSION__", assetVersion);
  res.type("html").send(html);
});

app.use(
  express.static(paths.siteDist, {
    index: false,
    maxAge: "1h",
    setHeaders(res, filePath) {
      if (filePath.endsWith("index.html")) res.setHeader("Cache-Control", "no-cache");
    },
  }),
);

app.get(["/", "/index.html"], (req, res) => {
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(paths.siteDist, "index.html"));
});

/* --------------------------------------------------------------------------
   404 / error handlers
   -------------------------------------------------------------------------- */

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ ok: false, error: "API 不存在。" });
  }
  const lang = req.path.startsWith("/en") ? "en" : "zh";
  return sendPage(res, renderErrorPage({ lang }), 404);
});

app.use((error, req, res, _next) => {
  if (res.headersSent) return;
  if (error?.status === 404 || error?.statusCode === 404) {
    if (req.path.startsWith("/api/")) {
      return res.status(404).json({ ok: false, error: "文件或接口不存在。" });
    }
    return res.status(404).type("text/plain; charset=utf-8").send("Not found");
  }
  console.error("[server error]", error);
  if (req.path.startsWith("/api/")) {
    if (error?.type === "entity.parse.failed") {
      return res.status(400).json({ ok: false, error: "请求内容不是有效的 JSON。" });
    }
    return res.status(500).json({ ok: false, error: "服务器开小差了，请稍后再试。" });
  }
  const lang = req.path.startsWith("/en") ? "en" : "zh";
  try {
    return sendPage(res, renderErrorPage({ lang, title: lang === "en" ? "Something went wrong." : "服务器开小差了。", message: lang === "en" ? "Please try again in a moment." : "请稍后再试。" }), 500);
  } catch {
    return res.status(500).type("text/plain").send("Server error");
  }
});

app.listen(env.port, env.host, () => {
  console.log(`\nDIY 机器人工房 · 本地演示`);
  console.log(`  网站入口:   http://${env.host}:${env.port}/`);
  console.log(`  工房日志:   http://${env.host}:${env.port}/articles`);
  console.log(`  留言入口:   http://${env.host}:${env.port}/contact`);
  console.log(`  后台入口:   http://${env.host}:${env.port}/admin`);
  const adminRow = db
    .prepare("SELECT username, password_hash FROM users ORDER BY id ASC LIMIT 1")
    .get();
  if (adminRow) {
    const defaultName = adminRow.username === env.adminUsername;
    const defaultPass = verifyPassword(env.adminPassword, adminRow.password_hash);
    if (defaultName && defaultPass) {
      console.log(`  演示账号:   ${env.adminUsername} / ${env.adminPassword}`);
    } else {
      console.log(
        `  后台账号:   ${adminRow.username}${
          defaultPass ? "（密码仍是默认值，建议登录后修改）" : "（已自定义，请用后台改过的账号和密码）"
        }`,
      );
    }
  }
  console.log(`  数据文件:   ${paths.dbPath}\n`);
});
