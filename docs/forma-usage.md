# Sculta / forma 使用说明：桌面机械臂 R-01 资产

> **路径更新（本地整理后）**：Sculta 工具已归档到 `../archive/forma/`，验证图在 `../deliverables/sculta/`（均不随站点仓库推送）；下文命令与路径已同步为整理后的位置，在 `site/` 目录下执行。

> 面向后续维护者与场景/UI 集成者。记录 `../archive/forma/` 里这套引擎是什么、机械臂怎么生成、蓝图怎么来、GLB 怎么被 Three.js 加载，以及已知限制。
>
> 交付范围：`site/assets/sculta/**`、`site/public/models/desk-robot-arm.glb`、`site/public/assets/img/blueprint-arm.svg`、`../deliverables/sculta/sculta-*`、本文件。**未改动 `../archive/forma/**` 与 `site/src/**`**。

---

## 1. Sculta 是什么（以及不是什么）

`../archive/forma/` 里实际是 **Sculta 0.4.6** —— 一个纯 Rust / WASM 的 **headless 3D 建模引擎**（CLI + WASM + MCP），不是网页框架、不是 Vite 插件、也不是运行时依赖。

- 它做的事：用声明式 `Sculta-Pipe` 语言建水密多边形实体（布尔、倒角、放样、扫掠、齿轮、文字、阵列…），并离线导出 `.glb` / `.png` / `.svg` 蓝图 / `.step` / `.3mf` 等。
- 它**不**做的事：不参与网站构建、不渲染 WebGL 场景、不提供 UI。网站运行时只消费它导出的静态文件（`site/public/models/*.glb` 与 `site/public/assets/img/blueprint-arm.svg`）；`../archive/forma/` 可以整包留在仓库外，网站照常构建。
- 本地调用入口：`../archive/forma/bin/sculta.mjs`（Node ≥ 18 的 WASM CLI；本机 Node v24.13.1）。也可 `npx sculta-3d`，本项目固定用 `../archive/forma/` 以保持版本一致。
- 坐标系：Sculta 内部 **Z-up、单位米**；导出 GLB 时自动转为 **Y-up**，映射为 `(x, y, z)_glb = (x, z, -y)`。
- 许可：Sculta 为 GPL-3.0-or-later（见 `../archive/forma/README.md`）。这里只把 `../archive/forma/` 当离线生成工具使用，没有把它的源码/二进制复制进站点；若将来分发 `../archive/forma/` 或修改版，请遵守其许可。

参考：`../archive/forma/README.md`、`../archive/forma/docs/tutorials/first-part.md`、`../archive/forma/examples/rigid-stack/hinge.sculta`、`node ../archive/forma/bin/sculta.mjs spec`。

---

## 2. 交付物清单

| 文件 | 大小 | 说明 |
| --- | ---: | --- |
| `site/public/models/desk-robot-arm.glb` | 312,016 B（304.7 KiB） | **运行时 GLB**。glTF 2.0，Y-up，米，安全橙/奶油白/深钢/黄铜 PBR，30 个命名部件，无贴图。 |
| `site/public/assets/img/blueprint-arm.svg` | 220,269 B（215.1 KiB） | **墙上海报蓝图**。1040×1400 竖版，Sculta 原生四视图投影 + 后处理排版。 |
| `site/assets/sculta/desk-robot-arm.sculta` | 12 KB | **模型源文件**（含尺寸、材质、节点命名与注释）。 |
| `site/assets/sculta/build-blueprint.cjs` | 23 KB | 原生 `draw` SVG → 墙面海报 SVG 的重排/样式脚本（无依赖）。 |
| `site/assets/sculta/verify-glb.mjs` | 10 KB | 用 Three.js `GLTFLoader` 在 Node 中加载 GLB，校验朝向/尺寸/节点/材质/动画钩子。 |
| `site/assets/sculta/desk-robot-arm.blueprint.native.svg` | 835 KB | `sculta draw --scene` 的**原始输出**（1200×900 横版），仅作溯源与海报重建输入，**不发布**。 |
| `../deliverables/sculta/sculta-arm.png` | 222 KB | 验收主预览：Sculta 纯 Rust 渲染器，iso 3/4，1024×1024，浅底。 |
| `../deliverables/sculta/sculta-arm-quad.png` | 226 KB | 四视图预览（Front / Right / Top / Iso）。 |
| `../deliverables/sculta/sculta-arm-side.png` | 125 KB | 正侧视图（Y–Z），看轮廓与尺寸最清楚。 |
| `../deliverables/sculta/sculta-arm-blueprint.png` | 962 KB | 海报 SVG 的 Chrome headless 栅格预览（1040×1400），便于快速查看；运行时不用它。 |
| `../deliverables/sculta/sculta-arm-verify.txt` | 5.7 KB | 本次构建/校验的完整记录与文件哈希。 |

