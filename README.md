# DIY机器人工房 · 个人网站

**中文** | [English](README.en.md)

> **线上网站**：<https://amai100.github.io/diy.github.io/> —— 推送到 `main` 后由 GitHub Actions 自动构建 `site/` 并覆盖线上页面。原来的自定义域名 `http://diyjqrgf.bbroot.com/` 仍保留在 `site/public/CNAME`。
>
> GitHub Pages 负责 **3D 工房首页**：全景 / 第一人称、作品档案、中英文切换与场景贴图、发球机试发、房间里的资料与联络面板都可以在线打开。**文章日志、留言、后台登录、图片上传、项目管理** 由 Node 24 + SQLite 服务端提供，GitHub Pages 无法运行它们；等服务器和域名买好后按下方文档上线即可。线上点击「日志 / 写留言 / 后台」会显示一个说明页，服务器上线后自动恢复真实页面。

## 已实现的功能

- **3D 工房首页**：保留原来可走进去的 3D 工房，场景里的电脑屏幕、蓝图、海报、便签、工具/设备标签都会随中英文切换；墙面 `BUILD · CODE · SHARE` 牌子上的红章中文显示「工房」、英文显示「DIY」。
- **作品档案**：已发布 / 在研项目可在后台「站点内容」里增删改、上下排序、绑定 3D 发球机项目，支持中英文标题/分类/状态/摘要/完整说明/标签、封面、技术参数、按钮链接和备注。已发布超过 4 个、在研超过 6 个时先显示一部分，点「查看全部 / 查看其余」展开；3D 场景里的电脑屏幕项目名单也会跟着更新。
- **文章 / 日志**：`/articles` 列表和阅读页独立于 3D，加载更轻；支持 Markdown、图片点击放大、站内 MP4 内嵌、B 站链接内嵌播放器、16:9 封面；代码块右上角有「复制 / Copy」按钮，点一下复制整段代码并提示「已复制 / Copied」。
- **只写中文就行**：中文是唯一必填项，编辑器默认就是中文内容区；「英文（可选）」只用于想亲自润色英文时填写。英文缺失的字段会自动机器翻译并缓存（标题、摘要、正文、标签），就算只写了英文标题、正文仍是中文，也会自动补齐英文正文；手写字段优先。工具栏：**B / I / H2 / H3 / 引用 / 代码块 / 链接 / 图片 / 视频**（文章标题本身是 H1，正文用 H2/H3）。
- **文章搜索 / 合集 / 分页**：日志页可搜索中英文标题、摘要、正文和标签，可按合集筛选，每页 7 篇；后台「合集管理」可新建、改名、改 slug、排序、删除合集（删合集不删文章）；文章编辑器可选合集，文章页显示合集链接；后台文章管理也有搜索、合集筛选和分页。
- **私密留言**：访客不用注册即可在 `/contact` 留言，留言只存在于后台收件箱，公开页面和未登录接口读不到；后台可查看、标已读/未读、写备注、归档、删除。每条留言列表右上角有垃圾桶按钮，可一键删除并二次确认，不用先打开详情；没有整箱「清空留言」，避免误删。
- **后台与回收站**：`/admin` 账号密码登录；草稿/发布、预览、封面、标签、链接别名；上传图片自动压缩为 WebP 并插入站内地址；删除先进回收站，可恢复、彻底删除或「清空回收站」（二次确认后永久删除回收站内全部文章及其历史版本，不影响回收站外文章）；每次保存前自动备份最近 30 个历史版本并可恢复。概览两栏重排：左栏「最近留言（3 条）+ 私密提示」，右栏「最近文章（3 篇）+ 快捷操作」，两栏底部对齐。
- **站点内容后台（默认只写中文）**：品牌名、首屏标题/高亮词、标语、导语、提示、7 个导航名称（中/英）、关于工房正文、资料/社群/联络页文案、已发布/在研项目、页脚备案/版权与公安备案。后台默认只显示中文输入框，英文内容整体收在右上角「英文内容（可选）」按钮里，平时不用写；3D 首页刷新后生效；日志/留言页页头页脚立即生效。
- **密保找回密码**：登录页「忘记密码？用密保找回」，答对后台设置的密保问题即可重设密码，旧登录状态全部失效；答案 scrypt 加密保存且不回显。未设置密保时无法自助找回。
- **中英文切换**：首页、文章页、留言页右上角 `中 / EN`，浏览器语言自动识别；文章只写中文时英文页自动翻译。
- **安全**：scrypt 密码哈希、HttpOnly 会话、管理接口鉴权、公开留言只写不读、XSS 过滤、上传类型/大小限制、蜜罐与限流、管理写操作同源校验、备案链接仅允许 `http/https`。

