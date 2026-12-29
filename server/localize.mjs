/**
 * One-click bilingual display for articles.
 *
 * - If the requested language has manual content, it always wins.
 * - If that language is empty, the other language is machine-translated on
 *   demand and cached in `auto_translations` (keyed by a source hash, so edits
 *   automatically invalidate old translations).
 * - On any translation failure, the caller keeps the original-language
 *   fallback notice instead of breaking the page.
 */
import crypto from "node:crypto";
import { db, nowIso } from "./db.mjs";
import { makeExcerpt } from "./markdown.mjs";
import { translateMarkdown, translateText } from "./translate.mjs";

const inflight = new Map();

function hasTitle(article, lang) {
  return Boolean((article[`title_${lang}`] || "").trim());
}

function hasExcerpt(article, lang) {
  return Boolean((article[`excerpt_${lang}`] || "").trim());
}

function hasBody(article, lang) {
  return Boolean((article[`body_${lang}`] || "").trim());
}

/** Does the article have enough in the target language to show without auto translation? */
function hasCompleteTarget(article, targetLang, includeBody) {
  if (!hasTitle(article, targetLang)) return false;
  if (includeBody && !hasBody(article, targetLang)) return false;
  // List pages only need a title, but if there is no English body or excerpt
  // either, ask the translator for a localised excerpt instead of showing the
  // source-language one under an English title.
  if (!includeBody && !hasExcerpt(article, targetLang) && !hasBody(article, targetLang)) return false;
  return true;
}

function parseTags(json) {
  try {
    const parsed = JSON.parse(json || "[]");
    return Array.isArray(parsed) ? parsed.filter((tag) => typeof tag === "string") : [];
  } catch {
    return [];
  }
}

function sourceHash(article, sourceLang) {
  const payload = JSON.stringify({
    title: article[`title_${sourceLang}`] || "",
    excerpt: article[`excerpt_${sourceLang}`] || "",
    body: article[`body_${sourceLang}`] || "",
    tags: Array.isArray(article.tags) ? article.tags : [],
  });
  return crypto.createHash("sha256").update(payload).digest("hex");
}

function getCache(articleId, targetLang, hash) {
  const row = db
    .prepare("SELECT * FROM auto_translations WHERE article_id = ? AND target_lang = ?")
    .get(articleId, targetLang);
  if (!row || row.source_hash !== hash) return null;
  return {
    title: row.title || "",
    excerpt: row.excerpt || "",
    bodyMd: row.body_md || "",
    tags: parseTags(row.tags_json),
    bodyReady: Number(row.body_ready) === 1,
  };
}

function saveCache(articleId, targetLang, hash, meta, bodyMd = "", bodyReady = false) {
  const now = nowIso();
  db.prepare(
    `INSERT INTO auto_translations
      (article_id, target_lang, source_hash, title, excerpt, body_md, tags_json, body_ready, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(article_id, target_lang) DO UPDATE SET
       source_hash = excluded.source_hash,
       title = excluded.title,
       excerpt = excluded.excerpt,
       body_md = excluded.body_md,
       tags_json = excluded.tags_json,
       body_ready = excluded.body_ready,
       updated_at = excluded.updated_at`,
  ).run(
    articleId,
    targetLang,
    hash,
    meta.title || "",
    meta.excerpt || "",
    bodyMd || "",
    JSON.stringify(meta.tags || []),
    bodyReady ? 1 : 0,
    now,
    now,
  );
}

function updateBody(articleId, targetLang, hash, bodyMd) {
  db.prepare(
    `UPDATE auto_translations
     SET body_md = ?, body_ready = 1, source_hash = ?, updated_at = ?
     WHERE article_id = ? AND target_lang = ?`,
  ).run(bodyMd, hash, nowIso(), articleId, targetLang);
}

async function buildMeta(source, sourceLang, targetLang) {
  const sourceTitle = (source.title || "").trim();
  const sourceExcerpt = (source.excerpt || "").trim();
  const sourceTags = Array.isArray(source.tags) ? source.tags : [];
  const translateTags = Promise.all(
    sourceTags.map((tag) =>
      translateText(tag, sourceLang, targetLang).catch(() => tag),
    ),
  ).catch(() => sourceTags);
  const [title, excerpt, tags] = await Promise.all([
    sourceTitle ? translateText(sourceTitle, sourceLang, targetLang) : Promise.resolve(""),
    sourceExcerpt ? translateText(sourceExcerpt, sourceLang, targetLang) : Promise.resolve(""),
    translateTags,
  ]);
  return { title, excerpt, tags };
}