> 所有 `../deliverables/sculta/sculta-*` 均为附加验收材料；正式接入只需 GLB + 蓝图 SVG 两个公共文件。

---

## 3. 生成命令（在仓库根目录执行）

### 3.1 一键重建 GLB + 主预览 + 原生蓝图

```powershell
node ../archive/forma/bin/sculta.mjs eval --strict --scene `
  --out site/public/models/desk-robot-arm.glb `
  --render ../deliverables/sculta/sculta-arm.png --view iso --size 1024 `
  --draw site/assets/sculta/desk-robot-arm.blueprint.native.svg `
  site/assets/sculta/desk-robot-arm.sculta
```

- `--scene`：导出全部 30 个命名部件；不加只会导出最后修改的一个部件。
- `--strict`：逐部件水密/流形/绕向检查；任何失败退出码非 0 并回滚。
- 本次输出：`OK [108.04ms] parts=30`，30/30 `WT=ok NM=0 B=0`，**0 警告**，退出码 0。
- 预览视图 `iso` 为前右上 3/4（相机在模型右前上方，能同时看到夹爪、黄铜齿轮、铭牌与线缆）。

### 3.2 追加预览

```powershell
node ../archive/forma/bin/sculta.mjs render --scene --view quad  --size 1024 --out ../deliverables/sculta/sculta-arm-quad.png site/assets/sculta/desk-robot-arm.sculta
node ../archive/forma/bin/sculta.mjs render --scene --view right --size 1024 --out ../deliverables/sculta/sculta-arm-side.png site/assets/sculta/desk-robot-arm.sculta
```

`--view` 可选 `quad|front|back|right|left|top|iso`。渲染使用 Sculta 内置零 GPU 软光栅（浅灰底，带 studio 打光；不是透明 PNG）。

### 3.3 生成墙面蓝图海报（原生投影 → 排版）

**顺序不能反**：`build-blueprint.cjs` 读取 `desk-robot-arm.blueprint.native.svg`。

```powershell
# 1) 原生四视图 SVG（1200×900，835 KB，15,168 条特征线）
node ../archive/forma/bin/sculta.mjs draw --scene --out site/assets/sculta/desk-robot-arm.blueprint.native.svg site/assets/sculta/desk-robot-arm.sculta

# 2) 去重、重排、加纸面/标题栏/材质色卡/尺寸/关节坐标/红章 → 1040×1400 海报
node site/assets/sculta/build-blueprint.cjs

# 3)（可选）栅格预览
& 'C:\Program Files\Google\Chrome\Application\chrome.exe' --headless=new --disable-gpu --hide-scrollbars `
  --force-device-scale-factor=1 --window-size=1040,1400 `
  "--screenshot=C:\Users\13232\Desktop\个人网站升级\deliverables\sculta-arm-blueprint.png" `
  "file:///C:/Users/13232/Desktop/个人网站升级/site/public/assets/img/blueprint-arm.svg"
```

海报脚本做了什么（详见脚本头注释）：

1. 解析原生 SVG 里的 4 个特征线分组（`FRONT` / `RIGHT` / `TOP` / `ISOMETRIC`），**投影几何保持 1:1**，只做整体等比缩放与平移。
2. 按 0.1 px 网格去重、丢弃 <1.0–1.15 原生像素的碎裂线段（避免长倒角边断成虚线）；线宽控制为 0.52–0.68 px。
3. 重排为竖版：左侧 A 侧视（主图）+ B 正视 + C 俯视，右侧 D 轴测 + 关节坐标/备注；底部标题栏含材质色卡、图纸信息与「工房 001 / 已校核」红章。
4. 纸面为暖色档案纸（`#f2e9d8` 渐变 + 细网格 + 暗角），线稿暖墨 `#2a2118`，尺寸线安全橙 `#c9541f`，印章红 `#b33a2a`。