## 上线地址与页面说明

| 入口 | 地址 |
|---|---|
| **线上网站（GitHub Pages）** | <https://amai100.github.io/diy.github.io/> |
| 原自定义域名（保留） | <http://diyjqrgf.bbroot.com/>（HTTPS 证书仍待处理） |
| 完整版（文章/日志/留言/后台） | 服务器部署后开放（Node 24 + SQLite + 持久磁盘） |
| 本机完整版预览（开发自测） | <http://127.0.0.1:4188/>，日志 `/articles`、留言 `/contact`、后台 `/admin` |

线上 GitHub Pages 是静态站点，展示的是内置的 3D 工房内容；后台改过的站点内容、已发布项目、文章和上传文件存在数据库里，服务器上线后才会出现在公网。服务器上线步骤见下文「后续服务器上线」。

## 目录结构

```text
个人网站升级/
├─ .github/workflows/pages.yml   GitHub Pages 自动构建/部署 3D 工房首页
├─ Dockerfile / docker-compose.yml / .env.example   完整版一键容器部署
├─ start-demo.cmd     本机启动完整版（开发/自测）
├─ site/              3D 网站源码（Vite + TypeScript + Three.js）、中英文内容、404 兜底页与静态 api 兜底
├─ server/            Node 24 + SQLite 后端、文章/留言/后台、上传、自动翻译
│  ├─ README.md       操作、配置、备份、验收、上线说明
│  ├─ web/admin/      管理后台前端
│  ├─ web/portal/     文章/留言页面样式与脚本
│  ├─ seed-content/   演示文章 Markdown
│  ├─ scripts/demo-qa.mjs  全栈自动化验收
│  └─ data/           运行数据（SQLite + 上传文件；git-ignored，绝不提交）
├─ deliverables/demo/ 第二轮精选截图与 QA 报告
└─ archive/           旧站与参考资料（本地归档，不提交到 Git）
```

## 本地开发与自测（可选）

完整版（带后台/文章/留言/上传）需要 Node.js 24 才能跑起来；GitHub Pages 上不运行这些动态部分。

```powershell
# 首次或改过前端后
cd site
npm install
npm run build

cd ../server
npm install
npm start
```

也可以直接双击根目录的 `start-demo.cmd`（会启动服务并打开网站）。本机完整版入口：`http://127.0.0.1:4188/`（日志 `/articles`、留言 `/contact`、后台 `/admin`）。**本机首次空库默认演示账号**：`admin` / `gongfang2026`；如果已经改过，请用你改后的账号密码。登录后到「账号与安全」改账号名/密码并设置密保。

更详细的操作、数据重置、备份与安全说明见 [server/README.md](server/README.md)。原 3D 站的开发说明见 [site/README.md](site/README.md)。

## 验收

- 全栈完整版验收：`cd server; npm run qa`（使用独立 4198 端口和独立数据目录，不影响本机 `server/data/`）。报告：`deliverables/demo/qa-report.json` —— **184/184 通过，控制台错误/警告 0**。
- 3D 站回归：`cd site; $env:BASE_URL='http://127.0.0.1:4188/'; node scripts/final-qa.mjs` —— **78/78 通过，控制台错误/警告 0**。
- GitHub Pages 静态构建：`cd site; npm run build`，构建产物在 `site/dist/`；`site/public/404.html` 与 `site/public/api/site-content.js` 会一起进入 `dist/`。

## GitHub Pages 自动部署

仓库已经包含 `.github/workflows/pages.yml`：推送到 `main` 后自动执行

