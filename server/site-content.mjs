/**
 * Admin-editable site content: brand copy, top navigation labels, WIP projects
 * and the legal/ICP footer. Stored as one JSON document in SQLite and exposed:
 *   - GET /api/site-content.js  → window.__SITE_CONTENT__ for the 3D app
 *   - GET /api/admin/site-content / PUT /api/admin/site-content
 *   - portalCopyFor(lang) for the server-rendered article/contact pages
 */
import { db, nowIso } from "./db.mjs";
import { portalCopy } from "./portal-text.mjs";

const NAV_KEYS = ["workbench", "archive", "launcher", "resources", "contact", "journal", "note"];

export const DEFAULT_SITE_SETTINGS = {
  brand: {
    zh: "DIY机器人工房",
    en: "DIY Robot Workshop",
    taglineZh: "把想法，做成会动的机器。",
    taglineEn: "Turn ideas into moving machines.",
    heroZh: "把想法，|做成会动的机器。",
    heroEn: "Turn ideas,|into moving|machines.",
    highlightZh: "会动的机器。",
    highlightEn: "machines.",
  },
  pages: {
    hero: {
      leadZh:
        "一个人，一间工房。从结构、电路到代码，把脑子里的想法，一步步做成能跑、能动的实物。做成了拍下来，踩了坑写下来，让后来的人少走一点弯路。",
      leadEn:
        "One person, one workshop. From mechanics and circuits to code, I take the ideas in my head and turn them, step by step, into real things that run and move. When something works, I film it; when I hit a snag, I write it down, so whoever comes next makes a few fewer wrong turns.",
      annotationZh: "灯还亮着，进来看看。",
      annotationEn: "The lights are still on. Come in.",
      hintZh: "拖动环视 · 点击物件 · Esc 回全景",
      hintEn: "Drag to look around · Click objects · Esc back to overview",
    },
    about: {
      titleZh: "关于工房",
      titleEn: "About the Workshop",
      leadZh: "一个人，也是一间工房。把喜欢的事认真做久一点，再把过程讲给愿意动手的人听。",
      leadEn:
        "One person is still a workshop. I try to do what I love carefully and keep at it, then tell the process to anyone willing to get hands-on.",
      statementZh: "不做旁观者，直接上手造。",
      statementEn: "Don't just watch. Get hands-on and build.",
      paragraphsZh: [
        "DIY机器人工房是一间做机器人的小工房，也是我写笔记、拍视频的地方。机器人设计、制作、编程，能自己做的就自己动手；从零开始，把一台机器人的结构、电路和代码一点点搭起来。",
        "我记的不是成品清单，是一次次把想法变成实物的过程。从机械结构到嵌入式代码，从传感器调试到视频记录，每个项目都尽量走完建模、3D 打印、接线、写代码、调试的整条线。不是为了展示完美，而是让过程可以被复用：踩过的坑整理成教程，开源代码和硬件方案尽量公开，做过的项目拍成视频，让后来的人少走一点弯路，也帮刚入门的人少卡几次。",
        "这里没有太多方法论，只有三条一直在用的笨办法：先动手，讲清楚，一起玩。项目、教程、视频、资料包，说到底是一件事：让动手容易一点。欢迎你从零做一台自己的机器人；卡住了，来工房问问，或者进群找同好一起琢磨。",
      ].join("\n"),
      paragraphsEn: [
        "DIY Robot Workshop is a small workshop where I build robots, and also where I write notes and make videos. Robot design, fabrication and programming: whatever I can do myself, I do. Starting from zero, I put a robot together piece by piece — its structure, circuits and code.",
        "What I record here isn't a list of finished products; it's the process of turning ideas into real things, again and again. From mechanical structure to embedded code, from sensor debugging to video logs, I try to take every project through the whole line: modelling, 3D printing, wiring, coding, debugging. It isn't about showing off something perfect. It's about making the process reusable: what went wrong written up as tutorials, open-source code and hardware designs made public where I can, finished projects turned into videos — so the next person makes a few fewer wrong turns, and beginners get stuck a little less often.",
        "There's no grand methodology here — just three plain habits I keep coming back to: start building, explain it clearly, and play together. Projects, tutorials, videos, build packs — in the end, they're all one thing: making it a little easier to get hands-on. You're welcome to build your own robot from scratch. If you get stuck, come ask at the workshop, or join a group and puzzle it out with fellow makers.",
      ].join("\n"),
      statusNoteZh:
        "05 个内容平台、03 个 QQ 群、02 个微信群，都还开着。项目、教程和资料会陆续补，灯也一直亮着。",
      statusNoteEn:
        "05 content platforms, 03 QQ groups and 02 WeChat groups are all still open. Projects, tutorials and materials will keep arriving, and the lights stay on.",
    },
    resources: {
      titleZh: "资料与商店 / 少走一点弯路",
      titleEn: "Resources & Shop / A Few Fewer Detours",
      leadZh: "视频里出现的资料、源码和笔记，都整理在这两个地方。资料会持续补，先看，再动手。",
      leadEn:
        "The materials, source code and notes that turn up in my videos are all gathered in these two places. I'll keep adding to them — take a look first, then get hands-on.",
    },
    channels: {
      titleZh: "在别处更新",
      titleEn: "Where else I post",
      leadZh: "视频、笔记、资料和社群入口，都在这边。选一个你常用的平台，我们一起玩。",
      leadEn:
        "Videos, notes, materials and community entry points are all here. Pick the platform you already use and come join in.",
      communityTitleZh: "扫码进群，一起填坑",
      communityTitleEn: "Scan to join a group — let's get through the snags together.",
      communityDescriptionZh:
        "目前有 3 个 QQ 群和 2 个微信群，手机扫码即可进入，一起交流、一起填坑。",
      communityDescriptionEn:
        "There are currently 3 QQ groups and 2 WeChat groups; scan with your phone to join, trade notes and work through snags together.",
      communityHintZh: "二维码如过期，欢迎发邮件获取最新入口。",
      communityHintEn: "If the QR code has expired, feel free to email me for the latest way in.",
    },
    contact: {
      titleZh: "有想法？一起把它造出来。",
      titleEn: "Got an idea? Let's build it together.",
      leadZh:
        "项目建议、商务合作，或者只是单纯想聊聊机器人，都欢迎给我发邮件。想认识一下，或者聊点别的什么，也行。",
      leadEn:
        "Project suggestions, business enquiries, or just a chat about robots — email me anytime. If you'd like to say hello, or talk about something else entirely, that's welcome too.",
      futurePlanZh:
        "持续分享更多好玩的项目，把社区做大。有新项目想一起做？不管是想法、硬件还是代码，都可以发邮件聊聊。",
      futurePlanEn:
        "I'll keep sharing more fun projects and growing the community. Got a new project you'd like to build together? Whether it's an idea, hardware or code, send me an email and let's talk.",
    },
  },
  nav: {
    zh: {
      workbench: "工房",
      archive: "作品",
      launcher: "发球机",
      resources: "资料",
      contact: "联络",
      journal: "日志",
      note: "写留言",
    },
    en: {
      workbench: "Workshop",
      archive: "Projects",
      launcher: "Launcher",
      resources: "Resources",
      contact: "Contact",
      journal: "Journal",
      note: "Note",
    },
  },
  wip: [
    {
      id: "uwb-indoor",
      index: "003",
      year: "2026",
      titleZh: "UWB 室内定位",
      titleEn: "UWB Indoor Positioning",
      categoryZh: "定位实验 / UWB",
      categoryEn: "Positioning Experiments / UWB",
      statusZh: "资料整理",
      statusEn: "Organising materials",
      summaryZh: "用 UWB 模块做测距和定位实验，先把资料和调试过程整理成能复用的笔记。",
      summaryEn: "Ranging and positioning experiments with UWB modules — starting by turning the docs and debugging process into notes that can be reused.",
      tagsZh: "UWB, 测距, 室内定位",
      tagsEn: "UWB, Ranging, Indoor positioning",
    },
    {
      id: "pingpong-v2",
      index: "004",
      year: "2026",
      titleZh: "第二代乒乓球发球机",
      titleEn: "Second-Generation Ping-Pong Ball Launcher",
      categoryZh: "机器人 / 嵌入式",
      categoryEn: "Robotics / Embedded",
      statusZh: "结构迭代",
      statusEn: "Reworking the structure",
      summaryZh: "第一代的迭代版本，结构和发球稳定性都在重做。",
      summaryEn: "The next iteration of the first generation — both the structure and serve consistency are being reworked.",
      tagsZh: "结构, 发球机构, 迭代",
      tagsEn: "Structure, Serve mechanism, Iteration",
    },
    {
      id: "locator-v2",
      index: "005",
      year: "2026",
      titleZh: "定位器 V2：基站 + WiFi 定位",
      titleEn: "Locator V2: Base Station + WiFi Positioning",
      categoryZh: "定位终端 / 迭代",
      categoryEn: "Locator Terminal / Iteration",
      statusZh: "方案摸索",
      statusEn: "Exploring the design",
      summaryZh: "V1.0 已经开源能用，下一步想补上基站和 WiFi 辅助定位，再做低功耗、电子围栏和 OTA 升级。",
      summaryEn: "V1.0 is already open-sourced and working. Next I want to add base-station and WiFi-assisted positioning, then low power, a geofence and OTA updates.",
      tagsZh: "基站定位, WiFi 定位, 低功耗, 电子围栏, OTA",
      tagsEn: "Base-station positioning, WiFi positioning, Low power, Geofence, OTA",
    },
  ],
  released: [
    {
      id: "pingpong",
      index: "001",
      year: "2026",
      featured: true,
      titleZh: "乒乓球发球机",
      titleEn: "Ping-Pong Ball Launcher",
      categoryZh: "机器人 / 嵌入式",
      categoryEn: "Robotics / Embedded",
      statusZh: "持续迭代",
      statusEn: "Still iterating",
      summaryZh:
        "自己做的乒乓球发球机，支持上旋、下旋、直球三种球路，速度和频率都能调；STM32 控制，舵机与直流电机配合发球，触摸屏完成全部操作。",
      summaryEn:
        "A ping-pong ball launcher I built myself. It serves topspin, backspin and flat balls, with adjustable speed and frequency; an STM32 runs it, servos and a DC motor work together to launch the ball, and a touchscreen handles every control.",
      descriptionZh:
        "从结构建模、3D 打印到控制程序，这台发球机我完整走了一遍。支持上旋、下旋、直球三种发球模式，发球速度与频率可调，全部操作在一块触摸屏上完成。目前仍在持续迭代结构和发球稳定性。从一张草图到一台能连续发球的机器，过程比结果更有意思。",
      descriptionEn:
        "From modelling the structure and 3D printing to the control program, I took this launcher through the whole process myself. It supports three serve modes — topspin, backspin and flat — with adjustable launch speed and frequency, all controlled from a single touchscreen. I'm still iterating on the structure and serve consistency. From a rough sketch to a machine that can serve ball after ball, the process has been more interesting than the result.",
      tagsZh: "STM32, 舵机云台, 触摸屏, 3D 打印, 直流电机",
      tagsEn: "STM32, Servo gimbal, Touchscreen, 3D printing, DC motor",
      cover: "",
      coverAltZh: "",
      coverAltEn: "",
      specs: [
        { labelZh: "主控", labelEn: "Controller", valueZh: "STM32", valueEn: "STM32" },
        { labelZh: "球路", labelEn: "Serve modes", valueZh: "上旋 / 下旋 / 直球", valueEn: "Topspin / backspin / flat" },
        { labelZh: "调节", labelEn: "Adjustments", valueZh: "速度与频率可调", valueEn: "Speed and frequency" },
        { labelZh: "操作", labelEn: "Control", valueZh: "触摸屏", valueEn: "Touchscreen" },
      ],
      links: [
        {
          labelZh: "看第一代演示视频",
          labelEn: "Watch the first-generation demo",
          href: "https://www.bilibili.com/video/BV1b6Lg6SEAa/",
          primary: true,
          external: true,
        },
        {
          labelZh: "B 站主页",
          labelEn: "Bilibili channel",
          href: "https://space.bilibili.com/3494354003954471",
          primary: false,
          external: true,
        },
      ],
      noteZh: "原型在工房右侧试验台；演示与制作记录见 B 站。",
      noteEn: "The prototype is on the test bench on the right side of the workshop; demos and build notes are on Bilibili.",
      stationNoteZh:
        "台上那台就是 001 的本体，漏斗、摩擦轮、云台和触摸屏都还在。按「试发一球」，看它真的发一个。",
      stationNoteEn:
        "The machine on this bench is 001 itself — the hopper, friction wheels, gimbal and touchscreen are all still there. Press “Try one serve” and watch it actually launch a ball.",
    },
    {
      id: "gps-tracker",
      index: "002",
      year: "2026",
      featured: false,
      titleZh: "4G + GPS 防丢定位器",
      titleEn: "4G + GPS Anti-Loss Locator",
      categoryZh: "定位终端 / 4G + GPS",
      categoryEn: "Locator Terminal / 4G + GPS",
      statusZh: "已开源 · V1.0",
      statusEn: "Open-sourced · V1.0",
      summaryZh:
        "基于 STM32F103 的 4G + GPS 定位终端：GPS 定位、DHT11 温湿度、OLED 本地显示，经 4G 用 MQTT 定时上报 OneNET；板子 50 × 75 mm，Type-C 供电。",
      summaryEn:
        "An STM32F103-based 4G + GPS locator: GPS positioning, DHT11 temperature and humidity sensing, a local OLED display, and periodic reports to OneNET over 4G via MQTT. The board measures 50 × 75 mm and is powered over Type-C.",
      descriptionZh:
        "V1.0 已经做完并开源。主控是 STM32F103：GPS 模块走 USART3（9600 波特率），解析 $GNRMC / $GPRMC / $GNGGA，把度分格式换算成十进制度；4G 模块走 USART2，用 AT 指令经 MQTT 连上 OneNET，大约每 5 秒上报一次温度、湿度和经纬度。DHT11 采温湿度，OLED 现场显示当前值和阈值；OneNET 上还能订阅命令主题，比如远程开关 LED。\n\nPCB 是 50 × 75 mm，正好在嘉立创免费打样的尺寸内；Type-C 供电，充电宝或 Type-C 电池包都能带出门。复刻成本大约 ¥100，硬件和固件资料都放在嘉立创开源广场，演示与户外长测在 B 站。\n\n下一步想给 V2 加基站 + WiFi 辅助定位、低功耗、电子围栏和 OTA，再压一压体积，顺手换个新地图 API 的上位机。",
      descriptionEn:
        "V1.0 is finished and open-sourced. The main controller is an STM32F103: the GPS module sits on USART3 (9600 baud) and parses $GNRMC / $GPRMC / $GNGGA, converting degree-minute coordinates into decimal degrees. The 4G module sits on USART2 and uses AT commands to reach OneNET over MQTT, reporting temperature, humidity and coordinates about every 5 seconds. A DHT11 reads temperature and humidity, the OLED shows current readings and thresholds right on the device, and OneNET also lets me subscribe to a command topic — for example, to switch an LED on or off remotely.\n\nPCB: 50 × 75 mm, which fits within JLCPCB's free prototyping size limit; with Type-C power, a power bank or a Type-C battery pack can take it out the door. Replicating it costs around ¥100. Hardware and firmware files are on the JLC Open Source Plaza (OSHWHub); demos and the long outdoor test are on Bilibili.\n\nFor V2, I'd like to add base-station + WiFi-assisted positioning, low power, a geofence and OTA, then squeeze the size down a bit and give the host app a newer map API while I'm at it.",
      tagsZh: "STM32F103, 4G, GPS, DHT11, OLED, OneNET, MQTT",
      tagsEn: "STM32F103, 4G, GPS, DHT11, OLED, OneNET, MQTT",
      cover: "/assets/img/projects/locator-v1.jpg",
      coverAltZh:
        "4G + GPS 防丢定位器 V1.0 实物：STM32F103 主控、ATGM336H GPS 模块、4G 模块、DHT11 与 OLED，屏幕显示温湿度和经纬度",
      coverAltEn:
        "4G + GPS anti-loss locator V1.0 hardware: STM32F103 main controller, ATGM336H GPS module, 4G module, DHT11 and OLED, with temperature, humidity and coordinates shown on the screen",
      specs: [
        { labelZh: "主控", labelEn: "Controller", valueZh: "STM32F103（Cortex-M3）", valueEn: "STM32F103 (Cortex-M3)" },
        { labelZh: "定位", labelEn: "Positioning", valueZh: "GPS · NMEA（USART3 / 9600）", valueEn: "GPS · NMEA (USART3 / 9600)" },
        { labelZh: "联网", labelEn: "Connectivity", valueZh: "4G · AT 指令 · MQTT → OneNET", valueEn: "4G · AT commands · MQTT → OneNET" },
        { labelZh: "传感", labelEn: "Sensing", valueZh: "DHT11 温湿度", valueEn: "DHT11 temperature & humidity" },
        { labelZh: "显示", labelEn: "Display", valueZh: "OLED 本地实时显示", valueEn: "OLED, live local readout" },
        { labelZh: "供电", labelEn: "Power", valueZh: "Type-C（充电宝 / 电池包）", valueEn: "Type-C (power bank / battery pack)" },
        { labelZh: "板子", labelEn: "Board", valueZh: "50 × 75 mm · 复刻约 ¥100", valueEn: "50 × 75 mm · ~¥100 to replicate" },
        { labelZh: "开源协议", labelEn: "License", valueZh: "CC BY-NC-SA 4.0", valueEn: "CC BY-NC-SA 4.0" },
      ],
      links: [
        {
          labelZh: "看 V1.0 演示与升级思路",
          labelEn: "Watch the V1.0 demo and upgrade plans",
          href: "https://www.bilibili.com/video/BV1UzMh6xEnK/",
          primary: true,
          external: true,
        },
        {
          labelZh: "户外在线轨迹长测",
          labelEn: "Long-run outdoor tracking test",
          href: "https://www.bilibili.com/video/BV1LsLh6HEgo/",
          primary: false,
          external: true,
        },
        {
          labelZh: "嘉立创开源工程 · V1.0",
          labelEn: "JLC open-source project · V1.0",
          href: "https://oshwhub.com/amai100/ding-wei-qi-xiang-mu-v1-0",
          primary: false,
          external: true,
        },
      ],
      noteZh:
        "V1.0 已开源：硬件、固件和复刻说明在嘉立创开源广场；演示视频和户外轨迹测试在 B 站。V2 想加基站 + WiFi 定位、低功耗、电子围栏和 OTA，正在琢磨方案。",
      noteEn:
        "V1.0 is open-sourced: hardware, firmware and build notes are on the JLC Open Source Plaza; the demo video and outdoor tracking test are on Bilibili. For V2 I want to add base-station + WiFi positioning, low power, a geofence and OTA — still working out the approach.",
      stationNoteZh: "",
      stationNoteEn: "",
    },
  ],
  legal: {
    icp: "粤ICP备XXXXXXXX号（示例占位）",
    icpHref: "https://beian.miit.gov.cn/",
    police: "",
    policeHref: "https://www.beian.gov.cn/",
    copyrightZh: "© 2026 DIY机器人工房",
    copyrightEn: "© 2026 DIY Robot Workshop",
    builtWithZh: "用心搭建。",
    builtWithEn: "Built with care.",
  },
};

