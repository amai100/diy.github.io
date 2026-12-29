import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { paths } from "./config.mjs";

const files = [
  "portal/content.css",
  "portal/site.css",
  "portal/site.js",
  "admin/index.html",
  "admin/admin.css",
  "admin/admin.js",
];

const hash = crypto.createHash("sha256");
for (const relative of files) {
  try {
    hash.update(relative);
    hash.update(fs.readFileSync(path.join(paths.webDir, relative)));
  } catch {
    /* missing optional file */
  }
}

/** Cache-busting token appended to portal/admin CSS + JS URLs. */
export const assetVersion = hash.digest("hex").slice(0, 10);
