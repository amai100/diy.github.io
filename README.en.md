# DIY Robot Workshop · Personal Website

[中文](README.md) | **English**

> **Live website**: <https://amai100.github.io/diy.github.io/> — every push to `main` automatically builds `site/` with GitHub Actions and replaces the live pages. The previous custom domain `http://diyjqrgf.bbroot.com/` is still kept in `site/public/CNAME`.
>
> GitHub Pages hosts the **3D workshop home**: overview / first-person walk-through, project archive, Chinese/English switching, localised scene textures, launcher test firing, and the resources/contact panels inside the room all work online. **Articles, notes, admin login, image uploads and project management** are served by a Node 24 + SQLite backend and cannot run on GitHub Pages; they will go live once your server and domain are ready (see the deployment notes below). On GitHub Pages, clicking “Journal / Note / Admin” shows a friendly notice page; those pages switch to the real app after server deployment.

## Features

- **3D workshop home**: the original walk-in workshop, with the monitor, blueprints, posters, notes and tool/equipment labels switching with the language. The red seal on the `BUILD · CODE · SHARE` board shows 工房 in Chinese and DIY in English.
- **Project archive**: published and in-progress projects are editable in Admin → Site content: add/delete/edit, reorder, bind a project to the 3D launcher, with Chinese/English title, category, status, summary, full description, tags, cover, specs, links and notes. When there are more than 4 released / 6 in-progress projects, the panel folds the overflow behind View all / Show more. The monitor list in the 3D room follows the same project data.
- **Journal / articles**: `/articles` list and reading pages, independent of the 3D bundle; Markdown, click-to-zoom images, inline MP4, Bilibili embeds, 16:9 covers; code blocks have a **Copy / 已复制** button in the top-right corner.
- **Only write Chinese**: Chinese is the only required language and the editor opens on the Chinese panel. The optional **English (optional)** tab is only for manual polishing. Missing English fields (title, excerpt, body, tags) are machine-translated and cached automatically; a Chinese body is still translated even when an English title was already written. Hand-written fields win. Toolbar: **B / I / H2 / H3 / quote / code block / link / image / video** (the article title is already H1).
- **Search / collections / pagination**: search Chinese and English titles, excerpts, bodies and tags; filter by collection; 7 notes per page. Admin **Collections** supports create/rename/slug/reorder/delete (deleting a collection keeps its articles); the editor can assign a collection and article pages link back. Admin article management also has search, collection filter and pagination.
- **Private notes**: visitors leave notes at `/contact` without an account; notes exist only in the admin inbox and are never exposed on public pages or unauthenticated APIs. Admin can read, mark read/unread, add a private note, archive and delete. Every row has an inline delete button with a confirmation. There is intentionally no “clear all messages” action.
- **Admin & recycle bin**: `/admin` login; drafts/publishing, preview, covers, tags, slugs; image uploads are compressed to WebP and inserted as site-relative paths; trashed articles can be restored, permanently deleted, or cleared with **Empty recycle bin** (a second confirmation permanently removes trashed articles and their revisions and never touches active articles). Up to 30 pre-save revisions are kept and can be restored. The dashboard has balanced columns: 3 recent notes + privacy tip on the left, 3 recent articles + quick actions on the right.
- **Site content (Chinese-first)**: brand, hero headline/highlight, tagline, hero lead/hints, 7 navigation labels (zh/en), about copy, resources/community/contact copy, released/WIP projects, footer ICP/copyright and public security filing. The admin shows only Chinese fields by default; all English fields are folded behind an optional **English content (optional)** button in the top-right. Refresh the 3D home to see changes; journal/contact headers and footers update immediately.
- **Password recovery**: “Forgot password? Recover with security question” on the login page. Set the question in Account & Security; a correct answer lets you set a new password and invalidates old sessions. Answers are hashed with scrypt and never returned.
- **Chinese / English**: `中 / EN` on home, article and contact pages; browser language detection; Chinese-only articles are auto-translated for the English site.
- **Security**: scrypt password hashes, HttpOnly sessions, authenticated admin APIs, write-only public notes, XSS filtering, upload type/size limits, honeypot and rate limits, same-origin checks for admin writes, http/https-only filing links.

## Online address and pages

| Entry | Address |
|---|---|
| **Live website (GitHub Pages)** | <https://amai100.github.io/diy.github.io/> |
| Old custom domain (kept) | <http://diyjqrgf.bbroot.com/> (HTTPS certificate still needs attention) |
| Full version (articles/journal/notes/admin) | Available after server deployment (Node 24 + SQLite + persistent disk) |
| Local full-version preview (dev/self-test) | <http://127.0.0.1:4188/>; journal `/articles`, contact `/contact`, admin `/admin` |

GitHub Pages is static: it shows the built-in 3D workshop content. Admin-edited site content, projects, articles and uploads live in the database and will appear on the public site once the server is deployed. See “Server deployment” below.

## Repository layout

```text
个人网站升级/
├─ .github/workflows/pages.yml   Build & deploy the 3D home to GitHub Pages
├─ Dockerfile / docker-compose.yml / .env.example   One-command full-stack deployment
├─ start-demo.cmd     Start the full local version (dev/self-test)
├─ site/              3D site source (Vite + TypeScript + Three.js), bilingual copy, 404 fallback, static API fallback
├─ server/            Node 24 + SQLite backend, articles/notes/admin, uploads, auto translation
│  ├─ README.md       Operations, config, backup, QA, go-live notes (Chinese)
│  ├─ web/admin/      Admin front-end
│  ├─ web/portal/     Public article/contact styles and scripts
│  ├─ seed-content/   Demo article Markdown
│  ├─ scripts/demo-qa.mjs  Full-stack automated QA
│  └─ data/           Runtime data (SQLite + uploads; git-ignored, never commit)
├─ deliverables/demo/ Curated round-2 screenshots and QA report
└─ archive/           Old site and references (local only, not in Git)
```