**为什么是 1040×1400 竖版**：`site/src/scene/room.ts` 里蓝图海报挂在 `0.86 m × 1.16 m` 的墙面上（宽高比 0.7414）。海报宽高比 1040/1400 = 0.7429，贴图拉伸 < 0.2%。若用横版 1400×1000（1.4），贴在竖版平面上会被横向压扁约 1.9 倍，标题和标注会不可读。**如果以后改墙面尺寸，请同步改 `build-blueprint.cjs` 顶部的 `W/H` 与布局坐标，或改 `room.ts` 的 plane 尺寸。**

字体：海报只用系统字体栈（`Noto Serif SC` / `Noto Sans SC` / `Consolas` / `KaiTi`，与 `DESIGN.md` 一致），**无外链、无嵌入字体、无外部图片**，可离线显示。

### 3.4 校验

```powershell
node site/assets/sculta/verify-glb.mjs
```

用 `site/node_modules/three`（r180）的 `GLTFLoader` 在 Node 里真实解析 GLB，跑 23 项契约检查（见 §7）。退出码 0 = 全过。也可自定义路径：`node site/assets/sculta/verify-glb.mjs <file.glb>`。

可选的工艺 lint（装配体会有预期告警，见 §8）：

```powershell
node ../archive/forma/bin/sculta.mjs eval --strict --critique --scene site/assets/sculta/desk-robot-arm.sculta
```

---

## 4. 模型规格（GLB，Y-up，米）

### 4.1 尺寸与朝向

| 项 | 值 |
| --- | --- |
| 包围盒 min → max | `[-0.115, 0.000, -0.115]` → `[0.115, 0.4925, 0.299]` |
| 尺寸（X × Y × Z） | **0.230 × 0.4925 × 0.414 m** |
| 总高 | **0.4925 m**（含顶部线缆；本体最高点肘部约 0.480 m） |
| 底座直径 | **0.230 m**（`base_flange` r=0.115；脚垫 r=0.110） |
| 原点 | **底座中心、底面中心**；底面在 `y = 0` |
| 朝向 | **臂/夹爪朝 +Z**（`gripper_gear` 在 z=+0.282，指尖到 z=+0.299；铭牌与 LED 朝 +Z） |
| 左右 | 关于 x=0 对称；臂在 x=±0.077 内 |
| 接入缩放 | lead 的 `workshop.ts` 目标高 0.52 m → 自动缩放 **1.056**；缩放后约 0.243 × 0.520 × 0.437 m（底座半径 0.122 m，仍在 0.22 m 预留位内） |

> 注意：**满足「整体居中于原点」的约定是.base 中心在原点**，因此 AABB 在 Z 向是 `-0.115 … +0.299`，不是 AABB 居中（臂向前伸）。这正符合接入约定「原点在底座中心、底座底面 y=0」，也让 lead 直接把 `arm.position` 设到桌面锚点即可落地。若未来某个用途需要 AABB 居中，请在外部 offset `z -= 0.092`，不要改模型原点。

### 4.2 场景图与节点名

- 根节点 9 个：`arm` 空组 + 8 个静态底座件。
- `arm` 组（空节点，位于原点 `(0,0,0)`，**绕 GLB +Y 旋转 = 整臂回转**）下有 22 个可动/随动部件。
- 共 **30 个 mesh 节点**、**31 个命名节点**、**26 个 mesh**（Sculta 自动实例化复用，见下）、**6 个材质**、**10,112 顶点 / 11,696 三角形**。

**静态底座（root，不随 `arm` 旋转）**

`base_foot`（橡胶脚垫）、`base_flange`（深钢底盘，Ø0.230）、`base_body`（奶油白锥鼓）、`base_band`（安全橙腰线）、`base_bolts`（4 颗黄铜六角螺栓）、`turret_bearing`（黄铜回转支承环）、`nameplate_plate`（深钢铭牌底板）、`nameplate_text`（黄铜 `R-01` 文字）。

**`arm` 组内（随整臂回转）**

