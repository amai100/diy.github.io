/**
 * Tiny HTML/URL helpers shared by the UI renderers.
 * All copy comes from siteContent; these helpers only escape and format it.
 */

export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Resolve a public asset path against Vite's base (works on project Pages). */
export function assetUrl(path: string | undefined | null): string {
  if (!path) return "";
  const raw = String(path).trim();
  if (/^(https?:|data:|mailto:|#)/i.test(raw)) return raw;
  const clean = raw.replace(/^\.?\//, "");
  const base = import.meta.env.BASE_URL || "./";
  return `${base}${clean}`;
}

export function isExternalHref(href: string | undefined | null): boolean {
  return /^https?:\/\//i.test(String(href ?? ""));
}

/** Attributes for a link: external links open in a new tab, safely. */
export function linkAttrs(href: string | undefined | null, external?: boolean): string {
  const url = String(href ?? "#");
  const safe = /^(https?:|mailto:|tel:)/i.test(url) ? url : "#";
  if (isExternalHref(safe) || external) {
    return ` href="${esc(safe)}" target="_blank" rel="noopener noreferrer"`;
  }
  return ` href="${esc(safe)}"`;
}

/** Split a plain-text block into paragraphs on blank lines (or single newlines). */
export function paragraphs(text: string | undefined | null): string {
  const raw = String(text ?? "").trim();
  if (!raw) return "";
  return raw
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${esc(line)}</p>`)
    .join("");
}

/** 3 → "03" (archive numbering). */
export function pad2(value: number): string {
  return String(Math.max(0, Math.trunc(value))).padStart(2, "0");
}

/** 1 → 一, 4 → 四 (used for “四条能力” style section titles). */
export function cnCount(value: number): string {
  const map = ["零", "一", "两", "三", "四", "五", "六", "七", "八", "九", "十"];
  return map[Math.max(0, Math.min(value, 10))] ?? String(value);
}

/** Turn a workspace hash into a clean anchor token. */
export function normaliseHash(hash: string): string {
  return hash.replace(/^#\/?/, "").replace(/\/+$/, "").trim();
}
