/**
 * Lightweight server-side translation for the one-click bilingual switch.
 *
 * Default provider: MyMemory's public translation API (no key needed, free
 * daily quota, max 500 characters per request). Results are cached by
 * localize.mjs, so an article is translated once per source revision.
 *
 * MVP only needs zh <-> en. To swap in a paid/LLM provider later, replace the
 * body of callMyMemory() and keep the translateText / translateMarkdown API.
 */

const ENDPOINT = "https://api.mymemory.translated.net/get";
const MAX_CHUNK = 450;
const LANG_CODE = { zh: "zh-CN", en: "en" };

export class TranslationError extends Error {
  constructor(message, code = "translate_error") {
    super(message);
    this.name = "TranslationError";
    this.code = code;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function decodeEntities(text) {
  const named = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };
  return String(text || "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    const key = entity.toLowerCase();
    if (key.startsWith("#x")) return String.fromCodePoint(Number.parseInt(key.slice(2), 16) || 32);
    if (key.startsWith("#")) return String.fromCodePoint(Number.parseInt(key.slice(1), 10) || 32);
    return named[key] ?? match;
  });
}

async function callMyMemory(text, sourceLang, targetLang) {
  if (!text.trim()) return "";
  if (text.length > 500) throw new TranslationError("Translation chunk is too long.", "chunk_too_long");
  const langpair = `${LANG_CODE[sourceLang] || sourceLang}|${LANG_CODE[targetLang] || targetLang}`;
  const params = new URLSearchParams({ q: text, langpair });
  if (process.env.MYMEMORY_EMAIL) params.set("de", process.env.MYMEMORY_EMAIL);
  const url = `${ENDPOINT}?${params.toString()}`;

  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "DIY-Workshop-Site/0.1 (translation cache)" },
        signal: AbortSignal.timeout(12000),
      });
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      const status = Number(data?.responseStatus);
      const translated = data?.responseData?.translatedText;
      if (data?.quotaFinished) {
        throw new TranslationError("Translation quota exhausted.", "quota");
      }
      if (!response.ok || status !== 200 || typeof translated !== "string" || !translated.trim()) {
        const details = data?.responseDetails || `HTTP ${response.status}`;
        if (/quota|limit|exceeded/i.test(details) && !/query length/i.test(details)) {
          throw new TranslationError(details, "quota");
        }
        throw new TranslationError(details, "provider_error");
      }
      return decodeEntities(translated).trim();
    } catch (error) {
      lastError = error;
      if (error instanceof TranslationError && error.code === "quota") throw error;
      if (attempt === 0) await sleep(400);
    }
  }
  if (lastError instanceof TranslationError) throw lastError;
  throw new TranslationError(lastError?.message || "Translation service is unavailable.", "network");
}

/** Split plain text into provider-sized pieces, preferring sentence boundaries. */
function splitPlainChunks(text, maxChars = MAX_CHUNK) {
  const source = String(text || "");
  if (source.length <= maxChars) return [source];
  const chunks = [];
  let rest = source;
  while (rest.length > maxChars) {
    const window = rest.slice(0, maxChars);
    let cut = -1;
    for (const mark of ["\n", "。", "！", "？", "；", ". ", "! ", "? ", "; ", "，", ", "]) {
      const at = window.lastIndexOf(mark);
      if (at > cut) cut = at + (mark.endsWith(" ") ? mark.length - 1 : 1);
    }
    if (cut < Math.floor(maxChars * 0.45)) cut = maxChars;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest) chunks.push(rest);
  return chunks;
}

/**
 * Translate plain text (titles, excerpts, tags, names). Long strings are
 * split into <=450-char chunks; results are joined with single spaces.
 */
export async function translateText(text, sourceLang, targetLang) {
  const raw = String(text ?? "");
  if (!raw.trim()) return "";
  const source = raw.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim();
  const chunks = splitPlainChunks(source, MAX_CHUNK);
  const translated = [];
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    translated.push(await callMyMemory(chunk, sourceLang, targetLang));
    await sleep(40);
  }
  return translated.join(" ").replace(/\s+/g, " ").trim();
}

const STANDALONE_MEDIA = [
  /^!\[[^\]]*\]\([^)]+\)$/,
  /^\[video\]\([^)]+\)$/i,
  /^https?:\/\/\S+$/i,
  /^\/(?:uploads|assets)\/\S+$/i,
];

