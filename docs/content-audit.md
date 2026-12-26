# 内容迁移审计 · 原站 → 新站

> 路径说明：本地工作区已分类为 `site/`（源码，本仓库）、`deliverables/`（交付物）、`archive/`（归档）。文中 `reference-original/`、`forma/`、旧站快照 `原网站.html` / `orig_*` 现位于 `../archive/`；`需求.txt` 已按用户要求删除。这些归档/交付目录不随站点仓库推送，路径仅作本地追溯。

- 审计人：content-editor
- 日期：2026-12-27
- 新站数据文件：`site/src/data/site.ts`（导出 `siteContent: SiteContent`）
- 内容依据：`site/docs/DESIGN.md`（§3 内容映射、§4.2 面板细节）、`site/src/data/types.ts`（schema，未改动）
- 原站来源：`../archive/reference-original/index.html`、`works.html`、`about.html`、`assets/js/works.js`、`assets/js/main.js`；快照 `../archive/legacy-site/原网站.html`、`orig_works.html`、`orig_about.html`、`orig_works.js`
- 核对方式：三页正文逐段比对；快照与 `reference-original` 的正文一致，以 HTML / JS 的 UTF-8 内容为准；`reference-original/works_files/ppqfqj.jpg` 按 lead 要求未使用。

> 结论先说：原站三页的**事实、数字、链接、项目、在研项目、原则、方向**全部有落点；旧乒乓球图片停用；官方 LOGO 继续作为主品牌标识（收尾时按用户反馈纠正，见 §13.4）；文案统一重写为第一人称、短句、克制、带一点手作人的温度。取舍与需要确认的 12 项列在第 10 节。

---

## 1. 总览：原站三页 → 新站六个 zone

| ZoneId | 新站面板 / 位置 | 对应原站内容 | `site.ts` 字段 |
| --- | --- | --- | --- |
| `overview` | 首屏 + 全景 | 首页 Hero、工房概况、原 Hero 按钮与跑马灯 | `hero`、`stats`、`zones[0]` |
| `workbench` | 关于工房 | `index.html#about` + `about.html` 全部 | `about`、`zones[1]` |
| `archive` | 作品档案 | `works.html` 项目列表 + 在研清单；首页「精选作品」 | `projects`、`zones[2]` |
| `launcher` | 001 发球机详情 | `works.js` 的 `pingpong` 项目 + 首页精选作品 | `projects[0]`、`zones[3]` |
| `resources` | 资料墙 | `index.html#resources` 两张资料卡 + 「在别处更新」平台列表 | `resources`、`channels`、`zones[4]` |
| `contact` | 联络 | `index.html#contact`、`about.html` 联络区、社群二维码弹窗、页脚 | `contact`、`channels.community`、`footer`、`zones[5]` |

`zones` 顺序与 `index` 固定为：`00 全景` → `01 工作台` → `02 作品档案` → `03 发球机` → `04 资料墙` → `05 联络`（DESIGN §4.1 允许 `00`–`05` 或 `01`–`06`，这里取 `00`–`05`；`short` 供紧凑导航/热点：全景 / 工房 / 作品 / 发球机 / 资料 / 联络）。

---

## 2. 品牌与 SEO meta

| 原站内容（位置） | 新站落点 | 处理 |
| --- | --- | --- |
| `DIY机器人工房`（页头、页脚、JSON-LD） | `brand.name`、`meta.siteName` | 原样保留 |
| `ROBOT WORKSHOP`（页头小字、`about` 页 meta） | `brand.english`、`meta.englishName` | 原样保留 |
| 官方 LOGO 图 `logo-96.png` / `logo-640.webp` / `logo.webp`（页头、Hero 舞台、关于页） | UI 页头、加载幕、About 档案、favicon、`og-cover.jpg` 与 3D 工房“工房周边”贴纸 | **保留为当前主品牌标识**（用户仍在全平台使用，见 §13.4）；素材改名为 `logo-96.png` / `logo.webp` / `logo-640.webp`；红印「工房」作为辅助归档章，不替代 LOGO |
| `EST. DIY`（原封面） | `brand.established` | 用 `"EST. DIY"`（未用 `EST. 2026`） |
| 红印「工房」 | `brand.mark`、`brand.shortName` | 按 DESIGN 新标识 |
| `把想法，做成会动的机器。`（title、Hero、页脚、JSON-LD） | `meta.tagline`、`hero.titleLines` + `hero.highlight`、`footer.tagline`、`meta.title` | 保留原句；Hero 拆成两行，`highlight = "会动的机器。"`（第 2 行子串，供 UI 做暖橙/下划线强调；lead 收尾时把句号一起纳入强调，避免白色句号孤立） |
| 页面 title `DIY机器人工房 · 把想法做成会动的机器` | `meta.title` | 按 lead 指定原样（标题里不带逗号，与 Hero 排版一致） |
| meta description：`DIY机器人工房是一个专注于机器人设计、制作和编程的创意空间。分享机器人项目、教程与开源资料，一起把想法做成会动的机器。` | `meta.description` | 重写；保留「机器人设计、制作与编程」「开源」「教程」并补入「创客工房」，同时保留原 `works.html` meta 里的三个项目名（乒乓球发球机、4G + GPS 定位器、UWB 室内定位） |
| `canonical` / `og:url`：`http://diyjqrgf.bbroot.com/` | `meta.url = "http://diyjqrgf.bbroot.com/"` | 旧站 CNAME 已保留到 `public/CNAME`，canonical/og 与旧站对齐；`需求.txt` 已删，原站地址见 `archive/reference-original/CNAME` |
| `og:image`：`http://diyjqrgf.bbroot.com/assets/img/og-cover.jpg` | `meta.ogImage = "assets/img/og-cover.jpg"` | 改用相对路径（与 `base: "./"`、`community-qr.png` 保持一致）；新 1200×630 分享图已由 lead 生成（`site/public/assets/img/og-cover.jpg`） |
| `theme-color`：`#060a12` | `meta.themeColor = "#17130f"` | 按 DESIGN `--ink` token 更新（夜间墨褐底） |
| `og:type`、`og:locale`、`twitter:*`、`author`、`manifest`、favicon | 技术/视觉字段，不在 `SiteContent` schema | 由 `index.html` / UI 负责；`og:site_name`、`og:title`、`og:description`、`og:image` 从 `siteContent.meta` 的 `siteName` / `title` / `description` / `ogImage` 读取 |
| JSON-LD `Organization` + `sameAs` 四个链接 | **未进 schema** | `sameAs` 的 B 站 / 小红书 / 抖音 / CSDN 四个链接全部保留在 `channels.platforms`；如需要结构化数据，可由 lead 在 `index.html` 重新输出（见第 10 节） |

---

## 3. 首屏 Hero 与工房概况