| 节点 | 说明 | 材质 |
| --- | --- | --- |
| `turret` | 深钢回转台 | deep_steel |
| `status_led` | 回转台正面青色电源灯（自发光） | teal_status |
| `shoulder_yoke` | 安全橙肩部叉架（底板 + 两耳） | safety_orange |
| `shoulder_drum` | 肩部深钢关节鼓（轴 X，中心 (0, 0.175, 0)） | deep_steel |
| `shoulder_caps` | 肩部两侧黄铜轴盖 | brass |
| `shoulder_band` | 肩关节橙色装饰环 | safety_orange |
| `upper_arm` | 大臂：安全橙圆角梁 + 3 个减重孔 + 两端轮毂 | safety_orange |
| `elbow_drum` | 肘部深钢关节鼓（中心 (0, 0.435, −0.035)） | deep_steel |
| `elbow_caps` | 肘部两侧黄铜轴盖 | brass |
| `elbow_band` | 肘关节橙色装饰环 | safety_orange |
| `forearm` | 小臂：奶油白圆角梁 + 2 个减重孔 + 两端轮毂 | cream_enamel |
| `wrist_drum` | 腕部深钢关节鼓（中心 (0, 0.430, 0.170)） | deep_steel |
| `wrist_caps` | 腕部两侧黄铜轴盖 | brass |
| `wrist_block` | 深钢腕部工具座 | deep_steel |
| `gripper_palm` | 安全橙夹爪掌 | safety_orange |
| `gripper_finger_l` / `gripper_finger_r` | 左右夹指（两个独立节点） | safety_orange |
| `gripper_tips` | 指尖橡胶垫（两片，合并为一个部件） | rubber_black |
| `gripper_pins` | 指根黄铜销轴（两根） | brass |
| `gripper_gear` | 夹着的黄铜小齿轮：14 齿、模数 0.0031 m、厚 8 mm、孔径 6 mm | brass |
| `cable` | 橡胶线缆：从回转台背面 → 绕过肘部 → 腕部 | rubber_black |
| `cable_clips` | 两个深钢线夹（大臂背面、小臂顶部） | deep_steel |

**实例化复用（正常 glTF 去重，勿惊讶）**：`gripper_finger_r` 复用 `gripper_finger_l` 的 mesh（节点平移 `+0.072, 0, 0`）；`shoulder_drum`、`wrist_drum` 复用 `elbow_drum` 的 mesh；`turret` 复用 `base_flange` 的 mesh。因此这些节点带有平移/缩放 TRS。**节点名唯一且稳定**；但「节点原点」不一定是几何中心。需要几何中心/枢轴时请用 §4.3 的数值或 `Box3.setFromObject(node).getCenter()`。

### 4.3 关节枢轴与动画钩子（GLB 坐标，米）

| 关节 | 位置 | 轴 | 说明 |
| --- | --- | --- | --- |
| 整臂回转（yaw） | `(0, 0, 0)` | **+Y** | 旋转空节点 **`arm`**；底座与铭牌不动。推荐幅度 `0.42 ± 0.35 rad`，缓动 1.2 s。 |
| 肩（pitch） | `(0, 0.175, 0)` | X | 大臂 + 肘/腕/夹爪一体摆动；见下方限制。 |
| 肘（pitch） | `(0, 0.435, −0.035)` | X | 小臂 + 腕/夹爪；见下方限制。 |
| 腕（pitch） | `(0, 0.430, 0.170)` | X | 腕部 + 夹爪；见下方限制。 |

**现成可用的只有 yaw**：`arm` 组原点就在底座中心，直接 `arm.rotation.y` 即可（`verify-glb.mjs` 里模拟 34.4° 旋转验证过：y 向高度不变，底座外轮廓不动，绕底座中心扫掠）。`status_led`、线缆都在 `arm` 组内，会跟着转，符合直觉。

肩/肘/腕是刚性网格、没有骨骼蒙皮。若要手动摆姿：

- 不要直接旋转单个 link 节点（它们的原点在 (0,0,0)，会绕底座转）；需要把它们放进一个以关节枢轴为原点的 `THREE.Group`（先 `position = pivot`，再对子节点做 `position -= pivot`），或直接用 `Box3` 算出枢轴后重设父组。
- 关节鼓/轴盖/装饰环/线缆/夹爪齿轮在关节处相互嵌合；小角度（±10–15°）微调一般视觉 OK；大角度会露出关节内部。**未做动画绑定**，建议保持静态或只做 yaw + 轻微 2–4° 呼吸式摆动。

### 4.4 材质（与 `DESIGN.md` 对齐）

| 材质名 | sRGB | Metallic | Roughness | 用量 |
| --- | --- | ---: | ---: | --- |
| `safety_orange` | `#d8612a` | 0.22 | 0.40 | 底盘腰线、肩叉架、大臂、夹爪掌/指、关节装饰环 |
| `cream_enamel` | `#f1e7d5` | 0.16 | 0.36 | 底座鼓身、小臂 |
| `deep_steel` | `#2b2f33` | 0.85 | 0.36 | 底盘、回转台、关节鼓、腕座、线夹、铭牌底板 |
| `brass` | `#b68a4e` | 0.95 | 0.28 | 螺栓、轴承环、轴盖、销轴、销齿轮、`R-01` 铭文 |
| `rubber_black` | `#161616` | 0.00 | 0.82 | 脚垫、指尖垫、线缆 |
| `teal_status` | `#3f8b82` | 0.00 | 0.30 | 回转台电源灯（emissive 同色 × 2.2，`KHR_materials_emissive_strength`） |

