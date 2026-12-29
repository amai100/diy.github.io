import type { SiteContent } from "./types";
import { isEn } from "../i18n";
import { siteContentEn } from "./site.en";
import { applySiteSettings } from "./site-settings";

/**
 * DIY机器人工房 · 站点内容（唯一数据源）
 *
 * 维护约定：
 * - 加新项目：只在 `projects` 末尾追加一项，`index` 顺着往下排（001、002、003…）。
 *   已发布项目用 kind: "released"，在研项目用 kind: "wip"；完成后改 kind 即可。
 * - 项目封面可省略（cover / coverAlt 都是可选的）。001 故意不配图：旧乒乓球图片
 *   不再使用，视觉交给 3D 工房右前试验台上的原型。
 * - 语气：工房主人自己说话。第一人称、具体、克制，短句优先；不写广告套话。
 * - 事实、数字、链接以原站为准；改动请同步更新 docs/content-audit.md。
 */
const siteContentZh: SiteContent = {
  meta: {
    title: "DIY机器人工房 · 把想法做成会动的机器",
    description:
      "DIY机器人工房是一间夜班创客工房：专注机器人设计、制作与编程，分享开源代码、教程与复刻资料。记录乒乓球发球机、4G + GPS 防丢定位器、UWB 室内定位等项目。把想法，做成会动的机器。",
    siteName: "DIY机器人工房",
    englishName: "ROBOT WORKSHOP",
    tagline: "把想法，做成会动的机器。",
    url: "https://amai100.github.io/diy.github.io/",
    email: "1323280131@qq.com",
    ogImage: "assets/img/og-cover.jpg",
    themeColor: "#17130f",
  },

  brand: {
    name: "DIY机器人工房",
    shortName: "工房",
    english: "ROBOT WORKSHOP",
    mark: "工房",
    established: "EST. DIY",
  },

  hero: {
    kicker: "机器人 · 创客 · 开源",
    titleLines: ["把想法，", "做成会动的机器。"],
    highlight: "会动的机器。",
    lead: "一个人，一间工房。从结构、电路到代码，把脑子里的想法，一步步做成能跑、能动的实物。做成了拍下来，踩了坑写下来，让后来的人少走一点弯路。",
    hint: "拖动环视 · 点击物件 · Esc 回全景",
    annotation: "灯还亮着，进来看看。",
  },

  stats: [
    { value: "05", label: "内容平台" },
    { value: "03", label: "QQ 群" },
    { value: "02", label: "微信群" },
    { value: "持续更新", label: "工房状态" },
  ],

  zones: [
    {
      id: "overview",
      index: "00",
      label: "全景",
      short: "全景",
      kicker: "全景",
      description:
        "整间工房就在眼前：工作台、显示器、资料墙和试验台，都亮着灯。拖动环视，或者点个地方走进去。",
    },
    {
      id: "workbench",
      index: "01",
      label: "工作台",
      short: "工房",
      kicker: "关于工房",
      description:
        "后墙那张木桌，台灯、烙铁、示波器都在这儿。关于工房的事，也在这儿讲。",
    },
    {
      id: "archive",
      index: "02",
      label: "作品档案",
      short: "作品",
      kicker: "作品档案",
      description:
        "后墙显示器里存着工房的档案：走完全流程的项目，结构、代码和坑都整理出来；还在折腾的，先留个位置。",
    },
    {
      id: "launcher",
      index: "03",
      label: "发球机",
      short: "发球机",
      kicker: "项目 001 · 发球机",
      description:
        "右前试验台，001 号原型就摆在这儿。参数、演示和制作记录，都收在这份档案里。",
    },
    {
      id: "resources",
      index: "04",
      label: "资料墙",
      short: "资料",
      kicker: "资料墙",
      description:
        "左墙的洞洞板和资料架。CSDN 笔记、复刻资料包，还有平时更新的几个地方。",
    },
    {
      id: "contact",
      index: "05",
      label: "联络",
      short: "联络",
      kicker: "联络",
      description:
        "左墙高架上的收音机和信箱。想聊项目、提建议、进群，都从这儿开始。",
    },
  ],

  about: {
    eyebrow: "关于工房 · 动手 · 写码 · 分享",
    title: "关于工房",
    lead: "一个人，也是一间工房。把喜欢的事认真做久一点，再把过程讲给愿意动手的人听。",
    statement: "不做旁观者，直接上手造。",
    paragraphs: [
      "DIY机器人工房是一间做机器人的小工房，也是我写笔记、拍视频的地方。机器人设计、制作、编程，能自己做的就自己动手；从零开始，把一台机器人的结构、电路和代码一点点搭起来。",
      "我记的不是成品清单，是一次次把想法变成实物的过程。从机械结构到嵌入式代码，从传感器调试到视频记录，每个项目都尽量走完建模、3D 打印、接线、写代码、调试的整条线。不是为了展示完美，而是让过程可以被复用：踩过的坑整理成教程，开源代码和硬件方案尽量公开，做过的项目拍成视频，让后来的人少走一点弯路，也帮刚入门的人少卡几次。",
      "这里没有太多方法论，只有三条一直在用的笨办法：先动手，讲清楚，一起玩。项目、教程、视频、资料包，说到底是一件事：让动手容易一点。欢迎你从零做一台自己的机器人；卡住了，来工房问问，或者进群找同好一起琢磨。",
    ],
    capabilities: [
      {
        index: "01",
        code: "结构",
        title: "机械与结构",
        description:
          "从建模、3D 打印到装配调试，把想法做成能承力、能运动的实体。",
      },
      {
        index: "02",
        code: "嵌入",
        title: "嵌入式控制",
        description: "STM32、电机、舵机与传感器，写代码让硬件按预期动起来。",
      },
      {
        index: "03",
        code: "感知",
        title: "传感与定位",
        description:
          "UWB、4G + GPS、OpenMV / K230，让机器知道自己在哪、看到了什么。",
      },
      {
        index: "04",
        code: "分享",
        title: "记录与分享",
        description:
          "B 站视频、CSDN 笔记、资料包，把踩过的坑整理成能复用的经验。",
      },
    ],
    principles: [
      {
        index: "01",
        title: "先动手",
        description:
          "看得再多，不如先焊上第一根线。原型跑起来，问题才会真正暴露。",
      },
      {
        index: "02",
        title: "讲清楚",
        description:
          "把过程写下来、拍下来。踩过的坑只有被记录，才能变成别人的捷径。",
      },
      {
        index: "03",
        title: "一起玩",
        description:
          "一个人可以走得快，一群人能玩得久。社群里的每一次讨论都算数。",
      },
    ],
    directions: [
      {
        index: "01",
        title: "机器人项目",
        description:
          "结构、控制、传感，尽量完整地做一台，而不是只停在演示。",
      },
      {
        index: "02",
        title: "教程与笔记",
        description:
          "CSDN 上的源码、步骤和踩坑记录，尽量写成能照着做的版本。",
      },
      {
        index: "03",
        title: "视频记录",
        description: "B 站、小红书和抖音，记录项目从失败到跑通的过程。",
      },
      {
        index: "04",
        title: "资料包",
        description:
          "把复刻经验打包整理，降低上手门槛，少花一点冤枉钱。",
      },
    ],
    statusNote:
      "05 个内容平台、03 个 QQ 群、02 个微信群，都还开着。项目、教程和资料会陆续补，灯也一直亮着。",
  },

  /**
 * 项目按编号顺序排列：001–002 已发布，003–005 在研。
   * 以后加项目只追加；已发布项目的封面可省略（没有就用档案纸排版）。
   */
  projects: [
    {
      id: "pingpong",
      index: "001",
      kind: "released",
      featured: true,
      year: "2026",
      title: "乒乓球发球机",
      category: "机器人 / 嵌入式",
      status: "持续迭代",
      summary:
        "自己做的乒乓球发球机，支持上旋、下旋、直球三种球路，速度和频率都能调；STM32 控制，舵机与直流电机配合发球，触摸屏完成全部操作。",
      description:
        "从结构建模、3D 打印到控制程序，这台发球机我完整走了一遍。支持上旋、下旋、直球三种发球模式，发球速度与频率可调，全部操作在一块触摸屏上完成。目前仍在持续迭代结构和发球稳定性。从一张草图到一台能连续发球的机器，过程比结果更有意思。",
      tags: ["STM32", "舵机云台", "触摸屏", "3D 打印", "直流电机"],
      specs: [
        { label: "主控", value: "STM32" },
        { label: "球路", value: "上旋 / 下旋 / 直球" },
        { label: "调节", value: "速度与频率可调" },
        { label: "操作", value: "触摸屏" },
      ],
      links: [
        {
          label: "看第一代演示视频",
          href: "https://www.bilibili.com/video/BV1b6Lg6SEAa/",
          primary: true,
          external: true,
        },
        {
          label: "B 站主页",
          href: "https://space.bilibili.com/3494354003954471",
          external: true,
        },
      ],
      note: "原型在工房右侧试验台；演示与制作记录见 B 站。",
      stationNote:
        "台上那台就是 001 的本体，漏斗、摩擦轮、云台和触摸屏都还在。按「试发一球」，看它真的发一个。",
    },
    {
      id: "gps-tracker",
      index: "002",
      kind: "released",
      year: "2026",
      title: "4G + GPS 防丢定位器",
      category: "定位终端 / 4G + GPS",
      status: "已开源 · V1.0",
      summary:
        "基于 STM32F103 的 4G + GPS 定位终端：GPS 定位、DHT11 温湿度、OLED 本地显示，经 4G 用 MQTT 定时上报 OneNET；板子 50 × 75 mm，Type-C 供电。",
      description:
        "V1.0 已经做完并开源。主控是 STM32F103：GPS 模块走 USART3（9600 波特率），解析 $GNRMC / $GPRMC / $GNGGA，把度分格式换算成十进制度；4G 模块走 USART2，用 AT 指令经 MQTT 连上 OneNET，大约每 5 秒上报一次温度、湿度和经纬度。DHT11 采温湿度，OLED 现场显示当前值和阈值；OneNET 上还能订阅命令主题，比如远程开关 LED。\n\nPCB 是 50 × 75 mm，正好在嘉立创免费打样的尺寸内；Type-C 供电，充电宝或 Type-C 电池包都能带出门。复刻成本大约 ¥100，硬件和固件资料都放在嘉立创开源广场，演示与户外长测在 B 站。\n\n下一步想给 V2 加基站 + WiFi 辅助定位、低功耗、电子围栏和 OTA，再压一压体积，顺手换个新地图 API 的上位机。",
      tags: ["STM32F103", "4G", "GPS", "DHT11", "OLED", "OneNET", "MQTT"],
      cover: "assets/img/projects/locator-v1.jpg",
      coverAlt:
        "4G + GPS 防丢定位器 V1.0 实物：STM32F103 主控、ATGM336H GPS 模块、4G 模块、DHT11 与 OLED，屏幕显示温湿度和经纬度",
      specs: [
        { label: "主控", value: "STM32F103（Cortex-M3）" },
        { label: "定位", value: "GPS · NMEA（USART3 / 9600）" },
        { label: "联网", value: "4G · AT 指令 · MQTT → OneNET" },
        { label: "传感", value: "DHT11 温湿度" },
        { label: "显示", value: "OLED 本地实时显示" },
        { label: "供电", value: "Type-C（充电宝 / 电池包）" },
        { label: "板子", value: "50 × 75 mm · 复刻约 ¥100" },
        { label: "开源协议", value: "CC BY-NC-SA 4.0" },
      ],
      links: [
        {
          label: "看 V1.0 演示与升级思路",
          href: "https://www.bilibili.com/video/BV1UzMh6xEnK/",
          primary: true,
          external: true,
        },
        {
          label: "户外在线轨迹长测",
          href: "https://www.bilibili.com/video/BV1LsLh6HEgo/",
          external: true,
        },
        {
          label: "嘉立创开源工程 · V1.0",
          href: "https://oshwhub.com/amai100/ding-wei-qi-xiang-mu-v1-0",
          external: true,
        },
      ],
      note: "V1.0 已开源：硬件、固件和复刻说明在嘉立创开源广场；演示视频和户外轨迹测试在 B 站。V2 想加基站 + WiFi 定位、低功耗、电子围栏和 OTA，正在琢磨方案。",
    },
    {
      id: "uwb-indoor",
      index: "003",
      kind: "wip",
      year: "2026",
      title: "UWB 室内定位",
      category: "定位实验 / UWB",
      status: "资料整理",
      summary:
        "用 UWB 模块做测距和定位实验，先把资料和调试过程整理成能复用的笔记。",
      description:
        "基于 UWB 模块的测距与定位实验，正在把模块资料和调试过程整理成可以复用的笔记。",
      tags: ["UWB", "测距", "室内定位"],
    },
    {
      id: "pingpong-v2",
      index: "004",
      kind: "wip",
      year: "2026",
      title: "第二代乒乓球发球机",
      category: "机器人 / 嵌入式",
      status: "结构迭代",
      summary: "第一代的迭代版本，结构和发球稳定性都在重做。",
      description:
        "第一代的迭代版本，结构和发球稳定性都在重做，目标是更可靠、更好装配。",
      tags: ["结构", "发球机构", "迭代"],
    },
    {
      id: "locator-v2",
      index: "005",
      kind: "wip",
      year: "2026",
      title: "定位器 V2：基站 + WiFi 定位",
      category: "定位终端 / 迭代",
      status: "方案摸索",
      summary:
        "V1.0 已经开源能用，下一步想补上基站和 WiFi 辅助定位，再做低功耗、电子围栏和 OTA 升级。",
      description:
        "定位器 V2 的升级清单：基站 + WiFi 辅助定位、低功耗模式、电子围栏、OTA 升级，顺便把体积压一压、换个新地图 API 的上位机。方案还在摸索，做一段记一段。",
      tags: ["基站定位", "WiFi 定位", "低功耗", "电子围栏", "OTA"],
    },
  ],

  resources: {
    eyebrow: "资料与文档",
    title: "资料与商店 / 少走一点弯路",
    lead: "视频里出现的资料、源码和笔记，都整理在这两个地方。资料会持续补，先看，再动手。",
    items: [
      {
        id: "csdn",
        kicker: "资料 · CSDN",
        title: "视频里的资料，都在这里",
        description:
          "教程、源码、踩坑记录持续更新中。想自己动手复刻，可以先从博客里的笔记开始。",
        meta: "教程 · 源码 · 踩坑记录 · 持续更新",
        cta: "去 CSDN 看资料",
        href: "https://diyjqr.blog.csdn.net/",
        tone: "teal",
      },
      {
        id: "taobao",
        kicker: "店铺 · 淘宝",
        title: "复刻资料包",
        description:
          "把我复刻各种机器人的经历打包成资料包，能少踩一个坑是一个。更多复刻经历会持续发布。",
        meta: "¥0.99 起",
        cta: "去淘宝看看",
        href: "https://m.tb.cn/h.6nXwFZj6hrlCBPG",
        tone: "amber",
      },
    ],
  },

  channels: {
    eyebrow: "在这些地方找到我",
    title: "在别处更新",
    lead: "视频、笔记、资料和社群入口，都在这边。选一个你常用的平台，我们一起玩。",
    platforms: [
      {
        id: "bilibili",
        name: "哔哩哔哩",
        tag: "主站 · 视频",
        description:
          "平时活跃在这里。项目视频、制作过程和踩坑记录，都先发在 B 站。",
        href: "https://space.bilibili.com/3494354003954471",
      },
      {
        id: "xiaohongshu",
        name: "小红书",
        tag: "视频",
        description: "视频同步更新到这里，偶尔也发一些制作片段和项目碎片。",
        href: "https://www.xiaohongshu.com/user/profile/64fe318a000000000200c68e",
      },
      {
        id: "douyin",
        name: "抖音",
        tag: "短视频",
        description:
          "视频同步更新到这里，用更短的方式记录机器动起来的瞬间。",
        href: "https://v.douyin.com/uVyAlr0IoGc/",
      },
      {
        id: "csdn",
        name: "CSDN",
        tag: "笔记 · 文档",
        description:
          "学习笔记分享在这里。教程、源码和踩坑记录，适合慢慢看、反复查。",
        href: "https://diyjqr.blog.csdn.net/",
      },
      {
        id: "taobao",
        name: "淘宝资料包",
        tag: "店铺 · 资料包",
        description:
          "复刻资料包放在这里，¥0.99 起。更多复刻经历会持续发布。",
        href: "https://m.tb.cn/h.6nXwFZj6hrlCBPG",
      },
    ],
    community: {
      kicker: "社群",
      title: "扫码进群，一起填坑",
      description:
        "目前有 3 个 QQ 群和 2 个微信群，手机扫码即可进入，一起交流、一起填坑。",
      counts: { qq: 3, wechat: 2 },
      qrImage: "assets/img/community-qr.png",
      qrAlt: "DIY机器人工房社群二维码",
      hint: "二维码如过期，欢迎发邮件获取最新入口。",
    },
  },

  contact: {
    eyebrow: "联系工房",
    title: "有想法？一起把它造出来。",
    lead: "项目建议、商务合作，或者只是单纯想聊聊机器人，都欢迎给我发邮件。想认识一下，或者聊点别的什么，也行。",
    email: "1323280131@qq.com",
    emailLabel: "邮箱",
    copyLabel: "复制邮箱",
    copiedLabel: "邮箱已复制",
    futurePlan:
      "持续分享更多好玩的项目，把社区做大。有新项目想一起做？不管是想法、硬件还是代码，都可以发邮件聊聊。",
  },

  footer: {
    tagline:
      "一个专注于机器人设计、制作和编程的创意空间。把想法，做成会动的机器。",
    builtWith: "用心搭建。",
    copyright: "© 2026 DIY机器人工房",
    // 原站这两处是占位符（xxxxxxxxxx / xxxxxxxx），这里留空：有值再显示，不编造备案号。
    // 原始占位与链接见 docs/content-audit.md「待确认」一节。
    legal: {
      icp: "",
      icpHref: "https://beian.miit.gov.cn/",
      police: "",
      policeHref:
        "http://www.beian.gov.cn/portal/registerSystemInfo?recordcode=32011402011336",
      policeIcon: "assets/img/beian.png",
    },
  },
};

// Admin-managed overrides (brand / top-nav labels / WIP projects / legal)
// arrive via /api/site-content.js before this module runs.
applySiteSettings(siteContentZh, siteContentEn);

/** Active language content. Chosen once when the page loads (zh default). */
export const siteContent: SiteContent = isEn ? siteContentEn : siteContentZh;
