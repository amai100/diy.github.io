/**
 * Tiny bilingual runtime for the 3D workshop shell.
 * Content lives in site.ts (zh) / site.en.ts (en); UI labels use tr(zh, en).
 * The language is chosen once per page load, so switching reloads the page and
 * keeps the current hash/route; articles and contact pages use /en/... routes.
 */

export type Lang = "zh" | "en";

const STORAGE_KEY = "workshop_lang";

function detectBrowserLang(): Lang {
  try {
    const preferred =
      (Array.isArray(navigator.languages) && navigator.languages[0]) ||
      navigator.language ||
      "zh";
    return String(preferred).toLowerCase().startsWith("zh") ? "zh" : "en";
  } catch {
    return "zh";
  }
}

function readInitialLang(): Lang {
  let query: string | null = null;
  try {
    query = new URLSearchParams(window.location.search).get("lang");
  } catch {
    /* ignore malformed URL */
  }
  if (query === "en" || query === "zh") {
    setLang(query);
    return query;
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "zh" || stored === "en") return stored;
  } catch {
    /* private mode */
  }
  // First visit without an explicit choice: Chinese browsers see Chinese,
  // other browsers start in English. The toggle still overrides and persists.
  return detectBrowserLang();
}

export const lang: Lang = readInitialLang();
export const isEn: boolean = lang === "en";

/** Pick a UI string for the active language. */
export function tr(zh: string, en: string): string {
  return isEn ? en : zh;
}

export function setLang(next: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
}

export function journalHref(): string {
  // Relative links keep the 3D site working both at "/" (Node server) and
  // under the GitHub Pages project path /diy.github.io/.
  return isEn ? "./en/articles" : "./articles";
}

export function contactHref(): string {
  return isEn ? "./en/contact" : "./contact";
}

export function homeHref(): string {
  return isEn ? "?lang=en" : "./";
}

export function switchLangHref(target: Lang): string {
  return `?lang=${target}`;
}