- 颜色在 Sculta 源里写的是 sRGB 十六进制换算值（如安全橙 `(0.847, 0.380, 0.165)`）；导出 GLB 时转线性，Three.js 加载后 `material.color.getHexString()` 回到 `d8612a` / `f1e7d5` / `2b2f33` / `b68a4e`（已由 `verify-glb.mjs` 逐项核对）。
- 全部为 `MeshStandardMaterial`；**无贴图、无 UV 需求、无透明材质**；仅一盏 LED 用了 emissive 扩展。
- 只靠 PBR 因子，足以在工房暖光 + 环境贴图下呈现哑光漆/阳极钢/机加工黄铜的差异；lead 的 `envMapIntensity = 0.7` 已设置。

---

## 5. Three.js 接入（与当前 lead 代码对齐）

lead 已在以下位置接好，本资产**无需再改 `site/src`**：

- `site/src/scene/workshop.ts`：
  - `GLTFLoader().load(assetUrl("models/desk-robot-arm.glb"), …)`；
  - `gltf.scene.name = "sculta-robot-arm"`；`position = ANCHORS.robotArmSpot`；`rotation.y = 0.42`；
  - 按高度自动缩放到 `targetH = 0.52`（`clamp(scale, 0.75, 1.5)`；我们 0.4925 → 1.056）；
  - 遍历 mesh 开 `castShadow / receiveShadow`、`envMapIntensity = 0.7`；加 `contactShadow`。
  - 因为底座 y=0、原点在底座中心，`arm.position` 直接落到台面即可，不需要额外抬升或平移。
- `site/src/scene/textures.ts`：`blueprintMaterial()` 用 `TextureLoader` 加载 `assets/img/blueprint-arm.svg`，作为 `map` + `emissiveMap`（`colorSpace = SRGBColorSpace`，anisotropy 8）；失败时保留 canvas 兜底。
- `site/src/scene/room.ts`：海报平面 `plane(0.86, 1.16, bpMat, …)`，位置 `[-4.52, 3.0, ROOM.back + 0.045]`。**我们的 1040×1400 竖版就是按这个 0.86:1.16 做的**；贴图不会变形。

**对场景的额外建议**

- 着色/阴影：`deep_steel` 金属度 0.85，在只有暖色点光时可能偏暗；已有 `envMapIntensity 0.7`，如显黑可提到 0.9–1.0 或给台面加一点冷补光。`cream_enamel` 在暖灯下会偏奶油黄，符合夜间工房。
- 自发光 LED：`teal_status` 使用 `KHR_materials_emissive_strength`，three r180 的 `GLTFLoader` 正常解析；若换用其它渲染器/导出管线请确认该扩展。LED 很小，若想让它在暗处更明显，可在外部把 `teal_status` 的 `emissiveIntensity` 调到 3–4。
- 每帧不要重建材质；30 个 mesh 节点 ≈ 30 draw call、11.7k tris，移动端无压力，无需 LOD。若想更省，可在加载后按材质合并静态部分（非必需）。
- 事件/热点：`workshop.ts` 已有 `arm.userData.zone = "launcher"`；如需点击机械臂，可对 `root` 做 `raycaster` 命中检测（mesh 的 `userData` 无额外标记，按 `object.name` 或父级 `sculta-robot-arm` 判断即可）。
- 若以后想调整静态摆姿/朝向：改 `rotation.y`（当前 0.42 rad ≈ 24°），或改 `ANCHORS.robotArmSpot`；不要改模型内部节点。
- 若海报平面尺寸变化：改 `build-blueprint.cjs` 的 `W/H` 与布局常量后重新生成（并务必保持宽高比一致）；或改 `room.ts` 平面尺寸。**请勿只改平面不重建海报**，否则会拉伸。

**最小加载示例（与 lead 代码等价）**