| 原站内容（位置） | 新站落点 | 处理 |
| --- | --- | --- |
| `ROBOTICS · MAKER · OPEN SOURCE`（Hero eyebrow） | `hero.kicker` | 原样保留 |
| `把想法，/ 做成会动的机器。`（Hero H1，两行，`会动的机器` 为强调词） | `hero.titleLines = ["把想法，", "做成会动的机器。"]`、`hero.highlight = "会动的机器"` | 原样保留，拆行方式与原版一致 |
| Hero lead：`DIY机器人工房是一个专注于机器人设计、制作和编程的创意空间。从结构、电路到代码，一步步把脑海里的东西，变成能跑、能动的实物。` | `hero.lead` | 重写为第一人称短句：`一个人，一间工房。从结构、电路到代码……做成了拍下来，踩了坑写下来……`；「结构、电路到代码」「能跑、能动的实物」保留 |
| `看看作品 →`、`去 B 站看看 ↗`（Hero 按钮） | UI 按 DESIGN 改为「进工房看看 → workbench」「先翻作品档案 → archive」 | 设计取舍：按用户要求「自媒体平台链接没必要占主要位置」，B 站退出首屏主按钮；B 站仍在 001 详情与资料墙 |
| `拖动环视 · 点击物件 · Esc 回全景`（新站提示） | `hero.hint` | 按 DESIGN §4.1 写入 |
| 手写旁批「灯还亮着，进来看看。」（新站） | `hero.annotation` | 按 DESIGN §4.1 写入 |
| Hero 概况：`05 内容平台 / 03 QQ 群 / 02 微信群 / 持续更新中` | `stats`（05 内容平台、03 QQ 群、02 微信群、持续更新·工房状态）+ `about.statusNote` | 数字原样；「持续更新中」压成 `持续更新` + 标签 `工房状态`，在 `statusNote` 里再明确「都还开着……灯也一直亮着」 |
| Hero 舞台标签 `UNIT / 01`、`BUILD · CODE · SHARE` | `UNIT / 01` 为纯装饰，不迁移；`BUILD · CODE · SHARE` → `about.eyebrow` | 保留品牌格言，放在「关于工房」眉题：`ABOUT THE WORKSHOP · BUILD · CODE · SHARE` |
| Hero 技术 chips：`STM32`、`UWB`、`4G + GPS`、`K230` | 能力条目与项目：`about.capabilities[1]`（STM32）、`[2]`（UWB、4G + GPS、OpenMV / K230）、`projects` 标签 | 事实全在；3D 场景里的芯片/器件由场景组负责 |
| 跑马灯：`机械结构 / 嵌入式控制 / 传感器与定位 / 机器视觉 / 开源分享 / 视频记录` | 四条能力 + 四个方向 | 跑马灯装饰不迁移；`机械结构`→机械与结构，`嵌入式控制`→嵌入式控制，`传感器与定位`→传感与定位，`机器视觉`→通过 OpenMV / K230 保留，`开源分享 / 视频记录`→记录与分享 / 视频记录 |
| Hero 舞台官方 LOGO `logo-640.webp` | 保留在 About 档案的标识牌、页头/加载幕、3D 工房贴纸与 OG 分享图 | 作为当前品牌主标识继续使用，不称“旧版” |

---

## 4. 关于工房（`workbench` 面板）

### 4.1 眉题、标题与正文

| 原站内容（位置） | 新站落点 | 处理 |
| --- | --- | --- |
| `关于工房`（`about.html` 页标题、首页 `关于工房 / 从零开始`） | `about.title = "关于工房"` | 原样；「从零开始」保留在正文（`从零开始` / `从零做一台`） |
| `一个人，也是一间工房。把喜欢的事认真做久一点，再把过程讲给愿意动手的人听。`（`about.html` 页 lead） | `about.lead` | **原句保留** |
| `不做旁观者，直接上手造。`（首页 about statement） | `about.statement` | **原句保留**（去掉原 `<br/>` 与 `<em>`，语义不变） |
| `ABOUT THE WORKSHOP` / `A WORKSHOP FOR MAKERS` / `WHO WE ARE` / `HOW WE WORK` / `WHAT WE MAKE` 等英文眉题 | `about.eyebrow`、各 zone `kicker` | 英文眉题是编辑标签，未逐条保留；`ABOUT THE WORKSHOP` + `BUILD · CODE · SHARE` 合成 `about.eyebrow`，其余由 UI 面板标题承接（非事实） |
| 关于页正文 3 段 + 首页 about 文案 | `about.paragraphs[0..2]` | 重写为第一人称短句；事实逐项保留，见下表 |

**原站事实 → 新站段落落点：**

| 原站事实 / 句子 | 新站落点 |
| --- | --- |
| 专注于机器人设计、制作和编程的创意空间 | `about.paragraphs[0]`、`meta.description`、`footer.tagline` |
| 爱好者可以发挥想象力和创造力，从零开始构建个性化机器人 | `about.paragraphs[0]`「从零开始，把一台机器人的结构、电路和代码一点点搭起来」、`paragraphs[2]`「欢迎你从零做一台自己的机器人」 |
| 工房记录的不是成品清单，而是一次次把想法变成实物的过程 | `about.paragraphs[1]` 首句 |
| 机械、电子、代码、视频，能自己做的就自己动手 | `about.paragraphs[0]`「能自己做的就自己动手」；`paragraphs[1]` 的流程与视频记录 |
| 踩过的坑整理成教程，做过的项目拍成视频，让后来的人少走一点弯路 | `about.paragraphs[1]` 末句、`hero.lead` 末句 |
| 分享机器人制作教程、开源代码和硬件方案，帮助更多人入门，找到志同道合的伙伴 | `about.paragraphs[1]`「开源代码和硬件方案尽量公开……帮刚入门的人少卡几次」；`paragraphs[2]`「进群找同好一起琢磨」 |
| 从机械结构到嵌入式代码，从传感器调试到视频记录 | `about.paragraphs[1]` 原短语保留 |
| 每个项目尽量走完从建模、打印、接线、写代码到调试的完整流程 | `about.paragraphs[1]`「走完建模、3D 打印、接线、写代码、调试的整条线」 |
| 不是为了展示完美，而是为了让过程可以被复用 | `about.paragraphs[1]`「不是为了展示完美，而是让过程可以被复用」 |
| 没有太多方法论，只有三条一直在用的笨办法 | `about.paragraphs[2]` 首句 |
| 项目、教程、视频、资料包，围绕同一件事：让动手更容易一点 | `about.paragraphs[2]`「项目、教程、视频、资料包，说到底是一件事：让动手容易一点」 |

### 4.2 四条能力（`about.capabilities`）

| 原站（`01 / MECH` 等） | 新站 `index` / `code` / `title` | `description` |
| --- | --- | --- |
| 01 / MECH 机械与结构：从建模、3D 打印到装配调试，把想法做成能承力、能运动的实体。 | `01` / `MECH` / `机械与结构` | 原句保留 |
| 02 / EMBED 嵌入式控制：STM32、电机、舵机与传感器，写代码让硬件按预期动起来。 | `02` / `EMBED` / `嵌入式控制` | 原句保留 |
| 03 / SENSE 传感与定位：UWB、4G + GPS、OpenMV / K230，让机器知道自己在哪、看到了什么。 | `03` / `SENSE` / `传感与定位` | 原句保留 |
| 04 / SHARE 记录与分享：B 站视频、CSDN 笔记、资料包，把踩过的坑整理成能复用的经验。 | `04` / `SHARE` / `记录与分享` | 原句保留 |

### 4.3 三条原则（`about.principles`）

| 原站 | 新站 | 处理 |
| --- | --- | --- |
| `先动手`：看得再多，不如先焊上第一根线。原型跑起来，问题才会真正暴露。 | `index: "01"`，标题、描述原句 | 原样保留 |
| `讲清楚`：把过程写下来、拍下来。踩过的坑只有被记录，才能变成别人的捷径。 | `index: "02"`，标题、描述原句 | 原样保留 |
| `一起玩`：一个人可以走得快，一群人能玩得久。社群里的每一次讨论都算数。 | `index: "03"`，标题、描述原句 | 原样保留（含「社群」） |

### 4.4 在做的四件事（`about.directions`）

| 原站 | 新站 | 处理 |
| --- | --- | --- |
| 机器人项目：结构、控制、传感，尽量完整地做一台，而不是只停在演示。 | `index: "01"`，标题、描述原句 | 原样保留 |
| 教程与笔记：CSDN 上的源码、步骤和踩坑记录，尽量写成能照着做的版本。 | `index: "02"`，标题、描述原句 | 原样保留 |
| 视频记录：B 站、小红书和抖音，记录项目从失败到跑通的过程。 | `index: "03"`，标题、描述原句 | 原样保留 |
| 资料包：把复刻经验打包整理，降低上手门槛，少花一点冤枉钱。 | `index: "04"`，标题、描述原句 | 原样保留 |

### 4.5 工房概况

| 事实 | 新站落点 |
| --- | --- |
| 05 内容平台 / 03 QQ 群 / 02 微信群 / 持续更新中 | `stats`（4 项）与 `about.statusNote`；`channels.platforms` 5 项、`channels.community.counts = { qq: 3, wechat: 2 }` |

---

## 5. 作品档案（`archive` + `launcher`）

项目编号统一为三位：`001` 已发布，`002`–`004` 在研。以后加项目只在 `projects` 末尾追加，编号接着排（见第 11 节）。`projects[0].featured = true` 对应原首页「精选作品」。

