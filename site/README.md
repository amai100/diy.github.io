# DIY机器人工房 · 网站

**中文** · [English](README.en.md)

把想法，做成会动的机器。

一个可走进去的 3D 夜间创客工房：点房间里的物件翻档案，也可以切到第一人称，在屋里走一圈、跳起来看高架，顺手在发球机控制台上试发上旋 / 下旋 / 直球。**桌面用键鼠，手机/平板用虚拟摇杆 + 触控按钮**。

> **本地全栈演示版（新增）**：在原有 3D 首页上增加了工房日志、文章后台、图片上传、站内视频、私密留言、文章回收站/历史版本、中英文切换、站点内容后台和备案/版权模板。演示入口：<http://127.0.0.1:4188/>，后台：<http://127.0.0.1:4188/admin>；使用与部署说明见 [server/README.md](../server/README.md)。3D 端新增了 `src/i18n.ts`、`src/data/site.en.ts`、`src/data/site-settings.ts`、顶部语言开关和 3D 场景贴图中英切换（`src/scene/locale.ts`）。后台「站点内容」可改品牌、首屏（标题/导语/高亮/提示）、导航、关于工房正文、资料/社群/联络页正文、在研项目和备案版权，通过 `/api/site-content.js` 覆盖默认值；默认值仍在 `site.ts`。原 3D 站回归 **76/76**、全栈验收 **130/130** 通过。3D 已恢复最初画质（4×MSAA、15 灯、逐帧阴影等）；需要更流畅可手动加 `?quality=low`。本次全栈版仍只在本地演示，尚未部署到公网。

![首屏：工房全景](docs/screenshots/01-hero.png)

| 第一人称漫游 | 发球机档案 |
| --- | --- |
| ![第一人称](docs/screenshots/03-first-person.png) | ![发球机档案](docs/screenshots/09-launcher-panel.png) |

| 机头结构 | 三模式球路对比 |
| --- | --- |
| ![机头结构](docs/screenshots/13-launcher-mechanism.png) | ![球路对比](docs/screenshots/21-modes-compare.jpg) |

![手机第一人称：左下摇杆、右下模式/跳/蹲/发球、右上回全景](docs/screenshots/24-mobile-first-person.png)