```ts
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const loader = new GLTFLoader();
loader.load("models/desk-robot-arm.glb", (gltf) => {
  const arm = gltf.scene;
  arm.position.set(4.98, 0.97, 1.38); // 台面锚点；底座 y=0 → 直接落在台面
  arm.rotation.y = 0.42;               // 静态朝向（+Z 前方转 24°）
  // 底座已经在 y=0；如需对齐 0.52 m 高：arm.scale.setScalar(0.52 / 0.4925)
  arm.traverse((o) => { if ((o as any).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(arm);

  // 轻微 yaw 动画：只转 "arm" 空组，底座/铭牌保持不动
  const yaw = arm.getObjectByName("arm")!;
  // yaw.rotation.y = Math.sin(t * 0.35) * 0.22;
});
```

---

## 6. 蓝图海报内容说明

- 视图：**A 侧视（Y–Z）**主图（0.414 × 0.493 m，带总高/总深尺寸与 `DATUM 0.000` 基准线）；**B 正视（X–Z）**（Ø0.230 × 0.493 m）；**C 俯视（X–Y）**（0.230 × 0.414 m）；**D 轴测 3/4**（原生轴测投影，附 GLB 轴向三轴标：X/Y/Z，Y-up、臂朝 +Z）。
- 右侧 `JOINT DATUMS` 表（GLB 米）：YAW / SHOULDER / ELBOW / WRIST / GRIPPER，以及原点、朝向、yaw 动画钩子、材质/节点数、`--strict` 状态。
- 标题栏：工房红印「工房」、`桌面机械臂 R-01`、`DESK-ROBOT ARM`、图号 `RW-001-A`、比例 `1:2`、日期 `2026-12-27`、材质色卡（6 色 + hex）、`WATERTIGHT · NM=0 · 30 PARTS · 6 MATERIALS`、`V=10112 / F=11696`、红章「工房 001 / 已校核」、手写体「把想法，做成会动的机器。」「先做出来，再调漂亮。 — 工房手记」。
- 尺寸取自 GLB 实际包围盒（0.230 × 0.414 × 0.493 m）；`SCALE 1:2` 为图纸标称，屏幕/贴图以实际显示为准；蓝图是展示用工程线稿，**不是**加工图，不包含公差/隐藏线虚线。
- 线稿来自 Sculta `draw --scene` 的特征边投影（二面角 > 22° 的边）；原生输出 15,168 条线；海报去重/滤噪后约 7,780 条（侧视 1,411 / 轴测 2,739 / 正视 1,802 / 俯视 1,828）。轴测视图较密是原生特征边 + 关节圆弧较多所致，属于「手绘工程图」质感；如要更空，可在 `build-blueprint.cjs` 提高 `THRESH.ISO` 或直接删掉某个视图组。
- **编码 / 可访问性**：SVG 以 `<?xml version="1.0" encoding="UTF-8"?>` 开头；根节点行保持纯 ASCII，`aria-label` 用英文（`Desk-Robot Arm R-01 assembly blueprint - DIY Robot Workshop`），中文可访问名放在 `<title>`（UTF-8：`桌面机械臂 R-01 装配蓝图 · DIY机器人工房 · 工房 001`）。这样旧编辑器/做编码嗅探的工具不会把头部中文误判成乱码；正文与标题中文均正常（已用 Chrome headless 截图与 .NET XML 解析核对；文件内无 U+FFFD 替换字符）。重新生成会保留该修复（逻辑在 `build-blueprint.cjs`）。

---

## 7. 校验结果（详见 `../deliverables/sculta/sculta-arm-verify.txt`）

- `sculta eval --strict --scene`：**30/30 部件 `WT=ok NM=0 B=0`**，退出码 0，0 警告。
- `verify-glb.mjs`：**23/23 PASS**，包括：
  - `GLTFLoader` 真实解析成功；30 mesh 节点 / 31 命名节点 / 6 材质 / 10,112 顶点 / 11,696 三角形；
  - 包围盒 `[-0.115, 0, -0.115]..[0.115, 0.4925, 0.299]`，`min.y = 0`；高度 0.4925 m（0.45–0.60 且 ≤0.65）；底座 Ø0.230（≤0.24）；
  - x 居中、底座在 Z 向居中、夹爪/齿轮朝 +Z（z=0.282）；
  - 30 个预期节点齐全；`arm` 空组存在且含 22 个子节点；8 个静态底座件在根；绕 Y 转动 `arm` 0.6 rad 后 y 高度不变、底座仍在原点；
  - 6 个材质存在，hex 与 DESIGN 色值逐项相等；无贴图；全部 `MeshStandardMaterial`；
  - 三个关节枢轴与文档一致（0.175 / 0.435 / 0.430）。
