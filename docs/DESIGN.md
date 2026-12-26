# DIY机器人工房 · 升级设计说明（v1）

> 一句话：不是“带 3D 元素的个人主页”，而是一间**可以走进去、随便点点看的夜间创客工房**。

## 1. 为什么这样改

原站的痛点：霓虹蓝渐变、发光卡片、平台矩阵占主位，整体像模板 / AI 生成页。需求里说得很清楚：

- 交互感强，有 3D 模型、房间感，一看就是捣鼓电子产品的 DIY 创客工作室；
- 点不同地点 / 东西，视角切过去；
- 保留原站内容；以后项目会变多；
- 不需要乒乓球发球机的旧图；
- 自媒体链接不占主要位置；
- 去掉 AI 味。

因此新站的核心是**一个微缩剖面工房（diorama）**：两面墙 + 木地板 + 胡桃木底座，像摆在桌上的立体模型。暖色台灯、窗外夜色、木/黄铜/纸张/旧塑料的材质，真实的工具与物件。网页 UI 是“工房里的档案夹和标签”，不是悬浮玻璃卡片。

## 2. 视觉方向

**关键词**：夜班工房 / 模型剖面 / 暖钨丝灯 / 胡桃木与黄铜 / 米色档案纸 / 红色印章 / 手写便签 / 示波器青绿 / 安全橙。

**不要**：紫蓝霓虹渐变、玻璃拟态、发光描边、通用 icon 网格、emoji、全屏星空、自动旋转的“科技地球”、AI 生成的假机器人图。

**品牌**：
- 保留名字“DIY机器人工房 / ROBOT WORKSHOP”和口号“把想法，做成会动的机器。”
- **官方 LOGO（蓝色机器人实验室圆标）继续作为主品牌标识**：页头、加载幕、About 档案和 3D 工房里的“工房周边”贴纸都用它。用户仍在全平台使用这枚 LOGO，任何位置都不称它为“旧版 / 旧 AI 风”。UI 用透明底的 `logo-mark-192.webp`（避免裁切出黑圈），源素材为 `logo.webp` / `logo-640.webp`，favicon 也由同一透明源生成。
- 红色方印“工房”是工房自己的**辅助印章**（归档章、画面角落、手作标签），不替代官方 LOGO；字标与官方 LOGO 组成品牌锁定。
- 自媒体入口退到“资料 / 联络”面板和页脚，不在首屏抢位置。

**配色 tokens**（UI 在 `src/styles/tokens.css` 里定义，场景在 `src/scene/palette.ts` 里对齐）：

| Token | 值 | 用途 |
| --- | --- | --- |
| `--ink` | `#17130f` | 深墨褐，主背景 |
| `--ink-2` | `#241c15` | 深一档面板 / 描边 |
| `--paper` | `#f1e7d5` | 档案纸、正文浅底 |
| `--paper-2` | `#e5d6bd` | 纸面层次、标签 |
| `--ink-on-paper` | `#271f17` | 纸面正文 |
| `--amber` | `#f2b15f` | 台灯暖光、主强调 |
| `--orange` | `#d8612a` | 安全橙 / 主按钮 / 重点 |
| `--red` | `#b33a2a` | 印章红 |
| `--teal` | `#3f8b82` | 示波器 / 辅强调 |
| `--teal-deep` | `#224d49` | 深青绿 |
| `--brass` | `#b68a4e` | 黄铜、细边、编号 |
| `--night` | `#0d1820` | 窗外夜色 |
| `--muted` | `#a89880` | 深底次级文字 |

**字体**（先用本机可用的开源字体栈；场景截图依赖本机 Noto Serif/Sans SC；后续可自托管 WOFF2）：
- 标题：`"Noto Serif SC", "Songti SC", "STSong", serif`（衬线、有编辑感）
- 正文：`"Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif`
- 标签/编号：`"IBM Plex Mono", "Cascadia Mono", Consolas, monospace`（等宽、工程标签感）
- 手写便签：`"LXGW WenKai", "KaiTi", "STKaiti", "SimKai", cursive`（少而精，只用于 1–2 处旁批）

**质感**：全局细颗粒（CSS 噪点/3D 胶片颗粒）、纸张纹理、细线框、轻微错位、编号、印章、胶带、手写批注；不要满屏阴影卡片。