> 当前状态：**已上线** —— 源码在 `amai100/diy.github.io` 的 `main`（与本地一致），GitHub Actions 自动构建部署。线上入口：[https://amai100.github.io/diy.github.io/](https://amai100.github.io/diy.github.io/)（会跳转到 [http://diyjqrgf.bbroot.com/](http://diyjqrgf.bbroot.com/)）。旧站备份在 `backup/legacy-jekyll`；旧自定义域名保留在 `public/CNAME`。

---

## 1. 本地运行

环境：Node.js ≥ 20（开发时用的 v24），npm（没有用 pnpm）。

```bash
cd site
npm install
npm run dev        # 开发：http://127.0.0.1:4188/
npm run build      # 类型检查 + Vite 构建到 dist/
npm run preview    # 构建产物预览：http://127.0.0.1:4188/
```

`vite.config.ts` 里 `base: "./"`，`build.outDir: "dist"`；`npm run dev/preview` 固定 4188 端口。
最终交付以 `npm run preview`（稳定构建产物）为准。

## 2. 主要功能

- **3D 工房剖面**：左侧洞洞板 / 高架 / 收音机、后墙长工作台（电烙铁、示波器、显示器）、右侧 3D 打印机与滚动试验台（发球机 + Sculta 机械臂）、窗边夜色与实时时钟；六个可点的地点。
- **第一人称漫游**（桌面 + 手机/平板）：首页橙色主按钮「走进工房 · 第一人称」进入（手机首屏同样显示）；手机顶部「回全景」或右上角「回全景」退出。
- **桌面键鼠**：`W A S D` / 方向键走动；`Shift` 快走；`Space` 跳跃（能看高架顶层、洞洞板上排、招牌）；`C` 按住蹲下（眼高 1.62→1.02m，蹲着走慢一点、不能跳）。**蹲下能钻进左墙零件架下方**（净空约 1.3m）；在架下松开 `C` 会保持蹲姿，走出来自动起身；站着走不进去，也不能在架下起跳。
- **手机/平板触控**：左下**虚拟摇杆**走动；在画面上**拖动环视**；右下按钮：**模式**（上旋→直球→下旋循环）、**跳**、**蹲**（点一下切换，再点起身）、**发球**（点一下发一球，按住约 0.42s 后连发，约 0.55s/球）；右上「回全景」退出；点物件/悬浮标签仍可开档案。
  - 按住鼠标左键拖动：环视；`Esc`：回到全景。
- 点击场景里的物件、悬浮标签或顶部导航：档案抽屉**盖在当前第一人称画面上**，不会退出第一人称；点旁边/×/Esc 合上后回到原站位和朝向继续走；只有「回全景」或空手再按一次 Esc 才退出第一人称。
- 碰撞体只挡真实家具（工作台、货架、打印机台、试验台），踢脚线/接球区/前后空地都能走进去； stools、纸箱等小物件不设空气墙。左墙零件架带净空判定：蹲下可钻到架下，站着被挡；在架下松开 `C` 会保持蹲姿，走出来自动起身。
- **发球机三模式**（第一人称里可直接玩）：
  - 顺序为 **上旋 → 直球 → 下旋**（直球居中）：`1` 上旋 / `2` 直球 / `3` 下旋，`Q` / `E` 循环，`F` 试发；**长按 `F` 连发**（约每 0.55s 一发，松开即停）。
  - 3D 控制台是游戏手柄式布局：十字方向键 `↑↓` 调俯仰、`←→` 调左右（每次约 6°，左右可 360° 连续转），旁边是 `MODE ▲/▼` 和凸起的 `FIRE` 大键。第一人称键盘对应：`I` 抬头 / `K` 低头、`J` 右转 / `L` 左转（按操作手感校正），也可以直接点控制台按键。
  - 俯仰范围 −25°（抬头）… +18°（低头）；左右转台**无限制连续旋转**（可转满 360°，HUD 按 −180°…+180° 归一显示）；**手动调到哪里就停在哪里，不自动回正**；切换上旋/直球/下旋不会动机头/转台。球按炮管当前实际方向出射；转到侧面/后面就朝那边飞，不再自动瞄回接球区。
  - **出球轨迹（按用户要求重做）**：三种模式都从圆形炮口**水平**出射（vy = 0），先直飞约 0.18s：直球保持水平、飞出工房前缘；上旋随后逐渐向上弯、下旋随后逐渐向下弯，两条弧线关于直球线对称；不强行让它们落在同一个点。球飞出开放前缘后由场景清理（不弹空气墙）。
  - 这是按“上旋=向上、下旋=向下”的命名做的**风格化自旋弧线**，不是真实马格努斯效应方向；直球/上旋不需要展示落地，下旋在近前缘下压。
  - 切换模式时：机头/转台固定不动（换模式只是摩擦轮转速差/自旋不同）；摩擦轮短暂差速转动，屏幕/面板/HUD 同步高亮；俯仰/左右只由 PITCH / YAW 键控制，保持当前角度，不穿模。
  - 控制台小屏只高亮当前模式，和档案面板、第一人称 HUD 同步；发球计数跨两种入口累计。
- **作品档案**：001 乒乓球发球机（持续迭代）、002 4G + GPS 防丢定位器（已开源 · V1.0，实物照 + B 站两个视频 + 嘉立创开源工程）、003 UWB、004 二代发球机、005 定位器 V2（基站 + WiFi / 低功耗 / 电子围栏 / OTA）。
- **其它细节**：加载幕官方圆形 LOGO；顶部一套导航（工房 / 作品 / 发球机 / 资料 / 联络 / 日志 / 写留言）取代旧底部栏；日志/留言页共用同款页头，并保留可用的声音开关（与 3D 共享偏好）；首屏文案上移居中，宽屏自动放大工房并往右上方带；底部一条很轻的备案/版权细条，所有 3D 面板底部和公共页页脚也有居中的版权/ICP 行（当前为明显的模板占位）；墙上时钟使用访客本地时间实时走动；3D 打印机耗材线绑定移动中的打印头；窗户/墙缝封边；两张工房日志笔记共用同一张工房封面；分享图 `og-cover.jpg` 与 WebGL 降级图 `fallback-room.jpg`；`prefers-reduced-motion`；键盘焦点与 `Esc` 返回。
- **手机端**（< 900px）：全景 + 六区抽屉 + 顶部「目录」之外，**也可以进入第一人称**（摇杆 + 触控按钮）；档案抽屉同样盖在当前视角上，合上继续走；仍可点热点、翻档案、发球、看 002 实物照。
- **声音**：**默认开启**（右上角显示「声音：开」）；受浏览器自动播放限制，首次点击/按键/触屏时启动 WebAudio（之前不创建 AudioContext，无自动播放警告）；点右上角可静音。背景是**生成式稀疏音乐盒旋律**（A 小调五声音阶随机游走、有长有短的音符与长休止、偶尔高音和句首低音和声、长回声；无固定循环、无音频文件、无噪声/嗡鸣/长音垫底）；保留点击/发球短音效。

## 3. 怎么加 / 改项目

默认内容的事实源：`src/data/site.ts`（中文）/ `src/data/site.en.ts`（英文）。后台「站点内容」保存后，品牌、首屏（标题/导语/高亮/提示）、7 个导航短名、关于工房正文、资料/社群/联络页正文、在研项目和备案/版权会通过 `/api/site-content.js` 覆盖默认值（`src/data/site-settings.ts`）；已发布项目详情、能力/原则/方向卡片、统计数字、资源与平台卡片和链接仍只在这两个数据文件里维护。

- 加新项目：在 `projects` 末尾追加一项，`index` 顺延；`kind: "released"` 进「已发布」，`"wip"` 进「在研」；填 `title` / `summary` / `description` / `tags` / `specs` / `links` / `note`。
- 项目实物照：把图放到 `public/assets/img/projects/<slug>.jpg`，在项目里加 `cover: "assets/img/projects/<slug>.jpg"`、`coverAlt`、可选 `coverCaption`（档案卡与详情页会自动贴成纸边相片）。
- 改 3D 显示器里的项目清单：`src/scene/textures.ts` 的 `archiveScreenTexture()`（当前列出 001–004）。
- 改文字 / 链接 / 社群 / 原则 / 方向：都在 `src/data/site.ts`；`docs/content-audit.md` 记录了原站每条信息的迁移去向。
- 改后台可编辑的默认值：品牌/首屏/导航/页面正文/在研/备案的出厂默认在 `server/site-content.mjs`，3D 端回退默认在 `site-settings.ts`；`site.ts` / `site.en.ts` 的同一组内容也需要保持一致。
- 发球机数值：`src/scene/launch.ts` 的 `MODE_SPECS`（水平初速、直飞时长、弯曲线加速度、摩擦轮差速、自旋）；几何与碰撞在 `src/scene/workshop.ts` 的 `FP_OBSTACLES`；机头结构在 `src/scene/props/rightBench.ts`。
- 加照片后建议再跑一次分享图：`python scripts/make-share.py`（需先由 `make-share-raw.mjs` 生成 raw 图）。

## 4. 目录结构

```
site/
  index.html              入口 + 加载幕 + 无 JS 兜底
  src/
    main.ts               UI 状态机、事件、场景桥接
    data/site.ts          默认内容（中文）
    data/site-settings.ts 后台站点内容覆盖（品牌/正文/导航/在研/备案）
    ui/                   topbar / hero / 抽屉 / 菜单 / 图标 / HTML 工具
    styles/               tokens / base / scene / ui
    scene/                渲染器、相机、后处理、房间、工作台、左右墙、发球物理、音频
      props/              leftWall.ts / rightBench.ts / rightBench-aux.ts
      launch.ts           发球（三模式）、球、机头气浪、接球区
      workshop.ts         渲染循环、第一人称、碰撞、可点物件、调试钩子
    data/types.ts         内容类型
  public/
    assets/img/           LOGO（logo.webp / logo-mark-192.webp）、项目照片、OG、降级图、蓝图
    assets/brand/seal.svg 次级红印（辅助归档章）
    models/desk-robot-arm.glb
  scripts/                最终 QA、截图、录屏、分享图脚本
  docs/                   DESIGN.md / content-audit.md / forma-usage.md / screenshots/
  public/CNAME            旧站自定义域名 diyjqrgf.bbroot.com（保留）
  public/.nojekyll        Pages 静态文件直出标记
  .github/workflows/deploy.yml   GitHub Pages 自动构建部署
```

> 本仓库只含 `site/`。同级 `../deliverables/`（效果图/视频/QA）、`../archive/`（旧站、参考资料、Sculta 工具）是本地交付与归档，不随仓库推送（README 截图已复制到 `docs/screenshots/`）。

## 5. 部署到 GitHub Pages

仓库里已经准备好 `.github/workflows/deploy.yml`：

- push 到 `main`（或手动 `workflow_dispatch`）→ `npm ci && npm run build` → 上传 `dist/` → 部署 Pages；`base: "./"`，用户页/项目页都适用。
- 目标仓库：`https://github.com/amai100/diy.github.io`。旧 `main`（Jekyll 旧站）已备份到远端分支 **`backup/legacy-jekyll`**；新站覆盖 `main` 时用 `git push --force-with-lease origin main`。
- 自定义域名：旧站 `CNAME` 为 `diyjqrgf.bbroot.com`，已放入 `public/CNAME`；旧站 canonical/og:url 为 `http://diyjqrgf.bbroot.com/`，新站已对齐（`src/data/site.ts` 的 `brand.url`、`index.html` 的 canonical / og:url / og:image）。若以后启用 HTTPS 或换域名，再统一改这三处。
- **已部署**：通过 SSH 443（`ssh://git@ssh.github.com:443/amai100/diy.github.io.git`，本地公钥已加入 GitHub）推送 `main`（含手机第一人称的最新提交）；Actions `Deploy to GitHub Pages` 构建部署成功；线上资源哈希与本地一致。旧站备份分支 `backup/legacy-jekyll` 保留；临时分支已清理。
- 旧 `robots.txt`、站点验证文件、备案号等未迁移。本次升级已在 3D 底部、所有 3D 面板底部和日志/留言页页脚放明显的备案模板占位（`粤ICP备XXXXXXXX号（示例占位）` +「模板占位」徽章），备案号下来后在后台「站点内容 → 页脚备案 / 版权」替换真实编号；正式上线前必须替换。
- 若不想用 Actions，也可以 `npm run build` 后把 `dist/` 的内容直接发到 Pages 分支（需保证 `.nojekyll` 一起发）。

## 6. 素材与署名

- 官方 LOGO：用户提供（蓝色机器人实验室圆标），现在仍在全平台使用；UI 使用透明底 `logo-mark-192.webp`，避免圆形裁切出现黑圈。
- 红印「工房」：本站辅助归档章，不替代主 LOGO。
- 002 定位器实物照：来自用户自己的嘉立创开源工程主图（`oshwhub.com/amai100/ding-wei-qi-xiang-mu-v1-0`），已转成站内 JPEG，不依赖外链（CC BY-NC-SA 4.0）。
- Sculta 0.4.6（本地归档在 `../archive/forma/`，不随仓库推送）：生成机械臂 GLB、蓝图与验证图；说明见 `docs/forma-usage.md`。
- 字体：优先系统 Noto Serif/Sans SC、IBM Plex Mono，缺失时回退到 Songti / 微软雅黑 / Consolas；未打包字体文件。
- 旧乒乓球发球机图片、旧平台 logo 图、旧 AI 风格概念图均未在站内使用。

## 7. 测试与验收

- `node scripts/final-qa.mjs`：76 项自动检查（桌面全流程、1280/1024/768、390 手机、手机第一人称摇杆/跳/蹲/模式/发球/退出、第一人称与跳跃/蹲下钻零件架/开合抽屉/I-K-J-L 控制/长按连发、002 照片与链接、WebGL 降级、reduced-motion、console 零报错）。报告写到 `../deliverables/qa/qa-report.json`，过程截图写到 `../deliverables/qa/screenshots/`。
- 人工验收截图和视频在 `../deliverables/`（不在站点仓库内）。
- 本地调试钩子：`window.__workshopDebug`（相机、第一人称、模式、计数、暂停等）与 `window.__workshopUi`（仅开发模式）。

## 8. 待确认 / 已知项

- [x] 推送目标：`amai100/diy.github.io`；旧站备份在 `backup/legacy-jekyll`；新站已覆盖 `main` 并部署上线。
- [x] 域名 / `CNAME`：沿用旧站 `diyjqrgf.bbroot.com`（`public/CNAME`），canonical / `og:url` 对齐为 `http://diyjqrgf.bbroot.com/`。
- [ ] 真实 ICP 备案号、公安备案号（当前为明显占位模板，后台可替换；尚未取得真实编号）。
- [ ] 自定义域名 HTTPS 证书（`https://diyjqrgf.bbroot.com/` 当前握手失败，HTTP 正常；旧站同样问题，需在 Pages 设置/DNS 处理）。
- [x] 手机端第一人称：已支持（左下虚拟摇杆 + 右侧拖动环视 + 跳/蹲/模式/发球按钮 + 回全景）。
- [ ] 第一人称目前是「拖动环视」，没有锁定鼠标；如果需要更像 FPS 的鼠标锁定 + E 交互，可下一步加。
- [ ] 微信/QQ 群二维码沿用原站图片；过期后在 `site.ts` 的 `community.qr` 替换。
- 已知非阻塞：主 JS 约 860 KB（Three.js 未拆包）；系统字体在不同系统下字形略有差别；较老集成显卡上后处理可能掉帧。