### 5.1 001 乒乓球发球机

| 原站内容（位置） | 新站字段 | 处理 |
| --- | --- | --- |
| `id: "pingpong"` | `id: "pingpong"` | 原样 |
| 作品页 `index: "01"`（卡片 `PROJECT 01`、详情 `PROJECT / 01`）；首页 `FEATURED PROJECT / 001`、`UNIT / 01` | `index: "001"`、`featured: true` | 统一成三位编号；见第 10 节 |
| `year: "2026"` | `year: "2026"` | 原样 |
| `title: "乒乓球发球机"` | `title` | 原样 |
| `category: "机器人 / 嵌入式"` | `category` | 原样 |
| 状态「持续迭代」（首页 spec、作品页描述「目前仍在持续迭代结构和发球稳定性」） | `status: "持续迭代"` | 原样；`description` 里保留「目前仍在持续迭代结构和发球稳定性」 |
| summary：`自制乒乓球发球机，支持上旋、下旋、直球三种球路，可调节发球速度与频率。采用 STM32 控制，配合舵机与直流电机实现精准发球。` + 首页「并用触摸屏完成全部操作」 | `summary` | 重写为第一人称短句；三种球路、速度频率可调、STM32、舵机、直流电机、触摸屏全部保留 |
| description：`从结构建模、3D 打印到控制程序，完整走了一遍发球机的制作流程……目前仍在持续迭代结构和发球稳定性。` | `description` | 原事实保留，改为「我完整走了一遍」；末尾并入首页精选作品说明「从一张草图到一台能连续发球的机器，过程比结果更有意思。」 |
| tags：`STM32`、`舵机云台`、`触摸屏`、`3D 打印`、`直流电机`（5 个） | `tags` | 5 个全部原样（首页只展示 4 个，作品页是 5 个，统一取全量 5 个） |
| specs：主控 `STM32`、球路 `上旋 / 下旋 / 直球`、调节 `速度与频率可调`、操作 `触摸屏`（4 项） | `specs` | 4 项全部原样；首页额外那条「状态：持续迭代」提升为 `status` 字段 |
| links：`看第一代演示视频` → `https://www.bilibili.com/video/BV1b6Lg6SEAa/`（主按钮）；`B 站主页` → `https://space.bilibili.com/3494354003954471` | `links`（第 1 项 `primary: true`，两项 `external: true`） | 链接与文案原样保留 |
| `cover` / `coverAlt`：`assets/img/works/pingpong-blueprint.svg` | **省略这两个字段** | 按 lead 与用户要求：不引用旧乒乓球图；`projects[0]` 无 `cover`，UI 用档案纸排版，不要渲染空 `<img>` |
| gallery 2 张：`结构示意`（pingpong-blueprint.svg）、`控制界面`（pingpong-panel.webp，实拍） | **不迁移**（schema 无 gallery 字段） | 旧图停用；`works_files/ppqfqj.jpg` 同样不用 |
| 旧 note：`控制界面为实拍；结构图为概念示意，用于说明主要组成，不代表最终工程结构。` | `note` 改写为：`原型在工房右侧试验台；演示与制作记录见 B 站。` | 旧 note 依附于旧图片；新站无旧图，故替换为位置说明。若用户仍想保留「结构图为概念示意」的免责声明，见第 10 节 |
| 新站「原型在工房里的位置」 | `stationNote: "台上那台就是 001 的本体，漏斗、摩擦轮、云台和触摸屏都还在。按「试发一球」，看它真的发一个。"` | 配合 `launcher` 面板与 3D 发球交互（DESIGN §4.2）；`zones[3].description` 也点明「右前试验台，001 号原型就摆在这儿」 |
| 作品页「点击项目，查看结构示意、控制界面与制作说明。」 | 不迁移（旧图说明） | 新详情 = 文字档案 + 4 项参数 + 标签 + B 站链接 + 试发一球；建议 UI 文案见第 9 节 |
| 作品页 CTA：`有新项目想一起做？不管是想法、硬件还是代码，都可以聊聊。` + `写信给我` | `contact.futurePlan`、`contact.email` | 保留原意；`mailto:1323280131@qq.com` 由 UI 从 `contact.email` 生成 |

### 5.2 在研 3 项（`kind: "wip"`）

原站 WIP 卡片只有「编号 / 状态 / 标题 / 描述 / 3 个标签」，没有 `category` 与 `year`；schema 里这两项必填，故按项目内容归纳 `category`、`year` 暂记 `"2026"`（见第 10 节）。

| 原站 WIP 卡片（原编号 / 状态 / 描述 / 标签） | 新站 `id` / `index` / `category` / `year` / `status` | `description` / `tags` |
| --- | --- | --- |
| 01 · 调试中 · `4G + GPS 定位器`：把经纬度绑定到地图上，做一个可以随身携带的小型定位终端，并配上可视化平台。 · `4G` `GPS` `地图可视化` | `gps-tracker` / `002` / `定位终端 / 4G + GPS` / `2026` / `调试中` | 原描述保留 +「现在还在调试，稳定了再补图文记录」；标签 3 个原样；`summary` 为原描述的精简版 |
| 02 · 资料整理 · `UWB 室内定位`：基于 UWB 模块的测距与定位实验，正在把模块资料和调试过程整理成可以复用的笔记。 · `UWB` `测距` `室内定位` | `uwb-indoor` / `003` / `定位实验 / UWB` / `2026` / `资料整理` | 原描述保留；标签 3 个原样；`summary` 为原描述的精简版 |
| 03 · 结构迭代 · `第二代乒乓球发球机`：第一代的迭代版本，结构和发球稳定性都在重做，目标是更可靠、更好装配。 · `结构` `发球机构` `迭代` | `pingpong-v2` / `004` / `机器人 / 嵌入式` / `2026` / `结构迭代` | 原描述保留；标签 3 个原样；`summary` 为原描述的精简版 |

- 原 WIP 区标题「工房里还在折腾的」、说明「还没整理完的项目，先留个位置。完成后会陆续补上图文记录。」：schema 无独立字段，建议 UI 作为在研区标题/导语沿用（见第 9 节）。
- 在研 3 项原站无外链，新站也不编造链接。

### 5.3 作品页页头、区段与计数

| 原站内容（位置） | 新站落点 | 处理 |
| --- | --- | --- |
| 页头 `PROJECT ARCHIVE` / `作品档案` / lead：`这里放已经走完整个流程的项目。结构怎么搭、代码怎么写、坑怎么填，都会尽量整理出来。` | `zones[archive].kicker` / `label` / `description` | 保留原意并压成场景导语：「走完全流程的项目，结构、代码和坑都整理出来；还在折腾的，先留个位置。」 |
| 页头 `01 PROJECT / 持续更新`、`BUILD LOG`；区段 `ARCHIVE / 01` | `stats` 的「持续更新」、`about.statusNote`、`projects.length` | 计数（当前 1 个已发布 + 3 个在研）与 `ARCHIVE / xx` 由 UI 从 `projects` 计算，不写死；`projects[0].featured` 对应首页「精选作品」 |
| 区段标题 `从零开始的项目`；说明 `点击项目，查看结构示意、控制界面与制作说明。` | 建议 UI 沿用「从零开始的项目」；旧图说明停用 | 新详情 = 文字档案 + 参数 + 标签 + B 站链接 + 试发一球，不再有结构示意/控制界面图 |
| 在研区段 `WIP / NOW`、`WORK IN PROGRESS`、`工房里还在折腾的`、说明 `还没整理完的项目，先留个位置。完成后会陆续补上图文记录。` | `projects` 中 3 个 `kind: "wip"` 项；建议 UI 沿用标题/导语 | 3 项描述里保留了「稳定了再补图文记录」一类状态说明 |
| CTA 带：`COLLABORATE` / `有新项目想一起做？` / `不管是想法、硬件还是代码，都可以聊聊。` / `写信给我` | `contact.futurePlan`、`contact.email` | 原意保留；`mailto` 由 UI 生成 |
| 旧站 `works.html` 页面 title / meta description | `meta.title` / `meta.description` | 单页化后不再有独立作品页 meta；三个项目名保留在 `meta.description` 与 `projects` 中 |