function isMediaOnlyBlock(block) {
  const lines = block
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 && lines.every((line) => STANDALONE_MEDIA.some((pattern) => pattern.test(line)));
}

function stripLinePrefix(line) {
  const patterns = [
    /^(#{1,6}\s+)/,
    /^((?:>\s?)+)/,
    /^(\s*(?:[-*+]|\d+\.)\s+)/,
  ];
  for (const pattern of patterns) {
    const match = line.match(pattern);
    if (match) return { prefix: match[1], content: line.slice(match[1].length) };
  }
  return { prefix: "", content: line };
}

/** Protect inline code, images and URLs before chunking a very long line. */
function protectInline(text) {
  const saved = [];
  const put = (value) => `⟦${saved.push(value) - 1}⟧`;
  let out = text.replace(/`[^`\n]+`/g, (match) => put(match));
  out = out.replace(/!\[[^\]]*\]\([^)]+\)/g, (match) => put(match));
  out = out.replace(/https?:\/\/[^\s)<>]+/g, (match) => put(match));
  return { text: out, saved };
}

function restoreInline(text, saved) {
  return String(text).replace(/⟦(\d+)⟧/g, (match, index) => saved[Number(index)] ?? match);
}

async function translateInline(text, sourceLang, targetLang) {
  if (text.length <= MAX_CHUNK) return callMyMemory(text, sourceLang, targetLang);
  const { text: clean, saved } = protectInline(text);
  const chunks = splitPlainChunks(clean, 420);
  const parts = [];
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    parts.push(await callMyMemory(chunk, sourceLang, targetLang));
    await sleep(40);
  }
  return restoreInline(parts.join(" "), saved);
}

async function translateLongBlock(block, sourceLang, targetLang) {
  const lines = block.split("\n");
  const out = [];
  for (const line of lines) {
    if (!line.trim()) {
      out.push(line);
      continue;
    }
    if (STANDALONE_MEDIA.some((pattern) => pattern.test(line.trim()))) {
      out.push(line);
      continue;
    }
    const { prefix, content } = stripLinePrefix(line);
    if (!content.trim()) {
      out.push(line);
      continue;
    }
    out.push(prefix + (await translateInline(content, sourceLang, targetLang)));
  }
  return out.join("\n");
}

async function translateMarkdownSegment(segment, sourceLang, targetLang) {
  if (!segment.trim()) return segment;
  const leading = segment.match(/^\s*/)?.[0] || "";
  const trailing = segment.match(/\s*$/)?.[0] || "";
  if (!segment.trim()) return segment;
  const blocks = segment.trim().split(/\n{2,}/);
  const out = [];
  let group = [];
  let groupLength = 0;

  const flushGroup = async () => {
    if (!group.length) return;
    const joined = group.join("\n\n");
    out.push(await callMyMemory(joined, sourceLang, targetLang));
    group = [];
    groupLength = 0;
  };

  for (const block of blocks) {
    if (isMediaOnlyBlock(block)) {
      await flushGroup();
      out.push(block);
      continue;
    }
    if (block.length > MAX_CHUNK) {
      await flushGroup();
      out.push(await translateLongBlock(block, sourceLang, targetLang));
      continue;
    }
    if (groupLength + block.length + 2 > MAX_CHUNK) await flushGroup();
    group.push(block);
    groupLength += block.length + 2;
  }
  await flushGroup();
  return leading + out.join("\n\n") + trailing;
}

/**
 * Translate Markdown while keeping its structure usable: fenced code blocks
 * stay untouched, standalone images/video links stay untouched, and normal
 * prose blocks are sent to the provider in <=450-char groups.
 */
export async function translateMarkdown(markdown, sourceLang, targetLang) {
  const source = String(markdown ?? "").replace(/\r\n/g, "\n");
  if (!source.trim()) return "";
  const parts = source.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);
  const out = [];
  for (const part of parts) {
    if (!part) continue;
    if (/^(```|~~~)/.test(part)) {
      out.push(part);
      continue;
    }
    out.push(await translateMarkdownSegment(part, sourceLang, targetLang));
  }
  return out.join("");
}
