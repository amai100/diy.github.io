import MarkdownIt from "markdown-it";
import hljs from "highlight.js";
import sanitizeHtml from "sanitize-html";

const BILIBILI_RE =
  /^https?:\/\/(?:www\.|m\.)?bilibili\.com\/video\/(BV[0-9A-Za-z]+|av\d+)(?:[/?#][^\s]*)?$/i;
const DIRECT_VIDEO_RE = /^(?:(https?:\/\/[^\s]+?\.(?:mp4|webm|ogv)(?:\?[^\s]*)?)|\/(?:uploads|assets)\/[^\s]+?\.(?:mp4|webm|ogv)(?:\?[^\s]*)?)$/i;
const VIDEO_LINK_RE = /^\[video\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)$/i;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function extractVideoUrl(line) {
  const raw = line.trim();
  if (!raw) return null;
  const linkMatch = raw.match(VIDEO_LINK_RE);
  const candidate = linkMatch ? linkMatch[1] : raw;
  if (candidate.startsWith("<") && candidate.endsWith(">")) {
    return extractVideoUrl(candidate.slice(1, -1));
  }
  if (BILIBILI_RE.test(candidate)) return candidate;
  if (DIRECT_VIDEO_RE.test(candidate)) return candidate;
  return null;
}

function renderVideoBlock(url) {
  const bili = url.match(BILIBILI_RE);
  if (bili) {
    const id = bili[1];
    let page = "1";
    try {
      const parsed = new URL(url);
      page = parsed.searchParams.get("p") || "1";
      if (!/^\d{1,3}$/.test(page) || Number(page) < 1) page = "1";
    } catch {
      page = "1";
    }
    const params = new URLSearchParams();
    if (/^BV/i.test(id)) params.set("bvid", id);
    else params.set("aid", id.slice(2));
    params.set("page", page);
    params.set("high_quality", "1");
    params.set("danmaku", "0");
    const embedUrl = `https://player.bilibili.com/player.html?${params.toString()}`;
    const canonical = `https://www.bilibili.com/video/${id}/${page !== "1" ? `?p=${page}` : ""}`;
    return `<figure class="video-embed video-embed--bilibili">
      <div class="video-embed__frame">
        <iframe src="${escapeHtml(embedUrl)}" title="Bilibili video player" loading="lazy" allowfullscreen="allowfullscreen" frameborder="0" scrolling="no" referrerpolicy="strict-origin-when-cross-origin"></iframe>
      </div>
      <figcaption><span>VIDEO · BILIBILI</span><a href="${escapeHtml(canonical)}" target="_blank" rel="noopener noreferrer">在 B 站打开 / Open on Bilibili ↗</a></figcaption>
    </figure>`;
  }

  return `<figure class="video-embed video-embed--file">
    <video controls playsinline preload="metadata" src="${escapeHtml(url)}"></video>
    <figcaption><span>VIDEO · LOCAL</span></figcaption>
  </figure>`;
}

function videoPlugin(md) {
  md.block.ruler.before(
    "paragraph",
    "video_embed",
    (state, startLine, _endLine, silent) => {
      const start = state.bMarks[startLine] + state.tShift[startLine];
      const end = state.eMarks[startLine];
      const line = state.src.slice(start, end);
      const url = extractVideoUrl(line);
      if (!url) return false;
      if (silent) return true;
      const token = state.push("video_embed", "figure", 0);
      token.block = true;
      token.content = url;
      token.map = [startLine, startLine + 1];
      state.line = startLine + 1;
      return true;
    },
    { alt: ["paragraph", "reference", "blockquote", "list"] },
  );

  md.renderer.rules.video_embed = (tokens, idx) => `${renderVideoBlock(tokens[idx].content)}\n`;
}

export const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: false,
  typographer: false,
  highlight(str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return `<pre class="hljs"><code class="language-${escapeHtml(lang)}">${hljs.highlight(str, {
          language: lang,
          ignoreIllegals: true,
        }).value}</code></pre>`;
      } catch {
        /* fall through */
      }
    }
    return `<pre class="hljs"><code>${escapeHtml(str)}</code></pre>`;
  },
}).use(videoPlugin);