---

## 6. 资料墙（`resources`）

| 原站内容（位置） | 新站落点 | 处理 |
| --- | --- | --- |
| `04 / RESOURCES`、`DOCS & MATERIALS`、`资料与商店 / 少走一点弯路`、`视频里出现的资料、源码和笔记，都整理在这两个地方。`（`index.html#resources`） | `resources.eyebrow = "DOCS & MATERIALS · 资料墙"`、`resources.title = "资料与商店 / 少走一点弯路"`、`resources.lead` | 标题原样；lead 补「资料会持续补，先看，再动手」 |
| 卡片 1：`DOCS / CSDN` / `视频里的资料，都在这里` / `教程、源码、踩坑记录持续更新中。想自己动手复刻，可以先从博客里的笔记开始。` / `去 CSDN 看资料` → `https://diyjqr.blog.csdn.net/` | `resources.items[0]`：`id: "csdn"`、`kicker: "DOCS / CSDN"`、`title`、`description`、`cta`、`href` 原样；`tone: "teal"`、`meta: "教程 · 源码 · 踩坑记录 · 持续更新"` | 链接与文案原样；`meta` 为新增的摘要行（可选字段） |
| 卡片 2：`SHOP / TAOBAO` / `复刻资料包` / `分享个人复刻各种机器人的经历，打包成资料包，助力于你更好学习。更多复刻经历会持续发布。` / `¥0.99 起` / `去淘宝看看` → `https://m.tb.cn/h.6nXwFZj6hrlCBPG` | `resources.items[1]`：`id: "taobao"`、`kicker`、`title`、`cta`、`href` 原样；`meta: "¥0.99 起"`；`tone: "amber"` | 「助力于你更好学习」是原站里最像广告语的一句，改写为「能少踩一个坑是一个」；个人复刻经历打包成资料包、更多复刻经历持续发布、`¥0.99 起` 均保留 |
| 「在别处更新」平台列表 | `channels`（见第 7 节） | 由大图标卡片改为低调列表（DESIGN §4.2） |

---

## 7. 平台与社群（`channels`）

原站「05 内容平台」在首页实际展示为 4 个平台卡片 + 1 个社群卡片；页脚 Channels 列了 5 个链接（B 站、小红书、抖音、CSDN、淘宝资料包）。新站 `channels.platforms` 收 5 项，社群单独放 `channels.community`（3 QQ + 2 微信）。

| 原站内容 | 新站落点 | 链接（原样） |
| --- | --- | --- |
| `FIND ME ONLINE` / `自媒体矩阵 / 在这些地方更新` / `视频、笔记、资料和社群入口。选一个你常用的平台，我们一起玩。` | `channels.eyebrow: "FIND ME ONLINE"`、`channels.title: "在别处更新"`、`channels.lead` | — |
| 哔哩哔哩：`MAIN / VIDEO` / `平时活跃在这里。项目视频、制作过程和踩坑记录，都先发在 B 站。` | `platforms[0]`：`id: "bilibili"`、`name: "哔哩哔哩"`、`tag: "MAIN / VIDEO"`，描述原样 | `https://space.bilibili.com/3494354003954471` |
| 小红书：`VIDEO` / `视频同步更新到这里，偶尔也发一些制作片段和项目碎片。` | `platforms[1]`：`id: "xiaohongshu"`、`name: "小红书"`、`tag: "VIDEO"`，描述原样 | `https://www.xiaohongshu.com/user/profile/64fe318a000000000200c68e`（取页脚 / JSON-LD 的干净主页链接；首页卡片里的 `xsec_token` 等分享追踪参数会过期，未保留） |
| 抖音：`SHORT VIDEO` / `视频同步更新到这里，用更短的方式记录机器动起来的瞬间。` | `platforms[2]`：`id: "douyin"`、`name: "抖音"`、`tag: "SHORT VIDEO"`，描述原样 | `https://v.douyin.com/uVyAlr0IoGc/` |
| CSDN：`NOTES / DOCS` / `学习笔记分享在这里。教程、源码和踩坑记录，适合慢慢看、反复查。` | `platforms[3]`：`id: "csdn"`、`name: "CSDN"`、`tag: "NOTES / DOCS"`，描述原样 | `https://diyjqr.blog.csdn.net/` |
| 淘宝资料包（页脚 Channels、`ELSEWHERE` 列表） | `platforms[4]`：`id: "taobao"`、`name: "淘宝资料包"`、`tag: "SHOP / 资料包"`，描述新写（含 `¥0.99 起`、更多复刻经历持续发布） | `https://m.tb.cn/h.6nXwFZj6hrlCBPG` |
| 社群卡片：`COMMUNITY` / `目前有 3 个 QQ 群和 2 个微信群，手机扫码即可进入，一起交流、一起填坑。` | `channels.community`：`kicker: "COMMUNITY · 社群"`、`title: "扫码进群，一起填坑"`、`description`（合并平台卡与弹窗原句）、`counts: { qq: 3, wechat: 2 }` | — |
| 二维码弹窗：`扫码进群` / `目前有 3 个 QQ 群和 2 个微信群，手机扫码即可进入。` / `assets/img/community-qr.png` / alt `DIY机器人工房社群二维码` / `二维码如过期，欢迎发邮件获取最新入口。` | `community.qrImage = "assets/img/community-qr.png"`、`qrAlt`、`hint`；`title` 用「扫码进群，一起填坑」 | 二维码文件已在 `site/public/assets/img/community-qr.png` |
| 顶部导航「B 站主页 ↗」按钮、Hero「去 B 站看看」按钮 | 不进 `site.ts` | 按用户要求与 DESIGN §2：自媒体入口退到资料 / 联络面板与页脚；B 站仍在 `platforms[0]` 与 001 详情主按钮 |

> 关于「5 个平台」：原站 Hero 写 `05 内容平台`，页脚 Channels 正好 5 个链接；DESIGN 资源面板举例的平台列表只写 4 个（B 站、小红书、抖音、CSDN）。新站数据里保留 5 项以对得上「05 内容平台」和原页脚；UI 若不想在「在别处更新」里与淘宝资料卡重复，可只渲染 `id !== "taobao"` 的四项，见第 10 节。

---

## 8. 联络（`contact`）与页脚（`footer`）

### 8.1 联络

| 原站内容（位置） | 新站落点 | 处理 |
| --- | --- | --- |
| 首页：`GET IN TOUCH` / `有想法？一起把它造出来。` / `无论是项目建议、商务合作，还是单纯想聊聊机器人，都欢迎发邮件。` | `contact.eyebrow`、`contact.title`、`contact.lead` | 标题原样；lead 合并关于页句子，改第一人称：「都欢迎给我发邮件。想认识一下，或者聊点别的什么，也行。」 |
| 关于页：`聊聊机器人，或者别的什么。` / `需要提建议、谈合作，或者只是想认识一下，都欢迎发邮件。` | `contact.lead` | 语义并入 lead（「聊点别的什么」「想认识一下」） |
| 邮箱 `1323280131@qq.com`（mailto） | `contact.email`、`meta.email` | 原样 |
| `复制邮箱` 按钮 | `contact.emailLabel = "邮箱"`（邮箱标签）、`contact.copyLabel = "复制邮箱"`、`contact.copiedLabel = "邮箱已复制"`（取原 `main.js` 成功 toast 文案） | 复制失败提示由 UI 处理（原 `main.js`：`复制失败，请手动选择邮箱`） |
| `FUTURE PLAN`：`持续分享更多好玩的项目，把社区做大。`（首页、关于页） | `contact.futurePlan` | 原句保留，并并入作品页 CTA「有新项目想一起做？不管是想法、硬件还是代码，都可以发邮件聊聊。」 |
| `ELSEWHERE`：Bilibili / 小红书 / 抖音 / CSDN / 淘宝资料包（关于页、首页侧栏） | 由 UI 从 `channels.platforms` 渲染文字链接 | 5 个链接全部保留 |

### 8.2 页脚与备案位