## Local development & self-test (optional)

The full version (with admin/articles/notes/uploads) needs Node.js 24; GitHub Pages does not run these dynamic parts.

```powershell
# First time or after front-end changes
cd site
npm install
npm run build

cd ../server
npm install
npm start
```

Or double-click `start-demo.cmd` in the repository root. Local full-version URLs: `http://127.0.0.1:4188/` (journal `/articles`, contact `/contact`, admin `/admin`). **Default demo account for a fresh local database**: `admin` / `gongfang2026`; if you have changed it, use your new account. After login, change the username/password and set a security question under Account & Security.

See [server/README.md](server/README.md) for operations, data reset, backup and security; see [site/README.md](site/README.md) for the original 3D site docs.

## Verification

- Full-stack QA: `cd server; npm run qa` (uses port 4198 and a separate data directory, leaving local `server/data/` untouched). Report: `deliverables/demo/qa-report.json` — **184/184 passed, 0 console errors/warnings**.
- 3D site regression: `cd site; $env:BASE_URL='http://127.0.0.1:4188/'; node scripts/final-qa.mjs` — **78/78 passed, 0 console errors/warnings**.
- Static Pages build: `cd site; npm run build` → `site/dist/`; `site/public/404.html` and `site/public/api/site-content.js` are copied into `dist/`.

## GitHub Pages auto-deploy

`.github/workflows/pages.yml` runs on every push to `main`:

1. `npm ci` + `npm run build` in `site/` (Vite `base: "./"` works under the `/diy.github.io/` project sub-path).
2. Upload `site/dist` as the Pages artifact.
3. Deploy to GitHub Pages, replacing the previous live pages.

Notes:

- The live URL is **<https://amai100.github.io/diy.github.io/>** (a project site sub-path), not the `amai100.github.io` root.
- `site/public/CNAME` keeps the old custom domain `diyjqrgf.bbroot.com`; canonical / og:url / og:image now point to the GitHub Pages HTTPS URL.
- Journal / contact / language links inside the 3D site are relative, so they work under `/diy.github.io/` and at the local root; dynamic pages fall back to `404.html` on Pages.
- Admin settings and uploads never enter GitHub: the database and uploads live only in `server/data/`.

## Server deployment (full version)

GitHub only hosts code. To open **journal + notes + admin** on the public web, you need a Docker / Node 24 host with persistent storage for `server/data/`. Once the server and domain are ready:

### Option A: Docker (recommended)

```powershell
copy .env.example .env     # set SITE_URL / CONTACT_EMAIL, and change ADMIN_PASSWORD before the FIRST start
docker compose up -d --build
```

- Data is stored in the Docker volume `workshop-data` (`/app/server/data` inside the container); rebuilding the container keeps articles, uploads and the account.
- A first boot with an empty database creates the admin from `.env` and seeds demo content. Log in and immediately change the username/password, set the security question and remove demo articles/notes/collections.
- Docker is not installed on the machine that prepared this repo, so `Dockerfile` / `docker-compose.yml` have not been built locally; check the build log on the first server/platform deployment.

### Option B: Hosting platform

1. Create a service from this GitHub repository and choose the root `Dockerfile` as the build method.
2. Set `SITE_URL=https://your-domain`, `CONTACT_EMAIL=you@example.com`, and `ADMIN_USERNAME` / `ADMIN_PASSWORD` before the first start.
3. Mount a persistent disk/volume at `/app/server/data`; platforms inject `PORT`, and `HOST=0.0.0.0` is already set in the Dockerfile.
4. After the first online start, open `/admin`, change the password, set a security question, remove demo content and replace the ICP placeholder.
5. To carry over existing local content: stop the local service, then copy/upload the whole local `server/data/` directory to `/app/server/data`. Never commit it to GitHub.

### About `/uploads/...` paths (important)

`/uploads/2026/12/xxxx.webp` or `/uploads/demo/xxx.mp4` is **not a path on your computer**; it is a site-relative URL. The file is stored in `server/data/uploads/…` and served at `https://your-domain/uploads/…`. The upload button fills this path automatically — no need to change it after deployment. When migrating servers, move `server/data/` together with the code. Do not enter `C:\...` or `file://` paths; they will not work after deployment.

### Still to do / confirm before go-live

1. **Server and domain not purchased yet**; deploy as above once bought. The old custom domain `diyjqrgf.bbroot.com` currently has an HTTPS certificate problem (HTTP works); fix Pages/DNS or use a new domain.
2. **Guangdong individual ICP filing + notes**: confirm with Tencent Cloud filing support whether “individual + Guangdong + owner-only notes” is acceptable; otherwise choose a Hong Kong lightweight server.
3. **Before launch**: replace the demo password/username, set the security question, remove demo content, and replace `粤ICP备XXXXXXXX号（示例占位）` in Admin → Site content → Footer filing/copyright.
4. **Still code-maintained**: capability/principle/direction cards, statistics, resource/platform cards and links (`site/src/data/site.ts` / `site.en.ts`).
5. **Optional**: email notifications for new notes, TOTP 2FA, captcha, RSS/sitemap. The security question is local self-service recovery — remember the answer.