- `sculta --critique`（非最终构建）：会报 `PART_INTERSECTION`（关节/轴盖/线缆/夹指等为装配式嵌合）和 `FLOATING_SHELL`（多颗螺栓、两侧轴盖、两片指垫等在单个部件内是多个不相连壳体）。这是装配体建模的正常结果，**不是 `--strict` 失败**；所有部件自身水密。若将来要求「零相交」，需要把每个部件单独拆节点并做贴合/留缝，成本高且对展示无益。

---

## 8. 已知限制与注意事项

1. **不是网页框架**：`../archive/forma/` 不参与 Vite 构建，站点也没有任何 `forma` 运行时依赖；部署只需要 `site/public/models/desk-robot-arm.glb` 与 `site/public/assets/img/blueprint-arm.svg`。不要把这套资产描述成「Sculta 网站」；准确说法是「用 Sculta 离线建模/出图，Three.js 运行时加载」。
2. **静态刚性模型**：无骨骼、无蒙皮、无 morph target；固定姿态（夹爪夹着一枚黄铜小齿轮）。现成动画只有 `arm` 组绕 Y 的整臂回转；肩/肘/腕需自行建枢轴组（见 §4.3），大角度会露馅。
3. **节点实例化**：`gripper_finger_r` / `shoulder_drum` / `wrist_drum` / `turret` 复用其它节点的 mesh 并带 TRS；不要假设「一个节点一个 mesh」或「节点原点=几何中心」。节点名唯一；几何中心由 `Box3` 求。
4. **材质与光照**：无贴图/UV；金属度较高的深钢在低环境光下会偏暗（已有 envMapIntensity 0.7）；预览图使用 Sculta 自己的棚拍光，和工房实际灯光会有差异。LED 的 emissive 强度由 `KHR_materials_emissive_strength` 承载，three r180 支持；换引擎需确认。
5. **预览 PNG 不透明**：`../deliverables/sculta/sculta-arm*.png` 是浅灰/浅底 1024²，不是透明背景；海报 PNG 也不透明。它们用于验收/文档，不用于场景（场景用 SVG 贴图或直接加载 SVG）。
6. **蓝图是后处理排版**：几何投影是 Sculta 原生输出，但标题栏/材质色卡/尺寸/关节表/纸面风格是 `build-blueprint.cjs` 加的；原生 SVG 为横版 1200×900（与竖版墙面不匹配），故保留在 `site/assets/sculta/` 仅作溯源。脚本依赖原生 SVG，重建顺序见 §3.3。
7. **海报字体**：使用系统字体栈（Noto Serif/Sans SC、Consolas、KaiTi 等）。若在缺少中文字体的环境（如无头 Linux 容器）栅格化，中文可能回退成方框；浏览器端用户机器一般正常（与站点其它字体策略一致）。如需绝对可移植，可把文字转 path（会显著增大文件）。
8. **海报尺寸与墙面绑定**：1040×1400 是按 `room.ts` 的 0.86×1.16 平面设计的。改墙面/平面尺寸时请同步改海报（或让贴图保持等比 contain，不要 stretch）。
9. **原生 draw 较密**：轴测视图特征线多（2,739 条），在很小显示尺寸下会偏密；海报在 1400px 高度下可读。若只想要更简洁的图，可调 `THRESH` 或只保留侧视 + 轴测。
10. **forma 许可**：Sculta 为 GPL-3.0-or-later；仅作为离线工具使用。若分发 `../archive/forma/` 或修改版/二进制，需遵守其许可。生成的模型与图纸数据属于本站资产。
11. **未改动的范围**：`../archive/forma/**` 与 `site/src/**` 均未修改；本文档中引用的 lead 接入代码仅用于确认契约。若 lead 后续重命名 GLB/蓝图路径或改墙面尺寸，请同步更新本文件与 `build-blueprint.cjs`。
12. **模型版权/来源**：完全由本项目 `desk-robot-arm.sculta` 生成，无外部模型/贴图；`R-01` 为工房自编号（与海报图号 `RW-001-A`、底座铭牌一致）。

---

## 9. 如何修改模型（给后续维护者）

源文件：`site/assets/sculta/desk-robot-arm.sculta`（12 KB，注释齐全）。改完按 §3.1–3.4 重建 + 校验。