| 原站内容 | 新站落点 | 处理 |
| --- | --- | --- |
| 页脚品牌：`DIY机器人工房` / `ROBOT WORKSHOP` | `brand.name` / `brand.english`；UI 用官方 LOGO + 字标 + 辅助红印 | 官方 LOGO 保留 |
| 页脚简介：`一个专注于机器人设计、制作和编程的创意空间。把想法做成会动的机器。` | `footer.tagline` | 保留并加逗号：「把想法，做成会动的机器。」 |
| 页脚 `Sitemap`：首页 / 作品集 / 资料 / 关于 | 由 UI 用 `zones` 生成单页导航 | 旧三页合并为六 zone；旧网址去向见第 10 节 |
| 页脚 `Channels`：哔哩哔哩 / 小红书 / 抖音 / CSDN / 淘宝资料包 | `channels.platforms`（5 项） | 链接全部保留 |
| 页脚 `Contact`：`1323280131@qq.com` / `建议 / 合作 / 交流 都欢迎来信` | `contact.email`、`contact.lead` | 邮箱原样；「建议 / 合作 / 交流 都欢迎来信」语义并入 lead |
| `© 2026 DIY机器人工房 · Built with care.` | `footer.copyright = "© 2026 DIY机器人工房"`、`footer.builtWith = "Built with care."` | UI 拼接时只拼一次；年份按 lead 要求固定 2026（原站 `data-year` 会随系统年份变化，新站按内容数据固定） |
| 备案占位：`ICP 备案：xxxxxxxxxx`（链接 `https://beian.miit.gov.cn/`）、`公安备案：xxxxxxxx`（带 `assets/img/beian.png`，链接 `http://www.beian.gov.cn/portal/registerSystemInfo?recordcode=32011402011336`） | `footer.legal = { icp: "", police: "", icpHref, policeHref, policeIcon: "assets/img/beian.png" }` | **不编造备案号**：`icp` / `police` 留空字符串，UI 按「有值才显示」处理，当前不渲染备案行；href 与图标保留备用。注意原站公安链接里已带 `recordcode=32011402011336`，但显示文本是占位 `xxxxxxxx`，需用户确认（见第 10 节） |
| 旧 `beian.png` | `site/public/assets/img/beian.png` 已存在 | 仅当用户填入真实备案号后由 UI 使用 |

---

## 9. 未迁移 / 替换的内容与原因

| 内容 | 原位置 | 原因 |
| --- | --- | --- |
| 乒乓球旧图：`pingpong-blueprint.svg`、`pingpong-panel.webp`、`works_files/ppqfqj.jpg` | 首页精选作品、作品列表封面、详情弹窗、gallery | 用户明确「不需要那个乒乓球发球机的图片」；`site.ts` 零引用，`cover`/`coverAlt` 省略，无 gallery；旧图已从 `site/public/assets/img/` 移除（`pingpong-panel.webp`），仅留档于 `archive/`，均不得引用 |
| 官方 LOGO 主视觉 | 页头、Hero 舞台、关于页 `logo-plate`、页脚 | DESIGN §2：保留为当前主品牌标识；页头/加载幕/About 档案/OG/3D 工房贴纸均使用；红印作为辅助归档章 |
| 旧三页 URL（`index.html` / `works.html` / `about.html`）与页内锚点 | 全站 | 合并为单页 6 zone + 面板；旧链接是否做跳转见第 10 节 |
| 主题切换、滚动进度条、回到顶部、跑马灯、Hero 同心圆舞台、大图标平台卡、弹窗式项目详情/二维码 | `index.html`、`works.html`、`main.js` | 由新的 3D 工房、六 zone 面板、纸面档案与抽屉交互替代（DESIGN §4）；内容本身全部迁入对应字段 |
| 旧 note（结构图概念示意 / 控制界面实拍）与「点击项目查看结构示意、控制界面」 | `works.js`、`works.html` | 旧图停用，说明失去指向；如用户需要免责声明可再加（第 10 节） |
| 旧 JSON-LD `Organization` | `index.html` head | schema 无对应字段；四个 `sameAs` 链接已保留在 `channels.platforms`；如需可在 `index.html` 重新输出 |
| `posts.json`、`users.json`、`login.html`、`register.html`、`server.js`、`404.html`、`robots.txt`、`sitemap.xml`、`site.webmanifest` | `reference-original/` | 旧站登录/留言实验与部署文件，非公开页面内容；`posts.json` 是旧留言板测试数据（「1」「3」「DIY机器人工房」「我想要做一个ai机器人」等），不属作品/工房内容，不迁移；新站 sitemap/manifest 由部署时另行生成 |
| 旧 favicon / apple-touch-icon / 平台图标 webp | `index.html`、`assets/img/platforms/` | 新品牌与「不用大图标卡片」的设计由 UI 负责；旧文件留在 `site/public/assets/img/` 作备份，`site.ts` 不引用 |
| 英文段眉题 `A WORKSHOP FOR MAKERS`、`WHO WE ARE`、`HOW WE WORK`、`WHAT WE MAKE`、`SELECTED PROJECT`、`WORK IN PROGRESS`、`COLLABORATE` 等 | 首页、关于页、作品页 | 编辑标签而非事实；按新信息架构改写为 zone kicker / 面板 eyebrow / UI 小标题（`ABOUT THE WORKSHOP · BUILD · CODE · SHARE`、`FIND ME ONLINE`、`DOCS & MATERIALS` 等保留） |

**建议 UI 沿用的原站小标题 / 文案（不占 schema 字段）：**

- 档案区可选标题「精选作品 / 先看一台能动的」「从零开始的项目」；`projects[0].featured` 对应首页精选。
- 在研区标题「工房里还在折腾的」、导语「还没整理完的项目，先留个位置。完成后会陆续补上图文记录。」
- 档案区底部可按 DESIGN 写「项目会陆续归档，这里只改一个数据文件」。
- 作品详情返回按钮「返回作品档案」、发球按钮「试发一球」、外链按钮直接用 `projects[0].links[0].label`（「看第一代演示视频」）。
- 资源区底部提示「资料会持续补」已写在 `resources.lead`。

---

## 10. 需要用户 / lead 确认的事项

1. **ICP 与公安备案号**：原站两处都是占位符——`ICP 备案：xxxxxxxxxx`、`公安备案：xxxxxxxx`；但公安链接里已带 `recordcode=32011402011336`（原站显示文本却仍是 `xxxxxxxx`，不确定是真实记录码还是旧模板残留）。当前 `footer.legal.icp` / `police` 为空字符串，不显示备案行；请用户提供真实备案号后再填，`icpHref` / `policeHref` / `policeIcon` 已备好。
2. **站点 URL 与旧域名**：新站 `meta.url` 按用户给的 `https://amai100.github.io/diy.github.io/`；旧站 canonical 是 `http://diyjqrgf.bbroot.com/`（HTTP）。若还要保留旧域名或做 301 / 旧页面跳转（`/works.html`、`/about.html`），需在部署侧处理；本站点内不做。
3. **在研项目的 `year` 与 `category`**：原站 WIP 卡片无这两项，schema 必填；`category` 按内容归纳（`定位终端 / 4G + GPS`、`定位实验 / UWB`、`机器人 / 嵌入式`），`year` 暂记 `"2026"`。若想显示成「在研」或不显示年份，告诉我改。
4. **项目编号口径**：原站作品页编号是 `01`（作品卡 `PROJECT 01`、详情 `PROJECT / 01`），首页精选写 `FEATURED PROJECT / 001`；新站统一三位，`001` 作品 + `002`–`004` 在研（原 WIP `01`–`03` 顺延）。若希望在研保留 `WIP-01` 之类独立编号，可改。
5. **「5 个平台」与展示口径**：`channels.platforms` 有 5 项（含淘宝资料包），与 `05 内容平台`、原页脚 Channels 对齐；DESIGN 资源面板举例只列 4 个平台。UI 可全展示（推荐，事实最完整）或过滤 `taobao`（淘宝资料卡已在 `resources` 出现）。
6. **旧 note 的去留**：原 note 说明「控制界面为实拍；结构图为概念示意，不代表最终工程结构」。旧图停用后，新 `note` 改为「原型在工房右侧试验台；演示与制作记录见 B 站。」如用户仍希望在 001 详情保留「结构非最终工程结构」的免责声明，需补一句。
7. **`og-cover.jpg`**：已重新生成并放入 `site/public/assets/img/og-cover.jpg`（1200×630，官方 LOGO + 工房全景）；旧图留档于 `archive/reference-original/assets/img/og-cover.jpg`。
8. **JSON-LD**：原站有 `Organization` 结构化数据，schema 未包含；如需保留，建议 lead 在 `index.html` 用 `siteContent` 数据重新输出（`sameAs` 4 链接已在 `platforms`）。
9. **小红书链接**：首页卡片带分享追踪参数（`xsec_token` 等），页脚/JSON-LD 是干净主页链接；新站采用干净链接，避免过期。
10. **`emailLabel` 语义**：当前设为 `"邮箱"`（作为邮箱标签）；若 UI 想把它当 mailto CTA 文案（如「写信给我」），告诉我改，避免 UI 出现「邮箱」按钮。
11. **旧 URL / 404 与 sitemap**：原站 `404.html`、`sitemap.xml`、`robots.txt` 不迁移；若新站部署后仍需旧链接可达或新 sitemap，由 lead 在部署时补。
12. **`EST. DIY` 取舍**：按 lead 意见用 `EST. DIY`（原封面有），未用 `EST. 2026`；如需年份可直接改 `brand.established`。