1. `site/` 下 `npm ci` + `npm run build`（Vite `base: "./"`，适配 `/diy.github.io/` 子路径）
2. 上传 `site/dist` 为 Pages artifact
3. 部署到 GitHub Pages，覆盖之前的线上页面

注意：

- 线上地址是 **<https://amai100.github.io/diy.github.io/>**（项目站点子路径），不是 `amai100.github.io` 根路径。
- `site/public/CNAME` 保留原自定义域名 `diyjqrgf.bbroot.com`；canonical / og:url / og:image 已对齐到 GitHub Pages HTTPS 地址。
- 3D 站的日志/留言/语言切换链接都使用相对路径，因此 `/diy.github.io/` 子路径和本机根路径都能正确跳转；动态功能在 Pages 上会落到 `404.html` 说明页。
- 后台设置和上传不会进入 GitHub：数据库和上传文件只在 `server/data/`。

## 后续服务器上线（完整版）

GitHub 只托管代码；要在公网打开 **文章日志 + 留言 + 后台**，需要一个能运行 Docker / Node 24 的服务端，并给 `server/data/` 挂持久磁盘。服务器和域名买好后：

### 方式 A：Docker（推荐）

```powershell
copy .env.example .env     # 填 SITE_URL / CONTACT_EMAIL，并在首次启动前改 ADMIN_PASSWORD
docker compose up -d --build
```

- 数据保存在 Docker 卷 `workshop-data`（容器内 `/app/server/data`），重建容器不丢文章、图片和账号。
- 首次空库会按 `.env` 创建管理员并生成演示内容；登录后立刻改账号名/密码、设置密保、删除演示文章/留言/合集。
- 本机没有安装 Docker，`Dockerfile` / `docker-compose.yml` 尚未在本机实际构建；第一次在服务器/平台部署时留意构建日志。

### 方式 B：托管平台

1. 平台选择从 GitHub 仓库部署，构建方式选根目录 `Dockerfile`。
2. 设置环境变量 `SITE_URL=https://你的域名`、`CONTACT_EMAIL=你的邮箱`，首次启动前设置 `ADMIN_USERNAME` / `ADMIN_PASSWORD`。
3. 挂载持久磁盘/卷到 `/app/server/data`；平台注入 `PORT`，`HOST=0.0.0.0`（Dockerfile 已设）。
4. 首次上线后登录 `/admin`，改密码、设密保、清理演示内容、替换备案占位。
5. 如果要沿用本机现有内容：停掉本机服务，把整个本机 `server/data/` 上传/恢复到服务器持久卷 `/app/server/data`。不要提交到 GitHub。

### 关于 `/uploads/...` 路径（重要）

文章和后台里看到的 `/uploads/2026/12/xxxx.webp`、`/uploads/demo/xxx.mp4` **不是电脑本地路径**，而是网站内的相对网址。上传时文件已经存到 `server/data/uploads/…`，访问地址是 `https://你的域名/uploads/…`。上传按钮会自动填好这个地址，部署后不用改；迁移服务器时把 `server/data/` 一起搬走即可。不要填 `C:\...` 或 `file://`，部署后访问不到。

### 还没做 / 上线前确认

1. **服务器和域名未购买**：买好后按上面部署；原自定义域名 `diyjqrgf.bbroot.com` 的 HTTPS 证书目前握手失败，可后续在 Pages/DNS 处理或换新域名。
2. **广东个人备案 + 留言**：买内地服务器前先向腾讯云备案客服确认「个人主体 + 广东 + 仅站长可见留言」；否则可选香港轻量服务器。
3. **正式上线前**：换掉演示密码/账号名、设置密保、清理演示文章/留言/合集、替换 `粤ICP备XXXXXXXX号（示例占位）` 为真实备案号（后台「站点内容 → 页脚备案 / 版权」）。
4. **仍由代码维护**：能力/原则/方向卡片、统计数字、资源与平台卡片和链接（`site/src/data/site.ts` / `site.en.ts`）。
5. **可选**：新留言邮件通知、TOTP 二次验证、验证码、RSS/sitemap。密保只用于本地自助找回，请记牢答案。