- **改颜色/质感**：改各部件 `| mat("name", color=(r,g,b), metallic=…, roughness=…)`。颜色是显示 sRGB 0–1（十六进制 ÷ 255）；保持 6 个材质名不变，`verify-glb.mjs` 的色值检查才继续通过（如改色请同步改 `verify-glb.mjs` 与海报色卡/`build-blueprint.cjs`）。
- **改尺寸**：`base_flange` 半径 0.115（≤0.12 才能保持底座 Ø≤0.24）；总高由肩/肘/腕枢轴与线缆顶决定；改完重跑 `verify-glb.mjs` 会核对高度 0.45–0.60、底座 ≤0.24、枢轴坐标（若故意改枢轴，同步改 `verify-glb.mjs` 与文档/海报 `JOINT DATUMS`）。
- **改摆姿**：大臂 `rot(-7.666)` + `move(0, 0.0175, 0.305)`；小臂 `rot(91.397)` + `move(0, -0.0675, 0.4325)`；肩 `S=(0,0,0.175)`、肘 `E=(0,0.035,0.435)`、腕 `W=(0,-0.170,0.430)`。改两端位置时需同步重算 `rot`/`move` 与轮毂局部 z（当前 ±0.1312 / ±0.1025），并保证夹爪/线缆跟随；改完必须 `verify-glb.mjs` + 重新出图。
- **改节点/做动画**：新增部件会自动成为节点；保持 `| group("arm")` 决定是否随整臂回转。若给新部件命名，记得更新 `verify-glb.mjs` 与本文档 §4.2。
- **改蓝图布局**：`build-blueprint.cjs` 里 `W/H`、`fit(...)` 目标框、各 panel 坐标；改完用 Chrome headless 截图核对（见 §3.3）。
- **换姿势/加细节**：可继续加小零件（夹爪、齿轮、线缆、铭牌、LED、螺栓都是加分项）；注意 `--strict` + 不要引入非流形；复杂布尔若失败，按 `../archive/forma/AGENTS.md` 建议拆成多个 named parts 而不是硬合并。

---

## 10. 快速验收清单

- [x] `site/public/models/desk-robot-arm.glb` 存在、312 KB、GLB 2.0、Y-up、米；30 部件、6 材质。
- [x] 总高 0.4925 m（0.45–0.60，≤0.65）；底座 Ø0.230（≤0.24）；底面 y=0；原点=底座中心；臂朝 +Z。
- [x] `site/public/assets/img/blueprint-arm.svg` 存在、215 KB、1040×1400（匹配墙面 0.86×1.16）、无外链。
- [x] 蓝图 SVG 编码/中文正常：XML UTF-8 声明 + 根节点 ASCII（aria-label 英文）+ 中文 `<title>`；XML 解析通过、无替换字符。
- [x] `../deliverables/sculta/sculta-arm.png`（iso 1024）、`sculta-arm-quad.png`、`sculta-arm-side.png`、`sculta-arm-blueprint.png` 存在。
- [x] `site/assets/sculta/desk-robot-arm.sculta` 源文件 + `build-blueprint.cjs` + `verify-glb.mjs` + 原生 SVG 存在。
- [x] `sculta eval --strict --scene` 退出码 0、30/30 `WT=ok NM=0 B=0`、0 警告。
- [x] `verify-glb.mjs` 23/23 PASS（含 `GLTFLoader` 真实加载、绕 Y 旋转 `arm`、材质 hex、枢轴）。
- [x] 未改动 `site/src/**`、`../archive/forma/**`；未加地面/灯光/环境到 GLB。
- [x] 海报/文档节点名、枢轴、材质、缩放、墙面比例与 lead 现有 `workshop.ts` / `room.ts` / `textures.ts` 对齐。
- [x] 本任务临时文件已清理：根目录、`site/` 下无 `_*`；`deliverables/` 仅保留 `sculta-arm*.png`、`sculta-arm-verify.txt` 及 lead/UI 的 `screenshots/`、`ui-shots/`（其中 `ui-shots/_texture-crop*.png` 为 lead/UI 的贴图测试截图，非本任务产物，未动）。

**一句话给 lead**：GLB 直接按现有 `workshop.ts` 逻辑加载即可；蓝图 SVG 已按 `room.ts` 的 0.86×1.16 竖版平面重排，不会拉伸；想让它动就转 `getObjectByName("arm")` 的 Y，底座和铭牌会保持不动。详细证据见 `../deliverables/sculta/sculta-arm-verify.txt`。