---

## 11. 后续维护

### 加一个项目（只改 `site.ts` 的 `projects`）

1. 在 `projects` 数组末尾追加一项，`index` 接着现有最大编号（当前到 `004`，下一个是 `"005"`）。
2. 已发布用 `kind: "released"`；在研用 `kind: "wip"`。原在研项目做完后把 `kind` 改成 `"released"`、补 `year` / `summary` / `description` / `specs` / `links` 即可，编号不用动。
3. `cover` / `coverAlt` 可省略；有合适的新图（非旧乒乓球图）再填 `assets/img/...` 路径。
4. `featured: true` 只给首页/档案想重点推的一个项目。
5. 同步更新 `content-audit.md` 与 `projects.length` 相关 UI 计数（UI 应从数据计算，不写死 `01`）。

### 其他常见改动

- 改备案号：填 `footer.legal.icp` / `police`（有值 UI 才显示）。
- 改社群二维码：替换 `site/public/assets/img/community-qr.png`，路径 `channels.community.qrImage` 不用动。
- 改平台链接：改 `channels.platforms`；001 的 B 站链接在 `projects[0].links`，两处独立。
- 改 `meta.url` 时记得同步部署域名。

---

## 12. 自检记录

- **Schema / 类型**：`site/src/data/site.ts` 通过 `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --isolatedModules src/data/site.ts`（exit 0）；使用 `import type { SiteContent } from "./types"` 并从 `../data/types` 对齐；无 schema 改动、无未定义字段，所有必填字段已填。
- **文件范围**：只写了 `site/src/data/site.ts` 与 `site/docs/content-audit.md`；未改 `types.ts`，未运行 `npm install`，未动 UI/场景/资产。
- **旧图零引用**：`site.ts` 中无 `pingpong-blueprint.svg`、`pingpong-panel.webp`、`ppqfqj.jpg`、`platform-*.webp`；`projects[0]` 无 `cover` / `coverAlt` / `gallery`。官方 LOGO（`logo.webp` / `logo-96.png`）按 §13.4 作为当前品牌使用，不再使用 `logo-old*` 文件名。
- **事实覆盖**：品牌与口号、工房介绍、4 条能力、3 条原则、在做 4 件事、工房概况（05 / 03 / 02 / 持续更新）、5 个平台、3 QQ 群 + 2 微信群、CSDN、淘宝资料包 `¥0.99 起`、001 乒乓球发球机全字段（标题 / 类别 / 年份 2026 / 摘要 / 详细描述 / 5 标签 / 4 参数 / 演示链接 / B 站主页 / 备注 / 位置说明）、3 个在研项目（状态 / 描述 / 标签）、邮箱 `1323280131@qq.com`、未来计划、版权与备案位——逐项见第 2–8 节，全部有落点。
- **链接清单（原站全部链接均保留）**：

| 链接 | 新站位置 |
| --- | --- |
| `https://space.bilibili.com/3494354003954471` | `channels.platforms[0]`、`projects[0].links[1]` |
| `https://www.bilibili.com/video/BV1b6Lg6SEAa/` | `projects[0].links[0]`（primary） |
| `https://www.xiaohongshu.com/user/profile/64fe318a000000000200c68e` | `channels.platforms[1]` |
| `https://v.douyin.com/uVyAlr0IoGc/` | `channels.platforms[2]` |
| `https://diyjqr.blog.csdn.net/` | `channels.platforms[3]`、`resources.items[0]` |
| `https://m.tb.cn/h.6nXwFZj6hrlCBPG` | `channels.platforms[4]`、`resources.items[1]` |
| `mailto:1323280131@qq.com` | `contact.email`、`meta.email`（UI 生成 mailto） |
| `https://beian.miit.gov.cn/` | `footer.legal.icpHref`（备案号填入后启用） |
| `http://www.beian.gov.cn/portal/registerSystemInfo?recordcode=32011402011336` | `footer.legal.policeHref`（备案号填入后启用；recordcode 待确认） |
| `https://amai100.github.io/diy.github.io/` | `meta.url` |
| `assets/img/community-qr.png` / `assets/img/beian.png` | `channels.community.qrImage` / `footer.legal.policeIcon` |
| `assets/img/og-cover.jpg` | `meta.ogImage`（待生成） |

- **语气自检**：第一人称、短句、具体物件与动作；保留原站好句（「把想法，做成会动的机器。」「一个人，也是一间工房。」「不做旁观者，直接上手造。」「先动手 / 讲清楚 / 一起玩」「从一张草图到一台能连续发球的机器，过程比结果更有意思。」等）。禁用词扫描（赋能、打造、探索无限可能、沉浸式、未来已来、触手可及、一站式、极致、重新定义、开启新篇章、科技感、助力、颠覆、引领）在 `site.ts` 中 **0 命中**；感叹号 **0 命中**。

---

## 13. 2026-12-27 追加更新：定位器 V1.0 完工（lead 收尾时并入）

用户提供了定位器项目的最新状态与公开链接，内容据此更新：

### 13.1 变更

| 变更 | 位置 | 说明 |
| --- | --- | --- |
| `4G + GPS 定位器` 从在研 → 已发布 `002` | `projects[id=gps-tracker]` | 改名「4G + GPS 防丢定位器」，`kind: "released"`，状态「已开源 · V1.0」；补全摘要、两段详细描述、7 个标签、8 项参数、3 个链接、实物照片与备注 |
| 主控 / 硬件事实 | 同上 | STM32F103（Cortex-M3）；GPS USART3 / 9600 / NMEA（`$GNRMC` / `$GPRMC` / `$GNGGA`）；4G USART2 + AT 指令 + MQTT → OneNET；DHT11；OLED；Type-C 供电；PCB 50 × 75 mm；复刻约 ¥100；CC BY-NC-SA 4.0 |
| 软件事实 | 同上 | 约每 5 秒上报温度 / 湿度 / 经纬度；订阅命令主题（如远程开关 LED）；OLED 显示温湿度与经纬度 |
| 实物照片 | `projects[gps-tracker].cover` | 来源：立创开源硬件平台工程主图 `https://image.lceda.cn/oshwhub/pullImage/f4738a003237440b888e9111e1eb839e.jpg`，转存为 `site/public/assets/img/projects/locator-v1.jpg`（825×574，已转 JPEG） |
| 新增 WIP `005 定位器 V2：基站 + WiFi 定位` | `projects[id=locator-v2]` | 把用户视频标题里的升级方向落成在研条目：基站 + WiFi 定位、低功耗、电子围栏、OTA；状态「方案摸索」 |
| 在研清单调整 | `projects` | 原 002 升级为已发布；003 UWB、004 二代发球机保留；新增 005 定位器 V2。现为：已发布 2（001 / 002）、在研 3（003 / 004 / 005） |
| 显示器画面同步 | `site/src/scene/textures.ts` | 3D 工房显示器列表更新为：001 发球机（持续迭代）、002 防丢定位器（已开源 · V1.0）、003 UWB、004 二代发球机 |
| 项目照片渲染 | `site/src/ui/panels.ts` + `ui.css` | 仅当项目有 `cover` 时渲染：档案卡顶部 + 详情页；纸边相片 + 胶带 + 暖色滤镜。001 仍无图（旧图继续禁用） |
| 分享图 / 降级图 | `site/public/assets/img/{og-cover,fallback-room}.jpg` | OG 1200×630 由新工房渲染图合成；WebGL 不可用时降级图为干净工房渲染 |

