import { isEn } from "../i18n";

/**
 * Copy baked into 3D textures (monitor screens, paper tags, posters) cannot use
 * CSS or DOM language switching, so scene builders call sc() at build time and
 * the scene is rebuilt when the visitor changes language.
 */
export function sc(zh: string, en: string): string {
  return isEn ? en : zh;
}