## 3. 空间与内容结构

3D 工房（世界坐标：x 左负右正，y 向上，z 后负前正；地板 y=0；房间约 11.2m × 7.6m，墙高 4.2m；左侧 + 后侧有墙，右前开放）：

| ZoneId | 位置 | 场景里的入口 | 内容 |
| --- | --- | --- | --- |
| `overview` | 全景 | — | 首屏标题、引导、场景切换 |
| `workbench` | 后墙工作台（左中） | 台灯 / 烙铁 / 示波器 | **关于工房**：工房介绍、四条能力、三条原则、在做四件事、工房概况（05 平台 / 03 QQ 群 / 02 微信群 / 持续更新） |
| `archive` | 后墙显示器 | 屏幕 / 键盘 | **作品档案**：001 乒乓球发球机（文字档案 + 参数 + B 站链接 + 试发一球）、在研 3 项；以后加项目只改 `site.ts` |
| `launcher` | 右前试验台 | 乒乓球发球机原型 | **001 项目详情**：直接展开档案，带“试发一球”“去 B 站看演示”“返回作品档案” |
| `resources` | 左墙洞洞板 / 资料架 | 工具墙、抽屉、书 | **资料墙**：CSDN、淘宝资料包、B 站/小红书/抖音/CSDN 平台列表（低调排版） |
| `contact` | 左墙高架上的收音机 / 信箱 | 收音机 | **联络**：邮箱一键复制、社群二维码（3 QQ + 2 微信）、未来计划、页脚与备案位 |

> 文案要求：原站所有事实、数字、链接、项目、在研项目、原则、方向都保留；只重写语气。避免“赋能 / 打造 / 探索无限可能 / 沉浸式 / 未来已来 / 触手可及 / 一站式 / 极致”等 AI 套话。多用短句、具体物件和第一人称。

## 4. 页面布局与交互

### 4.1 层级

```
z 0    #stage（Three.js canvas + 场景内热点标签，由场景挂载）
z 15   面板打开时的半透明暖黑遮罩（点击关闭）
z 20   顶部栏 / 首屏文案 / 底部场景切换（UI 层）
z 30   右侧档案抽屉（桌面）/ 底部抽屉（手机）
z 100  加载幕（“正在点亮工房…”）
```

- `#stage`：`position: fixed; inset: 0; z-index: 0;`，由 UI 在 `index.html` 里放好，`createWorkshop({ container })` 接管。
- UI 根容器 `pointer-events: none`；顶部栏、按钮、面板、热点标签各自 `pointer-events: auto`。**不能挡住画布的拖拽区域**。
- 顶部栏：左侧品牌（红印 + 字标 + 小副标）；右侧主链接“工房 / 作品 / 资料 / 联络”+“全景”按钮 + 可选声音开关。不要放 B 站按钮。
- 首屏（overview 且无面板时）：左下大标题（衬线，2 行，强调词用暖橙或手绘下划线）、导语、2 个按钮（“进工房看看” → workbench；“先翻作品档案” → archive）、手写旁批（如“灯还亮着，进来看看。”）、底部小提示（拖动环视 · 点击物件 · Esc 回全景）。
- 底部场景切换：`01 全景 · 02 工作台 · 03 作品档案 · 04 发球机 · 05 资料墙 · 06 联络`，当前高亮；手机可横向滚动或只显示 5 个关键项。
- 热点标签（场景负责渲染，读 `siteContent.zones` 的 `index/short/label`）：像博物馆/工地标签，带编号、小圆点、细线；悬停/聚焦高亮；移动端缩成小标签或编号点。
- 面板：桌面右侧，宽 `clamp(420px, 38vw, 560px)`，顶部距顶栏约 76px，底部 20px，纸色底、墨色字，可滚动；左上/顶部有档案编号与关闭“合上 ×”。手机：底部抽屉高度约 `78dvh`，圆角仅顶部 14px，内部滚动。
- 面板打开时：UI 调 `workshop.setPanelInset({ open: true, right: 面板宽, bottom: 手机抽屉高 })`；场景把主体向左侧/上方偏移，并淡出热点标签。关闭时 `setPanelInset({ open: false })` 并 `focusZone('overview')`。
- 顶部/底部导航打开面板时：先 `focusZone(zone)`，再打开面板；场景内热点点击由 `onZoneChange(zone)` 通知 UI 打开对应面板（launcher 直接打开 001 详情）。
- 项目详情在档案面板内部切换（列表 ↔ 详情），不另开全屏弹窗；详情有返回列表按钮。`launcher` 打开时直接进 001 详情。
- 试发一球：项目详情里的小按钮，调用 `workshop.triggerLaunch()`，按钮旁边显示“已发 N 球”（`onLaunchCount` 可回传；没有回传也可本地计数）。
- 音效：默认静音。顶部可选小按钮“声音：关/开”，调 `workshop.setMuted?.(muted)`；非核心，失败不影响体验。
- 加载：纸色幕 + 红印 + “正在点亮工房” + 小进度条/点点；`onReady` 后淡出。若 `createWorkshop` 抛错/无 WebGL：显示 `assets/img/fallback-room.jpg` 静帧 + “3D 没点亮，先看张照片”，所有导航/面板照常可用。
- 键盘：Tab 顺序合理；Esc 关闭面板回全景；热点/导航可 Enter/Space；面板打开时焦点移入面板，关闭后返回触发按钮；aria-current/aria-expanded/aria-label 齐全；`prefers-reduced-motion` 下减少动画。
- 链接：外链 `target="_blank" rel="noopener noreferrer"`；复制邮箱有成功/失败反馈；二维码可点击放大（可选）。