const clone = (value) => JSON.parse(JSON.stringify(value));

function cleanText(value, max, fallback = "") {
  if (typeof value !== "string") return fallback;
  return value.replace(/\r\n/g, "\n").trim().slice(0, max);
}

function cleanHref(value, fallback = "") {
  const raw = cleanText(value, 300, fallback);
  if (!raw) return "";
  if (raw.startsWith("/")) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : fallback;
  } catch {
    return fallback;
  }
}

function cleanTags(value) {
  return cleanText(value, 240)
    .split(/[,，]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 12)
    .join(", ");
}

function normalizeWip(list, defaults) {
  const source = Array.isArray(list) ? list.slice(0, 100) : defaults;
  return source
    .map((item, index) => {
      const fallback = source === defaults ? defaults[index] : {};
      const entry = {
        id: cleanText(item?.id, 60, "") || `wip-${String(index + 1).padStart(2, "0")}`,
        index: cleanText(item?.index, 8, "") || String(3 + index).padStart(3, "0"),
        year: cleanText(item?.year, 12, fallback.year || "2026"),
        titleZh: cleanText(item?.titleZh, 120),
        titleEn: cleanText(item?.titleEn, 160),
        categoryZh: cleanText(item?.categoryZh, 80),
        categoryEn: cleanText(item?.categoryEn, 100),
        statusZh: cleanText(item?.statusZh, 40),
        statusEn: cleanText(item?.statusEn, 60),
        summaryZh: cleanText(item?.summaryZh, 400),
        summaryEn: cleanText(item?.summaryEn, 500),
        tagsZh: cleanTags(item?.tagsZh ?? ""),
        tagsEn: cleanTags(item?.tagsEn ?? ""),
      };
      // A WIP row needs a headline in at least one language.
      return entry.titleZh || entry.titleEn ? entry : null;
    })
    .filter(Boolean);
}

