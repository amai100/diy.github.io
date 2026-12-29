import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceDir = path.resolve(serverDir, "..");

export const paths = {
  serverDir,
  workspaceDir,
  siteDir: path.join(workspaceDir, "site"),
  siteDist: path.join(workspaceDir, "site", "dist"),
  dataDir: process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(serverDir, "data"),
  webDir: path.join(serverDir, "web"),
  seedAssetsDir: path.join(serverDir, "seed-assets"),
};

paths.uploadsDir = path.join(paths.dataDir, "uploads");
paths.dbPath = path.join(paths.dataDir, "workshop.db");

for (const dir of [paths.dataDir, paths.uploadsDir]) {
  fs.mkdirSync(dir, { recursive: true });
}

export const env = {
  port: Number(process.env.PORT || 4188),
  host: process.env.HOST || "127.0.0.1",
  adminUsername: process.env.ADMIN_USERNAME || "admin",
  adminPassword: process.env.ADMIN_PASSWORD || "gongfang2026",
  contactEmail: process.env.CONTACT_EMAIL || "1323280131@qq.com",
  siteUrl: (process.env.SITE_URL || `http://127.0.0.1:${process.env.PORT || 4188}`).replace(/\/+$/, ""),
  sessionCookie: "workshop_session",
  sessionDays: 7,
  timezone: "Asia/Shanghai",
};