### 4.2 面板内容细节

- **workbench / 关于工房**：kicker、标题、lead、statement、3 段正文、工房概况 stats、四条能力、三条原则、在做四件事（可折叠或紧凑排版）。结尾 CTA：“翻作品档案”“来封信”。
- **archive / 作品档案**：已发布项目列表（当前 1 个，大卡片：编号、年份、标题、摘要、标签、状态、入口按钮）；在研项目（3 个，编号、状态、标题、描述、标签）；底部一句“项目会陆续归档，这里只改一个数据文件”。
- **launcher / 001 详情**：项目标题、类别/年份/状态、摘要、详细描述、参数表、标签、stationNote、note、按钮：`试发一球`（触发场景）、`去 B 站看演示`（外链，主按钮）、`返回作品档案`。**不放旧乒乓球图片**。
- **resources / 资料墙**：2 张资料卡（CSDN / 淘宝资料包 ¥0.99 起）；“在别处更新”平台列表（B 站、小红书、抖音、CSDN；名称 + 一句话 + 跳转，不用大图标卡片）；底部提示资料会持续补。
- **contact / 联络**：标题、lead、邮箱 mailto + 复制按钮、未来计划；社群块（3 个 QQ 群 / 2 个微信群 + 二维码 + 提示）；平台文字链接；页脚版权 + 备案位（有值才显示）。
- 所有内容从 `siteContent` 读取，组件不要硬编码事实/链接。

## 5. 3D 场景（场景组负责）

风格：**微缩模型 / 剖面房间**，不是写实建筑。胡桃木底座 + 黄铜铭牌“DIY 机器人工房 · 工房 001”；暖色台灯 + 窗外冷月光；软阴影、轻微泛光、胶片颗粒、暗角、浮尘；材料有木纹、黄铜、哑光塑料、纸张、橡胶、布。

关键物件：
- 后墙工作台：木桌、显示器（屏幕显示工房档案）、键盘鼠标、示波器（动态波形）、烙铁架 + 烙铁（一缕烟）、PCB、元件盒、马克杯、台灯、笔记本、洞洞板/工具、墙上蓝图（Sculta 生成）。
- 左墙：洞洞板工具墙、零件抽屉、高架（盒子、书、耗材、旧收音机）。
- 右前：移动试验台 + 乒乓球发球机原型（漏斗、摩擦轮、云台、球）、Sculta 机械臂、小零件/万用表；可交互发球。
- 后墙右：工业窗（夜色、月亮、屋顶）、3D 打印机（小幅运动）、窗台小物。
- 地面：旧地毯、线缆、纸箱、凳子、植物等。

灯光：
- 暖色主光来自台灯/吊灯（SpotLight 带阴影），冷色月光来自窗外（DirectionalLight/低强度补光），屏幕/示波器/打印机 LED 用自发光 + 小范围补光；
- 色调映射 ACES、曝光约 1.0；泛光克制（阈值高、强度低），不要霓虹；
- 阴影只给关键光源，移动端降低 DPR/关闭部分阴影；
- 粒子：浮尘（灯光内）、烙铁烟、发球轨迹。