function slugifyProjectId(input) {
  return String(input || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function cleanCover(value) {
  const raw = cleanText(value, 300, "");
  if (!raw) return "";
  if (raw.startsWith("/uploads/") || raw.startsWith("/assets/")) return raw;
  if (raw.startsWith("uploads/") || raw.startsWith("assets/")) return `/${raw}`;
  return /^https?:\/\//i.test(raw) ? raw : "";
}

function normalizeReleased(list, defaults) {
  const source = Array.isArray(list) ? list.slice(0, 100) : defaults;
  const usedIds = new Set();
  return source
    .map((item, index) => {
      const fallback = source === defaults ? defaults[index] : {};
      const titleZh = cleanText(item?.titleZh, 160);
      const titleEn = cleanText(item?.titleEn, 160);
      if (!titleZh && !titleEn) return null;

      const indexLabel = cleanText(item?.index, 8, "") || String(index + 1).padStart(3, "0");
      const baseId =
        slugifyProjectId(item?.id) ||
        slugifyProjectId(titleEn) ||
        slugifyProjectId(titleZh) ||
        `project-${String(index + 1).padStart(2, "0")}`;
      let id = baseId || `project-${String(index + 1).padStart(2, "0")}`;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${baseId}-${suffix}`;
        suffix += 1;
      }
      usedIds.add(id);

      const specs = (Array.isArray(item?.specs) ? item.specs : [])
        .slice(0, 20)
        .map((spec) => ({
          labelZh: cleanText(spec?.labelZh, 60),
          labelEn: cleanText(spec?.labelEn, 80),
          valueZh: cleanText(spec?.valueZh, 160),
          valueEn: cleanText(spec?.valueEn, 220),
        }))
        .filter((spec) => (spec.labelZh || spec.labelEn) && (spec.valueZh || spec.valueEn));

      const links = (Array.isArray(item?.links) ? item.links : [])
        .slice(0, 10)
        .map((link) => {
          const href = cleanHref(link?.href, "");
          const labelZh = cleanText(link?.labelZh, 60);
          const labelEn = cleanText(link?.labelEn, 80);
          if (!href || (!labelZh && !labelEn)) return null;
          return {
            labelZh,
            labelEn,
            href,
            primary: Boolean(link?.primary),
            external: link?.external === undefined ? /^https?:\/\//i.test(href) : Boolean(link.external),
          };
        })
        .filter(Boolean);

      const entry = {
        id,
        index: indexLabel,
        year: cleanText(item?.year, 12, fallback.year || "2026") || "2026",
        featured: Boolean(item?.featured),
        titleZh,
        titleEn,
        categoryZh: cleanText(item?.categoryZh, 80),
        categoryEn: cleanText(item?.categoryEn, 100),
        statusZh: cleanText(item?.statusZh, 40),
        statusEn: cleanText(item?.statusEn, 60),
        summaryZh: cleanText(item?.summaryZh, 400),
        summaryEn: cleanText(item?.summaryEn, 500),
        descriptionZh: cleanText(item?.descriptionZh, 6000),
        descriptionEn: cleanText(item?.descriptionEn, 9000),
        tagsZh: cleanTags(item?.tagsZh ?? ""),
        tagsEn: cleanTags(item?.tagsEn ?? ""),
        cover: cleanCover(item?.cover),
        coverAltZh: cleanText(item?.coverAltZh, 240),
        coverAltEn: cleanText(item?.coverAltEn, 320),
        specs,
        links,
        noteZh: cleanText(item?.noteZh, 800),
        noteEn: cleanText(item?.noteEn, 1200),
        stationNoteZh: cleanText(item?.stationNoteZh, 400),
        stationNoteEn: cleanText(item?.stationNoteEn, 600),
      };
      return entry;
    })
    .filter(Boolean)
    .map((entry, index, all) => ({
      ...entry,
      // Only one project can drive the 3D launcher bench. Prefer the first
      // featured entry; keep the rest unflagged to avoid ambiguous bindings.
      featured: entry.featured && all.findIndex((item) => item.featured) === index,
    }));
}

export function normalizeSiteSettings(input) {
  const defaults = DEFAULT_SITE_SETTINGS;
  const src = input && typeof input === "object" ? input : {};
  const srcBrand = src.brand && typeof src.brand === "object" ? src.brand : {};
  const srcNav = src.nav && typeof src.nav === "object" ? src.nav : {};
  const srcLegal = src.legal && typeof src.legal === "object" ? src.legal : {};
  const srcPages = src.pages && typeof src.pages === "object" ? src.pages : {};

  const navFor = (lang) => {
    const given = srcNav[lang] && typeof srcNav[lang] === "object" ? srcNav[lang] : null;
    const fallback = defaults.nav[lang];
    return Object.fromEntries(NAV_KEYS.map((key) => [key, cleanText(given?.[key], 24, fallback[key]) || fallback[key]]));
  };
  const pageGroup = (group, fields) =>
    Object.fromEntries(
      fields.map(([key, max]) => [
        key,
        cleanText(srcPages[group]?.[key], max, defaults.pages[group][key]),
      ]),
    );

  return {
    brand: {
      zh: cleanText(srcBrand.zh, 60, defaults.brand.zh) || defaults.brand.zh,
      en: cleanText(srcBrand.en, 80, defaults.brand.en) || defaults.brand.en,
      taglineZh: cleanText(srcBrand.taglineZh, 160, defaults.brand.taglineZh),
      taglineEn: cleanText(srcBrand.taglineEn, 180, defaults.brand.taglineEn),
      heroZh: cleanText(srcBrand.heroZh, 60, defaults.brand.heroZh) || defaults.brand.heroZh,
      heroEn: cleanText(srcBrand.heroEn, 100, defaults.brand.heroEn) || defaults.brand.heroEn,
      highlightZh: cleanText(srcBrand.highlightZh, 30, defaults.brand.highlightZh),
      highlightEn: cleanText(srcBrand.highlightEn, 40, defaults.brand.highlightEn),
    },
    nav: { zh: navFor("zh"), en: navFor("en") },
    pages: {
      hero: pageGroup("hero", [
        ["leadZh", 600],
        ["leadEn", 900],
        ["annotationZh", 60],
        ["annotationEn", 100],
        ["hintZh", 80],
        ["hintEn", 140],
      ]),
      about: pageGroup("about", [
        ["titleZh", 60],
        ["titleEn", 100],
        ["leadZh", 300],
        ["leadEn", 500],
        ["statementZh", 100],
        ["statementEn", 160],
        ["paragraphsZh", 6000],
        ["paragraphsEn", 9000],
        ["statusNoteZh", 220],
        ["statusNoteEn", 320],
      ]),
      resources: pageGroup("resources", [
        ["titleZh", 100],
        ["titleEn", 140],
        ["leadZh", 400],
        ["leadEn", 600],
      ]),
      channels: pageGroup("channels", [
        ["titleZh", 80],
        ["titleEn", 120],
        ["leadZh", 300],
        ["leadEn", 500],
        ["communityTitleZh", 100],
        ["communityTitleEn", 160],
        ["communityDescriptionZh", 400],
        ["communityDescriptionEn", 600],
        ["communityHintZh", 100],
        ["communityHintEn", 160],
      ]),
      contact: pageGroup("contact", [
        ["titleZh", 100],
        ["titleEn", 140],
        ["leadZh", 400],
        ["leadEn", 600],
        ["futurePlanZh", 400],
        ["futurePlanEn", 600],
      ]),
    },
    wip: normalizeWip(src.wip, defaults.wip),
    released: normalizeReleased(src.released, defaults.released),
    legal: {
      icp: cleanText(srcLegal.icp, 120, defaults.legal.icp),
      icpHref: cleanHref(srcLegal.icpHref, defaults.legal.icpHref),
      police: cleanText(srcLegal.police, 120, defaults.legal.police),
      policeHref: cleanHref(srcLegal.policeHref, defaults.legal.policeHref),
      copyrightZh: cleanText(srcLegal.copyrightZh, 120, defaults.legal.copyrightZh),
      copyrightEn: cleanText(srcLegal.copyrightEn, 140, defaults.legal.copyrightEn),
      builtWithZh: cleanText(srcLegal.builtWithZh, 80, defaults.legal.builtWithZh),
      builtWithEn: cleanText(srcLegal.builtWithEn, 100, defaults.legal.builtWithEn),
    },
  };
}

export function getSiteSettings() {
  try {
    const row = db.prepare("SELECT value FROM site_settings WHERE key = 'site'").get();
    if (!row?.value) return clone(DEFAULT_SITE_SETTINGS);
    return normalizeSiteSettings(JSON.parse(row.value));
  } catch {
    return clone(DEFAULT_SITE_SETTINGS);
  }
}

export function saveSiteSettings(input) {
  const settings = normalizeSiteSettings(input);
  db.prepare(
    `INSERT INTO site_settings (key, value, updated_at) VALUES ('site', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).run(JSON.stringify(settings), nowIso());
  return settings;
}

/** Server-rendered portal copy merged with the site-content settings. */
export function portalCopyFor(lang) {
  const normalized = lang === "en" ? "en" : "zh";
  const base = portalCopy[normalized];
  const settings = getSiteSettings();
  const nav = settings.nav[normalized];
  const legal = settings.legal;
  const siteName = normalized === "en" ? settings.brand.en : settings.brand.zh;
  const tagline = normalized === "en" ? settings.brand.taglineEn : settings.brand.taglineZh;
  // Rebrand the static meta strings / footer labels that ship in portalCopy.
  const rebrand = (text) => (typeof text === "string" ? text.replaceAll(base.siteName, siteName) : text);
  return {
    ...base,
    siteName,
    navHome: nav.workbench,
    navJournal: nav.journal,
    navContact: nav.note,
    navWorkbench: nav.workbench,
    navArchive: nav.archive,
    navLauncher: nav.launcher,
    navResources: nav.resources,
    navContactZone: nav.contact,
    footerTagline: tagline,
    footerHome: normalized === "en" ? "Home" : "首页",
    footerJournal: nav.journal,
    footerContact: nav.note,
    footerCopyright: normalized === "en" ? legal.copyrightEn : legal.copyrightZh,
    footerBuilt: normalized === "en" ? legal.builtWithEn : legal.builtWithZh,
    journalMetaTitle: rebrand(base.journalMetaTitle),
    journalMetaDescription: rebrand(base.journalMetaDescription),
    contactMetaTitle: rebrand(base.contactMetaTitle),
    contactMetaDescription: rebrand(base.contactMetaDescription),
    errorMetaTitle: rebrand(base.errorMetaTitle),
    legal: {
      icp: legal.icp,
      icpHref: legal.icpHref,
      police: legal.police,
      policeHref: legal.policeHref,
    },
  };
}

export function siteContentScript() {
  // It is served as an external same-origin script (CSP script-src 'self').
  return `window.__SITE_CONTENT__ = ${JSON.stringify(getSiteSettings()).replace(/</g, "\\u003c")};\n`;
}
