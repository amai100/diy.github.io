# DIY Robot Workshop · Personal Website Upgrade (local demo)

[中文](README.md) | **English**

Built on the original walk-in 3D workshop website, this upgrade adds **an article CMS, Markdown writing, image uploads, inline video, private notes, admin login with username/password changes, password recovery with a security question, article search and collections, admin-managed published / in-progress projects, Chinese/English switching, a recycle bin with revisions, an admin-editable site content panel, and ICP/copyright templates**.

> This is currently a **local demo**: the entry point is `127.0.0.1:4188`, not a public address. A domain and server have not been purchased yet. Demo data lives in `server/data/` and can be reset at any time.

## Try it now

When the demo service is running:

| Entry | URL |
|---|---|
| Home | http://127.0.0.1:4188/ |
| Journal | http://127.0.0.1:4188/articles |
| Leave a note | http://127.0.0.1:4188/contact |
| Admin | http://127.0.0.1:4188/admin |
| English journal | http://127.0.0.1:4188/en/articles |

**Default demo admin account**: `admin` / `gongfang2026` (only used when the database is first created empty; if you have changed the username or password, use the new ones). After logging in, go to **Account & Security** to change the login name and password and set a security question.

- If the page does not open, double-click **`start-demo.cmd`** in the workspace root; it starts the service and opens the site. Node.js 24+ is required.
- See **[server/README.md](server/README.md)** for detailed operations, data reset, backup, security and go-live notes.
- See **[site/README.md](site/README.md)** for the original 3D site documentation (also available in Chinese only; the upgraded site's README is this file).

## What's included

- **3D workshop home**: the original walk-in 3D workshop (overview, first person, launcher test firing, project archive, sound); the computer screen, blueprint, posters, notes and tool/equipment labels inside the 3D scene follow the language switch.
- **Journal / articles**: `/articles` list and reading pages, independent from the Three.js home so they load faster. Markdown, click-to-zoom images, inline MP4 playback, Bilibili embeds; 16:9 centred covers. Code blocks have a **Copy / 已复制** button in the top-right corner.
- **Only write Chinese**: Chinese is the only required language. The editor defaults to the Chinese panel; the optional **English (optional)** tab is only for manual polishing. Missing English fields are machine-translated and cached automatically (title, excerpt, body and tags), and a Chinese body is still auto-translated even if you already wrote an English title. Hand-written fields always win. Toolbar: **B / I / H2 / H3 / quote / code block / link / image / video** (the article title is already H1, so no H1 button in the body toolbar).
- **Article search / collections / pagination**: search Chinese and English titles, excerpts, bodies and tags on the journal page; filter by collection; 7 notes per page. Admin **Collections** can create, rename, reorder and delete collections (deleting a collection keeps its articles). The article editor can assign a collection, and article pages link back to it. Admin article management also has search, collection filter and pagination.
- **Private notes (messages)**: visitors can leave a note at `/contact` without an account; notes are visible **only in the admin inbox**, never on public pages or unauthenticated APIs. Admin can read, mark read/unread, add private notes, archive and delete. Every message row has an **inline delete** button with confirmation — no need to open the detail first. There is intentionally no "clear all messages" action, to avoid accidental data loss.
- **Published / in-progress projects**: published projects are no longer hard-coded. Admin → **Site content → Released projects** supports add/delete/edit, reordering, binding a project to the 3D launcher, and fields for Chinese/English title, category, status, summary, full description, tags, cover and alt text, specs, links and notes. WIP projects remain editable. The archive panel shows 4 released and 6 WIP projects first, with **View all / Show more** controls for overflow; the 3D monitor list follows the same project data on refresh.
- **Admin & content**: `/admin` login; articles CRUD, drafts, preview, covers, tags, slugs, image upload (auto-compressed to WebP), recycle bin with restore / permanent delete and **Empty recycle bin** (with a second confirmation that permanently removes trashed articles and their revisions, never active articles), automatic revision backup (latest 30) with restore. The dashboard uses two balanced columns: recent notes + quick actions on the left, recent articles + privacy tip on the right.
- **Site content panel**: brand name, hero headline (separate lines with `|`) and highlight word, tagline, hero lead/hints, 7 navigation labels (zh/en), about copy, resources/community/contact copy, released and WIP projects, footer ICP/copyright and public security filing. Refreshing the 3D home shows the changes; journal/contact headers and footers update immediately. Some cards (capabilities/principles/directions, stats, resource/platform cards and links) are still maintained in `site/src/data/`.
- **Password recovery**: login → **Forgot password? Recover with security question**; the answer must match the one set in **Account & Security**, then you can set a new password. All old sessions are invalidated. Answers are hashed with scrypt and never returned by the API. If no security question was set, self-service recovery is not possible — set one after your first login.
- **Chinese / English switching**: `中 / EN` on the home, article and contact pages; 3D navigation, hero, archive panel, HUD and scene textures switch too, including the red seal on the BUILD · CODE · SHARE board (工房 in Chinese, DIY in English).
- **Security**: scrypt password hashes, HttpOnly sessions, admin API authentication, write-only public messages, XSS filtering, upload type/size limits, honeypot and rate limits, same-origin checks for admin writes, safe filing links (http/https only).

## Directory layout

```text
个人网站升级/
├─ start-demo.cmd      Double-click to start the local demo
├─ Dockerfile / docker-compose.yml / .env.example   One-command container deployment
├─ site/               Original 3D site source (Vite + TypeScript + Three.js), plus i18n/English content
├─ server/             New Node backend + SQLite + article/contact pages + admin UI
│  ├─ README.md        Operations, config, backup, QA, go-live notes (Chinese)
│  ├─ web/admin/       Admin front-end
│  ├─ web/portal/      Public article/contact styles and scripts
│  ├─ seed-content/    Demo article Markdown
│  ├─ scripts/demo-qa.mjs  Full-stack automated QA
│  └─ data/            Runtime data (SQLite + uploads; git-ignored, never commit)
├─ deliverables/demo/  Curated round-2 screenshots and QA report
└─ archive/            Old site and reference material (local only, not in Git)
```

## Verification

- Full-stack demo QA: `cd server; npm run qa` (uses port 4198 and a separate data directory, so the demo data on 4188 is untouched). Report: `deliverables/demo/qa-report.json` — **183/183 passed, 0 console errors/warnings**.
- Original 3D workshop regression: `cd site; $env:BASE_URL='http://127.0.0.1:4188/'; node scripts/final-qa.mjs` — **77/77 passed, 0 console errors/warnings**.

## Not done yet / confirm before go-live

1. **Domain + server not purchased yet**: buy after you have tried the demo and confirmed requirements; no cost is needed to keep testing locally.
2. **ICP filing in Guangdong + private notes**: confirm with the filing support whether "individual + Guangdong + notes visible only to the site owner" is acceptable; if yes, an mainland lightweight server with ICP filing; otherwise a Hong Kong lightweight server (no ICP, cross-border latency).
3. **Formal deployment**: HTTPS, daily backups, replacing the demo password and removing demo content; Docker files are ready, see below.
4. **Still code-maintained**: capability/principle/direction cards, statistics, resource/platform cards and links (`site/src/data/site.ts` / `site.en.ts`).
5. **Replace the ICP placeholder** before going live: Admin → Site content → Footer filing/copyright; replace `粤ICP备XXXXXXXX号（示例占位）` with the real number (public security filing optional).
6. **Optional**: email notifications for new notes, TOTP 2FA, captcha, RSS/sitemap. The security question is local self-service recovery and does not depend on email/SMS — remember the answer.

## Manual local run

```powershell
# First time or after changing front-end code
cd site
npm install
npm run build

# Start the demo (Node 24+)
cd ../server
npm install
npm start
```

You can also simply double-click `start-demo.cmd`.

## Push to GitHub and put it online

**Important: GitHub hosts source code only; it cannot run this site's admin backend.** Articles, admin login, uploads and SQLite all need a Node 24 server. GitHub Pages only serves static files and cannot run `server/`, so the admin will **not** work on GitHub Pages. To open both the **website and the admin** online, deploy with Docker or Node on a hosting platform (Zeabur, Railway, Render, Fly.io, Tencent Cloud Lighthouse, etc.) and attach a persistent disk to `server/data/`.

### What is NOT in the Git repository

- `server/data/` (SQLite DB, uploaded images/videos, notes, password hashes, logs) is excluded by `.gitignore` and **never pushed to GitHub**. Your existing articles, projects and uploads live there — back it up; to move servers, copy the whole `server/data/` directory.
- `archive/` (old site reference), `node_modules/`, `site/dist/` and old development screenshots stay local.
- Only the curated round-2 screenshots (`deliverables/demo/`) and `qa-report.json` are tracked.

### About upload paths (important)

`/uploads/2026/12/xxxx.webp` or `/uploads/demo/xxx.mp4` in an article is **not a path on your computer**; it is a site-relative URL. The file is actually stored in the server's `server/data/uploads/…` folder and served at `https://your-domain/uploads/…`. The upload button inserts this path automatically — **you do not need to change it to a public URL**. When migrating servers, move `server/data/` along with the code and the paths keep working. Do not enter `C:\...` or `file://` paths; they will not load after deployment.

### Option A: Docker (test locally first)

```powershell
copy .env.example .env     # set ADMIN_PASSWORD / CONTACT_EMAIL / SITE_URL before the FIRST start
docker compose up -d --build
```

- Site: http://127.0.0.1:4188/ ; Admin: http://127.0.0.1:4188/admin
- Data is kept in the Docker volume `workshop-data` (container path `/app/server/data`), so rebuilding the container keeps articles, uploads and the account.
- **First boot with an empty database** creates the admin from `ADMIN_USERNAME` / `ADMIN_PASSWORD` and seeds demo content. Log in and immediately change the username/password, set the security question, and delete demo articles/messages/collections.

### Option B: Deploy to an online hosting platform

1. Push to GitHub first.
2. Create a service from the GitHub repository and choose **Dockerfile** as the build method (the Dockerfile is at the repository root).
3. Set environment variables: `SITE_URL=https://your-domain`, `CONTACT_EMAIL=you@example.com`; set `ADMIN_USERNAME` / `ADMIN_PASSWORD` before the first boot (only used for a new empty database; later changes go through the admin UI).
4. Mount a persistent disk/volume at `/app/server/data`. Without a persistent disk, the database and uploads disappear when the service restarts. Platforms usually inject `PORT` and terminate TLS; the app reads `PORT` and `HOST` must be `0.0.0.0` (already set in the Dockerfile).
5. After the first online start, open `/admin`, change the account/password, set the security question, clear demo content and replace the ICP placeholder.
6. To keep your current local content online: stop the old local service, then copy/upload the whole local `server/data/` directory to the server's persistent volume `/app/server/data`. Never commit the database to GitHub. Alternatively start online from an empty database and re-enter content in the admin.

> Pre-launch checklist: `server/data/` is not in Git; the admin password is not the demo password; the security question is set; `SITE_URL` matches the domain; uploaded images open via `https://your-domain/uploads/...`; the ICP placeholder has been replaced.

### What is needed for the next push

- GitHub repository URL (for this workspace: `git@github.com:amai100/diy.github.io.git`; the original repository history is preserved).
- Authorization: a machine with SSH access to that repository, or a fine-grained token limited to this repository's **Contents: write**.

> Note: Docker is not installed on the machine where this was prepared, so the `Dockerfile` / `docker-compose.yml` were written for this Node 24 + SQLite setup but have not been built locally. Check the build log on the hosting platform the first time; adjust if the platform has special Node version or `DATA_DIR` requirements.