相机：
- 全景：约 `pos (8.6, 6.4, 11.2)` 看向 `(-1.2, 1.8, -0.4)`，fov 30–34；桌面端房间居中偏右，给左侧标题留空间；竖屏自动拉远/居中。
- 各 zone 预设要保证主体落在面板左侧可见区域；面板打开时通过 `setViewOffset` 做视口偏移（场景负责），不要硬把相机乱甩。
- 过渡用缓动（约 1.1–1.4s，easeInOutCubic），`prefers-reduced-motion` 立即切换；拖拽用 OrbitControls 限制范围，避免穿墙；持续轻微 idle 呼吸/浮尘。
- 发球交互：按钮/点击触发，摩擦轮加速、球从发射口飞出、落到接球筐/地面，计数 +1；别影响主流程。

## 6. 技术契约与文件归属

- 技术栈：Vite + TypeScript + Three.js；无 React。入口 `index.html` → `src/main.ts`。
- 构建：`npm run dev` / `npm run build` / `npm run preview`（端口 4173，`base: './'`）。
- 数据：`src/data/site.ts` 导出 `siteContent: SiteContent`（schema 见 `src/data/types.ts`）。
- 场景入口：`src/scene/index.ts` 导出 `createWorkshop(options): Promise<WorkshopHandle>`（schema 见 `src/scene/types.ts`）；`src/main.ts` 调用。
- 场景 DOM：`createWorkshop` 在 `container` 内创建 `<canvas>` 和热点标签层；样式由场景自己的 `src/styles/scene.css` 负责（UI 在 main.ts 里引入即可）。
- UI 素材：`site/public/assets/brand/` 放新标识（seal/wordmark/favicon 可 inline SVG）；旧图仍在 `site/public/assets/img/` 备份；**不引用** `pingpong-blueprint.svg` / `pingpong-panel.webp`。
- 外部资源：无运行时外链依赖（字体先用系统栈；后续自托管）。
- 文件归属（避免并发写冲突）：
  - 内容：`src/data/site.ts`、`docs/content-audit.md`
  - UI：`index.html`、`src/main.ts`、`src/ui/**`、`src/styles/tokens.css`、`src/styles/ui.css`、`src/styles/base.css`、`public/assets/brand/**`
  - 场景主体（lead）：`src/scene/index.ts`、`workshop.ts`、`room.ts`、`materials.ts`、`kit.ts`、`camera.ts`、`hotspots.ts`、`post.ts`、`audio.ts`、`launch.ts`、`palette.ts`、`styles/scene.css` 等
  - 场景道具：`src/scene/props/leftWall.ts`、`src/scene/props/rightBench.ts`（由道具组负责；lead 集成）
- Sculta 资产：`site/assets/sculta/**`、`site/public/models/**`、`site/public/assets/img/blueprint-arm.svg`、`docs/forma-usage.md`；验证图在 `../deliverables/sculta/`（本地留档）
- 交付物（lead）：`../deliverables/**`、`README.md`、`docs/**`（除上述；`../archive/` 为旧站/参考/工具归档，不推送）
- 所有改动完成后由 lead 统一 typecheck/build/截图/录屏；组件不要写死尺寸导致 1440×900 / 390×844 崩坏。

## 7. 验收清单（v1）

- [ ] 1440×900 首屏：3D 工房清晰、有层次、暖光氛围、标题/按钮不挡主体、无控制台报错。
- [ ] 六个 zone 都能通过 3D 热点、底部切换、顶部导航到达；镜头切换顺滑；面板内容完整。
- [ ] 点击发球机区域 → 001 详情；试发一球有可见动画；旧乒乓球图片零引用。
- [ ] 原站内容逐项可查（内容审计清单全部有落点）。
- [ ] 390×844：无横向滚动；面板可滚；场景/热点仍可操作。
- [ ] 键盘 Esc / Tab、焦点样式、reduced-motion 基本可用。
- [ ] `npm run build` 通过；无外链图片/字体/脚本运行时依赖。
- [ ] 提供本地 URL、≥5 张效果图、1 段 MP4 走览、README/部署说明。