// Wrap fenced code blocks with a top-right copy button. Keep markdown-it's
// default <pre><code> structure untouched inside so line breaks/selection and
// horizontal scrolling continue to work.
md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx];
  const info = token.info ? md.utils.unescapeAll(token.info).trim() : "";
  const lang = info.split(/\s+/g)[0] || "";
  const copyButton = `<button class="code-copy" type="button" data-copy-code aria-label="复制代码" title="复制代码">复制</button>`;
  const highlighted = md.options.highlight ? md.options.highlight(token.content, lang) : `<pre class="hljs"><code>${escapeHtml(token.content)}</code></pre>`;
  return `<div class="code-block">${copyButton}${highlighted}</div>\n`;
};

const defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx].attrGet("href") || "";
  if (/^(?:https?:)?\/\//i.test(href)) {
    tokens[idx].attrSet("target", "_blank");
    tokens[idx].attrSet("rel", "noopener noreferrer");
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

const defaultImage =
  md.renderer.rules.image ||
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const src = token.attrGet("src") || "";
  if (/^(?:https?:)?\/\//i.test(src) || src.startsWith("/")) {
    token.attrSet("loading", "lazy");
    token.attrSet("decoding", "async");
  }
  return defaultImage(tokens, idx, options, env, self);
};

const SANITIZE_OPTIONS = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    "img",
    "h1",
    "h2",
    "figure",
    "figcaption",
    "iframe",
    "video",
    "source",
    "span",
    "div",
    "del",
    "button",
  ],
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    a: ["href", "name", "target", "rel", "title", "class"],
    img: ["src", "alt", "title", "width", "height", "loading", "decoding", "class"],
    code: ["class"],
    pre: ["class"],
    button: ["type", "class", "data-copy-code", "aria-label", "title"],
    span: ["class"],
    div: ["class"],
    figure: ["class"],
    figcaption: ["class"],
    iframe: [
      "src",
      "title",
      "width",
      "height",
      "loading",
      "allowfullscreen",
      "frameborder",
      "scrolling",
      "allow",
      "referrerpolicy",
    ],
    video: ["src", "controls", "playsinline", "preload", "poster", "width", "height", "class"],
    source: ["src", "type"],
    th: ["align"],
    td: ["align"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: {
    img: ["http", "https"],
    iframe: ["https"],
    video: ["http", "https"],
    source: ["http", "https"],
  },
  allowedIframeHostnames: ["player.bilibili.com"],
  allowProtocolRelative: false,
};

export function renderMarkdown(markdown) {
  // The page already shows the article title as its <h1>. If the author also
  // starts the Markdown with "# Title", drop that duplicate heading.
  const source = String(markdown || "").replace(/^\s*#\s+[^\n]*(?:\n+|$)/, "");
  return sanitizeHtml(md.render(source), SANITIZE_OPTIONS);
}

export function estimateReadingMinutes(markdown, lang = "zh") {
  const plain = String(markdown || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|\-]/g, " ");
  const cjk = (plain.match(/[\u3400-\u9fff]/g) || []).length;
  const words = (plain.replace(/[\u3400-\u9fff]/g, " ").match(/[A-Za-z0-9]+/g) || []).length;
  const minutes = lang === "en" ? words / 200 + cjk / 350 : cjk / 320 + words / 200;
  return Math.max(1, Math.round(minutes));
}

export function makeExcerpt(markdown, limit = 160) {
  const plain = String(markdown || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[\s>#*\-+\d.]+/gm, "")
    .replace(/[*_`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= limit) return plain;
  return `${plain.slice(0, limit).trim()}…`;
}

export const supportedVideo = {
  bilibili: BILIBILI_RE,
  direct: DIRECT_VIDEO_RE,
};