### 13.2 新增链接（全部真实、外链新窗）

| 链接 | 内容 | 新站位置 |
| --- | --- | --- |
| `https://www.bilibili.com/video/BV1UzMh6xEnK/` | 定位器 V1.0 演示与升级思路（加基站 / WiFi / 低功耗 / 电子围栏 / OTA） | `projects[id=gps-tracker].links[0]`（primary） |
| `https://www.bilibili.com/video/BV1LsLh6HEgo/` | 户外在线轨迹长测 | `projects[id=gps-tracker].links[1]` |
| `https://oshwhub.com/amai100/ding-wei-qi-xiang-mu-v1-0` | 嘉立创开源工程 · 防丢定位器项目 V1.0 | `projects[id=gps-tracker].links[2]` |

### 13.3 来源与核对

- 项目页：`https://oshwhub.com/amai100/ding-wei-qi-xiang-mu-v1-0`（工程名、简介、复刻成本、开源协议、创建/更新时间、硬件与功能描述、后续升级计划）；用户消息里的两张截图与页面信息一致。
- 用户消息：「这个项目我都做好了，b站有演示视频，还在嘉立创开源广场开源了」+ 两条 B 站链接 + 工程链接。
- 后续升级计划（基站定位、WiFi 定位、低功耗模式、OTA 升级、压缩体积、新上位机地图 API）同时写入 `002.note` 与 WIP `005`；「电子围栏」来自用户第一条视频标题。
- 实物照片为用户本人工程主图，已裁切/转码为站内 JPEG，不依赖外链；仅在 002 使用，旧乒乓球图片仍未使用。

### 13.4 品牌纠正：官方 LOGO 现在仍在用（用户反馈）

用户指出：蓝色机器人实验室 LOGO **现在仍在全平台使用**，不应被称为“旧版 LOGO / 旧 AI 风 LOGO”。已按此纠正：

- **命名**：`logo-old.webp` / `logo-old-96.png` 改为 `logo.webp` / `logo-mark-192.webp`（透明底，避免圆形裁切出现黑圈；另恢复 `logo-640.webp`），favicon 也由透明源重新生成；公开素材与源码中不再有 `logo-old`、`旧版` 字样。3D 工房里的盒子从“旧物”改为“工房周边”，贴纸标签从“旧版 LOGO”改为“工房 LOGO”，并放大一圈。
- **主品牌位**：页头品牌图标、加载幕、favicon、Apple touch icon、OG 分享图、About 档案里的“工房标识”牌，全部使用官方 LOGO；3D 工房高架上的贴纸也使用官方 LOGO。
- **红印定位**：红印「工房」保留为工房自己的辅助归档章/手作标签，不再充当品牌主标识。
- **文档**：`DESIGN.md` §2 与本审计 §2 / §8 同步改为“官方 LOGO 保留为当前主品牌标识”。

---

## 14. 收尾迭代：用户逐项验收后的交互与细节修正

以下都是 2026-12-27 凌晨用户逐条看图反馈后落地的改动，均已进最终构建：

### 14.1 导航合并
- 去掉底部整条场景栏（`zonebar`，桌面和手机都不再显示），避免与顶部重复。
- 底部独有的「03 发球机」补进顶部，顶部现为：01 工房 / 02 作品 / 03 发球机 / 04 资料 / 05 联络 + 右侧「回全景」+ 声音。
- 「回全景」从无反馈改成：重置视角（拖动过镜头可归位）、合上档案、并弹出可见提示“已回到工房全景”；图标换为小房子，文案改为「回全景」。
- 手机端：顶部「目录」里保留五个区域 + 回全景；底部栏移除后，首屏/抽屉的底部留白同步上调。

### 14.2 第一人称「走进工房」
- 入口：首页主 CTA「走进工房 · 第一人称」（橙色主按钮，在「先翻作品档案」右侧；“灯还亮着，进来看看。”的手写箭头指向它）。旧「进工房看看」入口保留在手机端和 WebGL 降级时，桌面端改从顶部「01 工房」或热点进入。
- 操作：`WASD` / 方向键走动、`Shift` 快走、`Space` 跳跃（跳起时眼高从 1.62 m 升到约 2.9 m，能看到高架顶层/洞洞板上排/招牌）、按住拖动环视、点击物件或热点标签打开档案、`Esc` 或「回全景」退出。
- 结构：眼高 1.62m、FOV 60°；只对真实家具（工作台、高架、打印机台、试验台）做碰撞，可走进接球区与打印机右侧后角；小物件（凳子、纸箱、线缆）不设空气墙。
- 手机端不显示第一人称入口（避免没有键盘/摇杆的尴尬）；手机仍用全景 + 抽屉 + 热点。

### 14.3 发球机：后置送料、水平出球、三模式
- 机头：两只**横向躺平**的电机（上下叠放）驱动上下两只摩擦轮；球从漏斗后部喉口落入中线送料槽，从轮间被挤压后沿炮管从圆形炮口水平射出。顶部弯管已删除。
- 三模式（`launch.ts`，顺序按用户要求为 **上旋 → 直球 → 下旋**，直球居中；第 14.6 条记录了轨迹的最终定稿）：
  - 第一版改成“机头抬/低 + 真实重力抛体”，但用户指出上旋/下旋起步不够水平、直球不够直；最终版改为：**三种都从炮口水平出射（vy=0）→ 先直飞约 0.18s → 上旋逐渐上弯、下旋逐渐下弯，二者关于直球线对称；直球保持水平飞出前缘**。这是按“上旋=向上、下旋=向下”命名的风格化自旋弧线，不强制同点落地；球飞出开放前缘后清理，不弹空气墙。
  - 模式切换不动机头/转台（用户确认：正常切换不动，上旋/下旋只是电机转速差与自旋不同）。另设独立的**游戏手柄式十字键**：`↑↓` 控俯仰（−25°…+18°）、`←→` 控左右转台（**无限制 360° 连续旋转**），第一人称键盘对应 `I` 抬头 / `K` 低头、`J` 右转 / `L` 左转（按用户实际手感校正）；手动调到哪里就停在哪里，不自动回正。`F` 试发，**长按 F 连发**（约 0.55s/发，松开即停）。球按炮管当前实际方向出射（转到侧面/后面就朝那边飞），不再自动瞄回接球区；俯仰幅度避开控制台与底座，不穿模。
- 交互：
  - 第一人称：`1` 上旋 / `2` 直球 / `3` 下旋；`Q`/`E` 循环；`F` 试发；HUD 显示当前模式与发球计数；不需要打开档案抽屉。
  - 3D 控制台：加宽后为**十字方向键（↑↓ 俯仰、←→ 左右）+ 独立 `MODE ▲/▼` 列 + `发射 / FIRE` 大键**；全部凸起、带文字和箭头，缩在黑色面板内；发射键与方向键/MODE 列垂直居中对称（y≈0.004），并居中于右侧空位。控制台已摆正（去掉 0.24 rad 偏转）。鼠标点击即可（第一人称和全景都能点，带放大隐形热区）。
  - 档案面板：新增 上旋/直球/下旋 模式按钮；试发按钮按当前模式发射；“试发一球”提示同步模式；计数与第一人称共用。
  - 3D 控制台小屏与面板高亮同步切换（重绘 `launcherScreenTexture(mode)`，`map` 与 `emissiveMap` 一起换；修掉曾出现两条同时高亮的 bug）。