async function getAutoTranslation(article, targetLang, includeBody) {
  const sourceLang = targetLang === "en" ? "zh" : "en";
  if (!hasTitle(article, sourceLang) && !hasBody(article, sourceLang)) return null;

  const sourceTitle = (article[`title_${sourceLang}`] || "").trim();
  const sourceBody = article[`body_${sourceLang}`] || "";
  const sourceExcerpt = (article[`excerpt_${sourceLang}`] || "").trim() || makeExcerpt(sourceBody);
  const hash = sourceHash(article, sourceLang);
  const cacheKey = `${article.id}:${targetLang}:${hash}:${includeBody ? "full" : "meta"}`;
  if (inflight.has(cacheKey)) return inflight.get(cacheKey);

  const task = (async () => {
    let cache = getCache(article.id, targetLang, hash);
    if (!cache) {
      const meta = await buildMeta(
        { title: sourceTitle, excerpt: sourceExcerpt, tags: article.tags },
        sourceLang,
        targetLang,
      );
      if (!meta.title && !meta.excerpt && sourceTitle) {
        throw new Error("Translation provider returned empty metadata.");
      }
      cache = {
        title: meta.title || "",
        excerpt: meta.excerpt || "",
        tags: meta.tags || article.tags || [],
        bodyMd: "",
        bodyReady: false,
      };
      saveCache(article.id, targetLang, hash, cache, "", false);
    }

    let bodyMd = cache.bodyMd;
    let bodyReady = cache.bodyReady;
    if (includeBody && sourceBody && !bodyReady) {
      bodyMd = await translateMarkdown(sourceBody, sourceLang, targetLang);
      if (!bodyMd.trim()) throw new Error("Translation provider returned an empty body.");
      bodyReady = true;
      updateBody(article.id, targetLang, hash, bodyMd);
    }

    return {
      sourceLang,
      title: cache.title,
      excerpt: cache.excerpt,
      tags: cache.tags,
      bodyMd,
      bodyReady,
    };
  })();

  inflight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inflight.delete(cacheKey);
  }
}

/**
 * Return a display-ready copy of an article for targetLang.
 * Metadata flag `__auto` is consumed by templates (not by admin APIs).
 */
export async function localizeArticle(article, targetLang, { includeBody = true } = {}) {
  if (!article) return article;
  if (hasCompleteTarget(article, targetLang, includeBody)) return { ...article, __auto: null };
  const sourceLang = targetLang === "en" ? "zh" : "en";
  if (!hasTitle(article, sourceLang) && !hasBody(article, sourceLang)) return { ...article, __auto: null };

  try {
    const auto = await getAutoTranslation(article, targetLang, includeBody);
    if (!auto) return { ...article, __auto: null };
    // Fill only the fields the author has not written manually. This keeps a
    // half-written English title from suppressing translation of the Chinese
    // body (and vice versa).
    let usedAuto = false;
    const localized = {
      ...article,
      __auto: { translated: true, sourceLang: auto.sourceLang },
    };
    if (!hasTitle(article, targetLang) && auto.title) {
      localized[`title_${targetLang}`] = auto.title;
      usedAuto = true;
    }
    if (!hasExcerpt(article, targetLang) && auto.excerpt) {
      localized[`excerpt_${targetLang}`] = auto.excerpt;
      usedAuto = true;
    }
    if (includeBody && !hasBody(article, targetLang) && auto.bodyReady && auto.bodyMd) {
      localized[`body_${targetLang}`] = auto.bodyMd;
      usedAuto = true;
    }
    if (!usedAuto) return { ...article, __auto: null };
    if (Array.isArray(auto.tags) && auto.tags.length) localized.tags = auto.tags;
    return localized;
  } catch (error) {
    console.warn(`[i18n] auto-translate ${article.slug || article.id} → ${targetLang} failed: ${error.message}`);
    return {
      ...article,
      __auto: { translated: false, failed: true, sourceLang },
    };
  }
}

/** List-page variant: translate title/excerpt/tags but not the full body. */
export async function localizeArticleList(articles, targetLang) {
  return Promise.all(articles.map((article) => localizeArticle(article, targetLang, { includeBody: false })));
}
