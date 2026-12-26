# DIY Robot Workshop · Website

[中文](README.md) · **English**

Turn ideas into moving machines.

A walk-in 3D night maker workshop: click objects in the room to flip through the files, or switch to first-person view, walk around the room, jump up to see the top shelf, and try topspin / flat / backspin balls on the tee-machine console. **Desktop uses keyboard + mouse; phones and tablets use a virtual joystick + touch buttons.**

![Hero: the workshop diorama](docs/screenshots/01-hero.png)

| First-person walk-in | Launcher dossier |
| --- | --- |
| ![First-person](docs/screenshots/03-first-person.png) | ![Launcher dossier](docs/screenshots/09-launcher-panel.png) |

| Launcher head | Three ball trajectories |
| --- | --- |
| ![Launcher head](docs/screenshots/13-launcher-mechanism.png) | ![Trajectories](docs/screenshots/21-modes-compare.jpg) |

![Mobile first-person: joystick on the left, mode / jump / crouch / fire on the right, exit top-right](docs/screenshots/24-mobile-first-person.png)

> Status: **live** — source on `amai100/diy.github.io` `main` (matches local), built and deployed by GitHub Actions. Public URL: [https://amai100.github.io/diy.github.io/](https://amai100.github.io/diy.github.io/) → [http://diyjqrgf.bbroot.com/](http://diyjqrgf.bbroot.com/). The legacy site is preserved on branch `backup/legacy-jekyll`; the old custom domain is kept in `public/CNAME`.

---

## 1. Run locally

Requirements: Node.js ≥ 20 (developed on v24), npm (no pnpm).

```bash
cd site
npm install
npm run dev        # dev: http://127.0.0.1:4188/
npm run build      # typecheck + Vite build to dist/
npm run preview    # preview the production build on http://127.0.0.1:4188/
```

`vite.config.ts` uses `base: "./"` and `build.outDir: "dist"`; dev/preview are pinned to port 4188. The production build (`npm run preview`) is the source of truth for delivery.

## 2. Features

- **3D cutaway workshop**: pegboard / tall shelf / radio on the left; long workbench (soldering iron, oscilloscope, monitor) on the back wall; 3D printer + rolling test bench (ball launcher + Sculta robot arm) on the right; night window with a live clock; six clickable zones.
- **First-person walk-in** (desktop + phone/tablet): enter via the orange primary button “走进工房 · 第一人称” (available on the phone hero too); exit via “回全景” in the top bar or the touch exit button.
  - **Desktop**: `W A S D` / arrow keys to walk; `Shift` to run; `Space` to jump (high enough to see the top shelf, upper pegboard row and sign); hold `C` to crouch (eye 1.62 → 1.02 m; slower, can't jump). **Crouch to enter under the left-wall parts shelf** (≈1.3 m clearance); releasing `C` under it keeps you crouched, walking out stands you up; standing walk-in is blocked and you can't jump under it.
  - **Phone/tablet touch**: left-bottom **virtual joystick** to walk; **drag on the scene** to look around; right-bottom buttons: **Mode** (cycles topspin → flat → backspin), **Jump**, **Crouch** (tap to toggle), **Fire** (tap for one ball; hold ~0.42 s to auto-fire at ~0.55 s intervals); top-right **回全景** exits. Tap objects / floating labels to open dossiers.
  - Clicking an object, hotspot label or top navigation opens the dossier drawer **over the current first-person view** without leaving first-person; closing it (tap outside / × / Esc) returns to the same spot and heading. Only “回全景” or another Esc exits.
  - Colliders only block real furniture (workbench, shelves, printer station, test bench); skirting, catch zone and open floor are walkable; stools/cartons have no invisible walls. The left-wall parts shelf uses clearance-height collision as described above.
- **Launcher — three modes** (playable directly in first-person):
  - Order: **topspin → flat → backspin** (flat in the middle): `1` topspin / `2` flat / `3` backspin, `Q` / `E` cycle, `F` fires; **hold `F` to auto-fire** (~0.55 s per ball, stops on release).
  - Gamepad-style 3D console: D-pad `↑↓` pitch / `←→` yaw (≈6° per press; yaw rotates 360° continuously), a `MODE ▲/▼` column and a raised `FIRE` button. First-person keyboard: `I` up / `K` down, `J` right / `L` left (tuned to feel), or click the 3D keys.
  - Pitch range −25° (up) … +18° (down); yaw unlimited 360°+ (HUD normalises to −180°…+180°). Manual angles **stay where you set them** (no auto-return); switching modes never moves the head or turret. Balls leave along the barrel's actual direction; turned sideways/backwards they fly that way (no auto-aim).
  - **Trajectories**: all three modes leave the round muzzle **level** (vy = 0) and fly straight for ~0.18 s; flat stays level and leaves the open front edge; topspin then curves up and backspin curves down, symmetric about the flat line. Balls are cleaned up after leaving the open front (no invisible walls). Named for the “topspin = up / backspin = down” stylisation, not real Magnus physics.
  - Mode changes keep head/turret still; friction wheels briefly spin differentially; screen, panel and HUD highlight in sync; the small console screen highlights only the active mode; launch counts accumulate across both entries.
- **Projects**: 001 ping-pong ball launcher (iterating), 002 4G + GPS anti-loss locator (open-sourced · V1.0, real board photo + two Bilibili videos + JLC open-source project), 003 UWB, 004 second-gen launcher, 005 locator V2 (base station + WiFi / low power / geofence / OTA).
- **Other details**: official round LOGO loader; single top navigation (Workshop / Projects / Launcher / Resources / Contact) replacing the old bottom bar; wall clock follows the visitor's local time; 3D printer filament follows the moving print head; sealed window/wall seams; `og-cover.jpg` and WebGL fallback `fallback-room.jpg`; `prefers-reduced-motion`; keyboard focus and `Esc`.
- **Mobile** (< 900px): overview + six-zone sheet + “目录” menu, **plus first-person** with joystick and touch buttons; dossiers open over the current view and closing returns to walking.
- **Sound**: **ON by default** (“声音：开”); due to browser autoplay rules, WebAudio starts on the first click / key / touch (no AudioContext before that, no autoplay warning); tap “声音” to mute. Background is a **generative sparse music-box melody** (A-minor pentatonic random walk, notes of varying lengths, long rests, occasional high lonely notes, soft low harmony and long echo; no fixed loop, no audio files, no noise/hum/drone); click and launch SFX retained.

## 3. Add / edit projects

Single source of truth: `src/data/site.ts`.

- Add a project: append to `projects`, keep `index` sequential; `kind: "released"` → Released, `"wip"` → In progress; fill `title` / `summary` / `description` / `tags` / `specs` / `links` / `note`.
- Project photo: put it at `public/assets/img/projects/<slug>.jpg`, then add `cover: "assets/img/projects/<slug>.jpg"`, `coverAlt`, optional `coverCaption`.
- 3D monitor list: `archiveScreenTexture()` in `src/scene/textures.ts` (currently 001–004).
- Text / links / community / principles / direction: all in `src/data/site.ts`; `docs/content-audit.md` records where every legacy item went.
- Launcher numbers: `MODE_SPECS` in `src/scene/launch.ts`; geometry & colliders in `src/scene/workshop.ts` (`FP_OBSTACLES`); head structure in `src/scene/props/rightBench.ts`.
- After changing photos, regenerate the share image: `python scripts/make-share.py` (after `make-share-raw.mjs`).

## 4. Structure

```
site/
  index.html              entry + loader + no-JS fallback
  src/
    main.ts               UI state machine, events, scene bridge, touch controls
    data/site.ts          all content (single source of truth)
    ui/                   topbar / hero / drawer / menu / icons / HTML helpers
    styles/               tokens / base / scene / ui
    scene/                renderer, camera, post-processing, room, workbench, walls, audio
      props/              leftWall.ts / rightBench.ts / rightBench-aux.ts
      launch.ts           balls, modes, muzzle puff, catch zone
      workshop.ts         render loop, first-person, colliders, pickables, debug hooks
    data/types.ts         content types
  public/
    assets/img/           logo, project photos, OG, fallback, blueprint
    assets/brand/seal.svg secondary red seal
    models/desk-robot-arm.glb
    CNAME                 legacy custom domain diyjqrgf.bbroot.com (kept)
    .nojekyll             static Pages marker
  scripts/                final QA, screenshots, recording, share-image scripts
  docs/                   DESIGN.md / content-audit.md / forma-usage.md / screenshots/
  .github/workflows/deploy.yml   GitHub Pages build & deploy
```

> This repository contains `site/` only. Sibling `../deliverables/` (screenshots/videos/QA) and `../archive/` (legacy site, reference, Sculta tool) are local delivery/archive folders, not pushed (README screenshots are copied into `docs/screenshots/`).

## 5. GitHub Pages deployment

- Push to `main` (or manual `workflow_dispatch`) → `npm ci && npm run build` → upload `dist/` → deploy Pages; `base: "./"` works for both user and project pages.
- Target repo: `https://github.com/amai100/diy.github.io`. Legacy `main` (Jekyll old site) is preserved on remote branch **`backup/legacy-jekyll`**; the new site replaced `main` with `git push --force-with-lease origin main`.
- Custom domain: legacy `CNAME` `diyjqrgf.bbroot.com` is kept in `public/CNAME`; legacy canonical/og:url was `http://diyjqrgf.bbroot.com/` and the new site matches it (`brand.url` in `src/data/site.ts`, canonical / og:url / og:image in `index.html`). If HTTPS or the domain changes later, update these three places together.
- **Deployed**: latest `main` (including mobile first-person and bilingual README); Actions `Deploy to GitHub Pages` green; live assets match the local build. Local `origin` is `ssh://git@ssh.github.com:443/amai100/diy.github.io.git` (port 22 blocked on this network; public key added to GitHub).
- Legacy `robots.txt`, site verification files and filing numbers were not migrated; ICP / police filing numbers remain empty in `brand.legal` (shown only when filled, never invented).
- If you prefer not to use Actions, build with `npm run build` and publish `dist/` to a Pages branch (include `.nojekyll`).

## 6. Assets & credits

- Official LOGO: supplied by the owner (blue robot-lab round mark), still used on every platform; UI uses transparent `logo-mark-192.webp` to avoid a dark ring when circular-cropped.
- Red seal “工房”: a secondary archive stamp, not a replacement for the main logo.
- 002 locator photo: from the owner's JLC open-source project cover (`oshwhub.com/amai100/ding-wei-qi-xiang-mu-v1-0`), converted to a local JPEG (CC BY-NC-SA 4.0).
- Sculta 0.4.6 (archived locally in `../archive/forma/`, not pushed): generated the robot-arm GLB, blueprint and verification images; see `docs/forma-usage.md`.
- Fonts: prefer system Noto Serif/Sans SC and IBM Plex Mono; fall back to Songti / Microsoft YaHei / Consolas; no font files bundled.
- Legacy ping-pong images, legacy platform logos and old AI-style concept art are not used on the site.

## 7. Testing & acceptance

- `node scripts/final-qa.mjs`: **76 automated checks** (desktop flow, 1280/1024/768, 390 phone, mobile FP joystick/jump/crouch/mode/fire/exit, first-person jump/crouch-under-shelf/panel open-close/I-K-J-L/long-press fire, 002 photo & links, WebGL fallback, reduced-motion, zero console errors/warnings). Report → `../deliverables/qa/qa-report.json`; screenshots → `../deliverables/qa/screenshots/`.
- Manual acceptance screenshots and videos live in `../deliverables/` (not in this repo).
- Local debug hooks: `window.__workshopDebug` (camera, first-person, modes, counts, pause) and `window.__workshopUi` (dev only).

## 8. TBD / known items

- [x] Push target: `amai100/diy.github.io`; legacy site backed up on `backup/legacy-jekyll`; new site replaced `main` and is deployed.
- [x] Domain / `CNAME`: kept legacy `diyjqrgf.bbroot.com` (`public/CNAME`), canonical / `og:url` → `http://diyjqrgf.bbroot.com/`.
- [ ] ICP filing number, police filing number (legacy placeholders; currently empty).
- [ ] Custom-domain HTTPS certificate: `https://diyjqrgf.bbroot.com/` currently fails the TLS handshake (HTTP works; the legacy site had the same issue) — fix later in Pages settings / DNS.
- [x] Mobile first-person: supported (virtual joystick + drag look + jump/crouch/mode/fire + exit).
- [ ] Mouse-lock FPS mode (currently drag-to-look; optional).
- [ ] WeChat / QQ community QR codes still use the legacy images; replace `community.qr` in `site.ts` when they expire.
- Known non-blocking: main JS ~860 KB (Three.js not split); slightly different system-font glyphs per OS; post-processing may drop frames on older integrated GPUs.