### 14.4 场景细节修正
- **墙缝透光**：后墙四块板改为相互搭接（下/上窗板比窗洞宽 4cm 且退后 5mm），左墙向后延伸到后墙外皮；墙顶压条/前封边/右封边由“刚好相接”改为搭接 1–4.5cm，封住旋转时可见的透光缝。
- **窗户竖条闪烁**：窗框与墙体不再共面（原共面 z-fight）；窗框改为骑在墙洞上、窗帘前移并减小波幅；窗台小物按窗台顶面重新落地。
- **纸箱标签/胶带闪烁**：标签移到胶带前 7.5mm，不再共面；胶带比箱体凸出。
- **3D 打印机耗材线**：线从顶部线盘出发，末端每帧绑定到移动打印头的黄铜进料口，随打印头 X/Z 微动；线盘缓慢转动。
- **实时时钟**：墙上时钟改为真实网格指针，按访客本地时间平滑走动（原静态 23:47 已移除）。
- **电烙铁架**：改成底座 + 弹簧线圈 + 海绵/铜丝球；烙铁真正架在线圈里，烙铁头悬在上方不碰 PCB；焊锡盘平放不再穿桌；PCB、笔记本、杯子、显示器脚架等重新落地。
- **台灯**：补上底座到肩关节的立柱与锁紧环，不再悬空。
- **红印**：招牌上的「工房」印章文字垂直居中（原 `textBaseline` 沿用 middle 导致整体偏低）；橙色线圈（货架侧边“不知道是什么”的竖圈）已移除。
- **About 首字**：首段首字由只放大 `D` 改为 `DIY` 整体下沉放大。
- **加载幕**：LOGO 换成透明底 `logo-mark-192.webp`（去掉黑边/黑圈），LOGO 80×80、进度条 168px 全部居中；进度条不再跑到左侧。
- **首页布局**：主按钮顺序调整为「先翻作品档案」在左、橙色「走进工房 · 第一人称」在右，手写箭头指向入口；主内容整体上移，不再沉在视口底部。
- **发球机实时发射**（原单独“试发一球”入口保留并增强）与**顶部导航合并**后，QA 同步更新。

### 14.5 验收
- `scripts/final-qa.mjs`：桌面全流程（含第一人称进入/跳跃/按键发球、顶部导航、002 照片与 B 站/嘉立创链接、发球三模式切换、全景回位）、1280/1024/768、390 手机、WebGL 降级、reduced-motion、console 零报错。
- 产物：`../deliverables/final/`（效果图）、`../deliverables/video/`（走览与发球慢动作）、`../deliverables/qa/qa-report.json`、`../deliverables/qa/screenshots/`。

### 14.6 追加体验修正（最后一轮）
- **第一人称开档案不再退出**：热点/顶部导航/物件打开的抽屉盖在当前视角上；合上抽屉（点旁边/×/Esc）回到原站位和朝向继续走；「回全景」或空手再按 Esc 才退出。抽屉打开时第一人称移动/发射/俯仰键冻结，HUD 隐藏，镜头不偏移。
- **蹲下**：按住 `C`，眼高 1.62→1.02m 平滑过渡，蹲着走慢、不能跳；松开起身。
- **键位定稿**：`I` 抬头 / `K` 低头；`J` 右转 / `L` 左转；`F` 试发，长按 `F` 连发（约 0.55s/发）；`1/2/3` 上旋/直球/下旋；`Q/E` 循环。`U/O`、`[` `]`、PgUp/PgDn 均已弃用。
- **可走范围**：玩家半径 0.28→0.2；右前开放边缘扩到台座边缘（maxX 5.92 / maxZ 3.9），试验台侧边窄道可走；打印机后角、接球区可进。
- **窗**：去掉透明 clearcoat 玻璃层（转动时底部亮带闪烁来源）；窗棂金属调哑；不再有玻璃高光条纹。
- **墙顶**：墙顶/压条交界加整根哑光胡桃木压顶线条封死，原铜条改哑光深铜内嵌；Bloom 强度 0.38→0.28、阈值 0.82→0.88，避免边缘高光被放大成“透光”。护墙板顶条改全哑光并加阴影压条。
- **背景音乐**：废弃棕色噪声+变压器嗡鸣+长音 pad（用户反馈像“嗯嗯嗯”噪音）；改为**生成式稀疏音乐盒旋律**（A 小调五声随机游走、音符有长有短、长休止、偶尔高音、句首低音和声、长回声；无固定循环、无噪声/嗡鸣/长音垫底），仍默认静音、手动开启。
- **声音默认开启（最终定稿，用户确认不回退）**：状态默认 `muted:false`，桌面/移动端按钮初始「声音：开」；首次 pointerdown/keydown/touchstart 解锁并启动（之前不建 AudioContext，零 console 警告）；若第一次点的是声音按钮则保持静音。刷新后不点不会响（浏览器限制），点任意处即可听到；用户明确表示“不需要回退，现在挺好的”。
- **墙顶封死**：多轮排查后定位：真正被看到的是压顶顶面在俯视/转动时被暖光照亮 + Bloom（像“透光/闪烁”）。改为一根通高压顶线条（y 3.95–4.32）并在顶面盖不反光深色盖板（receive:false），取消中间台阶/饰带；Bloom 强度 0.28 / 阈值 0.88。俯视近景确认亮边消失。
- **左墙零件架碰撞**：新增长条碰撞 `[-5.6,-5.02,-3.42,-0.56]`，实测从正面走过去停在 x=-4.82，不再穿架。
- **零件架净空碰撞（后续修正）**：架子下方是空的，改为带 `clearance=1.3m` 的高度判定：蹲下（头高≈1.18m）可钻入，站着（≈1.78m）被挡；在架下松开 `C` 强制保持蹲姿，走出后自动起身；架下禁止起跳。
- **右边缘可走**：开放边缘边界扩到 x=5.92 / z=3.9，玩家半径 0.28→0.2，试验台碰撞按台面内收；右侧窄道可一直走到台后（实测 x=5.78 从 z=3.3 走到 z=-0.06）。
- **声音默认开启（最终）**：桌面/移动端初始「声音：开」；首次点击/按键/触屏启动（不预建 AudioContext，零警告）；点声音按钮静音；刷新后不点不会响（浏览器限制）。用户确认不回退。
- **窗顶移动闪烁**：竖向窗棂上下端面与上/下窗框内表面共面（y=wy1/wy0）导致 z-fight；窗棂上下各伸入框内 4cm，不再共面。
- **发球机电机支架闪烁**：支架上的橙色标记块深度与黑色支架相同（前后 z 面共面）；橙块前移 2mm，凸出支架表面。
- **手机端第一人称**：移除 `<900px` 隐藏 FP 入口/HUD 的规则；新增触控层（左下摇杆、右侧拖动环视、右下模式/跳/蹲/发球，右上回全景）；场景增加 `setTouchMove/setTouchCrouch/jump`；手机首屏主按钮改为「走进工房 · 第一人称」（关于 CTA 在手机隐藏，回退布局仍显示关于）。实测摇杆走动、拖动环视、蹲起、切模式、发球、跳跃、退出全部通过。

### 14.7 本地整理与仓库准备
- 顶层整理为 `site/`（源码，唯一推送对象）、`deliverables/`（交付物）、`archive/`（旧站 + 参考 + Sculta 工具）三分；`需求.txt` 已按用户要求删除。
- `site/`：移除未使用的旧图（`pingpong-panel.webp`、`platform-*.webp`）；精选 5 张效果图入 `docs/screenshots/` 供 README 展示；`public/CNAME` 保留旧站域名 `diyjqrgf.bbroot.com`；canonical/og 对齐为 `http://diyjqrgf.bbroot.com/`。
- 远端：旧 `main` 备份到 `backup/legacy-jekyll`；新站已通过 SSH 443 强制推送 `main`（`5df887d`），Actions run `51998437717` 成功部署；临时 `gh-pages`/`v2-source` 分支已清理。线上资源哈希与本地一致（`index-BNYRyzyu.css` / `index-CJN4Tsz2.js`）。
