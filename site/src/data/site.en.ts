import type { SiteContent } from "./types";

/**
 * DIY Robot Workshop · English site content
 *
 * Mirrors `site.ts` key for key, with the same IDs, indices, links, numbers and
 * legal placeholders. Voice: the workshop owner speaking — first person,
 * concrete, restrained. Brand: "DIY Robot Workshop", as in README.en.md.
 * Projects stay in their original order: 001–002 released, 003–005 in progress.
 */
export const siteContentEn: SiteContent = {
  meta: {
    title: "DIY Robot Workshop · Turn ideas into moving machines",
    description:
      "DIY Robot Workshop is a night-shift maker workshop: I design, build and program robots, and share open-source code, tutorials and build notes. I document a ping-pong ball launcher, a 4G + GPS anti-loss locator, UWB indoor positioning and more. Turn ideas into moving machines.",
    siteName: "DIY Robot Workshop",
    englishName: "ROBOT WORKSHOP",
    tagline: "Turn ideas into moving machines.",
    url: "https://amai100.github.io/diy.github.io/",
    email: "1323280131@qq.com",
    ogImage: "assets/img/og-cover.jpg",
    themeColor: "#17130f",
  },

  brand: {
    name: "DIY Robot Workshop",
    shortName: "Workshop",
    english: "ROBOT WORKSHOP",
    // The red seal is a brand mark, kept as-is; README.en.md calls it the “工房” seal.
    mark: "工房",
    established: "EST. DIY",
  },

  hero: {
    kicker: "ROBOTICS · MAKER · OPEN SOURCE",
    titleLines: ["Turn ideas,", "into moving", "machines."],
    highlight: "machines.",
    lead: "One person, one workshop. From mechanics and circuits to code, I take the ideas in my head and turn them, step by step, into real things that run and move. When something works, I film it; when I hit a snag, I write it down, so whoever comes next makes a few fewer wrong turns.",
    hint: "Drag to look around · Click objects · Esc back to overview",
    // Kept short so the hand-drawn arrow lands under the “Walk in” button,
    // matching the Chinese layout instead of pointing at empty space.
    annotation: "The lights are still on. Come in.",
  },

  stats: [
    { value: "05", label: "Content platforms" },
    { value: "03", label: "QQ groups" },
    { value: "02", label: "WeChat groups" },
    { value: "Still updating", label: "Workshop status" },
  ],

  zones: [
    {
      id: "overview",
      index: "00",
      label: "Overview",
      short: "Overview",
      kicker: "OVERVIEW",
      description:
        "The whole workshop is in front of you: workbench, monitor, resource wall and test bench, all lit up. Drag to look around, or click a spot and step in.",
    },
    {
      id: "workbench",
      index: "01",
      label: "Workbench",
      short: "Workshop",
      kicker: "ABOUT · THE WORKSHOP",
      description:
        "The wooden desk against the back wall, with the task lamp, soldering iron and oscilloscope. This is also where I tell the story of the workshop.",
    },
    {
      id: "archive",
      index: "02",
      label: "Project Archive",
      short: "Projects",
      kicker: "ARCHIVE · PROJECT FILES",
      description:
        "The monitor on the back wall holds the workshop's archive: projects taken through the whole process have their structure, code and what went wrong written up; the ones I'm still tinkering with get a placeholder for now.",
    },
    {
      id: "launcher",
      index: "03",
      label: "Launcher",
      short: "Launcher",
      kicker: "PROJECT 001 · LAUNCHER",
      description:
        "Prototype 001 sits here, on the test bench at the front right. Specs, demos and build notes are all in this file.",
    },
    {
      id: "resources",
      index: "04",
      label: "Resources",
      short: "Resources",
      kicker: "RESOURCES · THE WALL",
      description:
        "The pegboard and resource shelves on the left wall. CSDN notes, build packs, and the places I update regularly.",
    },
    {
      id: "contact",
      index: "05",
      label: "Contact",
      short: "Contact",
      kicker: "CONTACT",
      description:
        "The radio and the mailbox on the high shelf against the left wall. Want to talk about a project, make a suggestion or join the groups? It all starts here.",
    },
  ],

  about: {
    eyebrow: "ABOUT THE WORKSHOP · BUILD · CODE · SHARE",
    title: "About the Workshop",
    lead: "One person is still a workshop. I try to do what I love carefully and keep at it, then tell the process to anyone willing to get hands-on.",
    statement: "Don't just watch. Get hands-on and build.",
    paragraphs: [
      "DIY Robot Workshop is a small workshop where I build robots, and also where I write notes and make videos. Robot design, fabrication and programming: whatever I can do myself, I do. Starting from zero, I put a robot together piece by piece — its structure, circuits and code.",
      "What I record here isn't a list of finished products; it's the process of turning ideas into real things, again and again. From mechanical structure to embedded code, from sensor debugging to video logs, I try to take every project through the whole line: modelling, 3D printing, wiring, coding, debugging. It isn't about showing off something perfect. It's about making the process reusable: what went wrong written up as tutorials, open-source code and hardware designs made public where I can, finished projects turned into videos — so the next person makes a few fewer wrong turns, and beginners get stuck a little less often.",
      "There's no grand methodology here — just three plain habits I keep coming back to: start building, explain it clearly, and play together. Projects, tutorials, videos, build packs — in the end, they're all one thing: making it a little easier to get hands-on. You're welcome to build your own robot from scratch. If you get stuck, come ask at the workshop, or join a group and puzzle it out with fellow makers.",
    ],
    capabilities: [
      {
        index: "01",
        code: "MECH",
        title: "Mechanics & Structure",
        description:
          "From modelling and 3D printing to assembly and tuning — turning ideas into real parts that can take a load and move.",
      },
      {
        index: "02",
        code: "EMBED",
        title: "Embedded Control",
        description: "STM32, motors, servos and sensors — writing code that makes hardware move the way it should.",
      },
      {
        index: "03",
        code: "SENSE",
        title: "Sensing & Positioning",
        description:
          "UWB, 4G + GPS, OpenMV / K230 — helping machines know where they are and what they're seeing.",
      },
      {
        index: "04",
        code: "SHARE",
        title: "Recording & Sharing",
        description:
          "Bilibili videos, CSDN notes and build packs — turning the snags I've hit into experience that can be reused.",
      },
    ],
    principles: [
      {
        index: "01",
        title: "Start building",
        description:
          "You can read all you like; it's no substitute for soldering that first wire. Once a prototype runs, the real problems show themselves.",
      },
      {
        index: "02",
        title: "Explain it clearly",
        description:
          "Write the process down and film it. A snag only becomes someone else's shortcut once it's recorded.",
      },
      {
        index: "03",
        title: "Play together",
        description:
          "One person can go fast; a group can keep the fun going. Every discussion in the community counts.",
      },
    ],
    directions: [
      {
        index: "01",
        title: "Robot Projects",
        description:
          "Structure, control and sensing — I'd rather build one machine as completely as I can than stop at a demo.",
      },
      {
        index: "02",
        title: "Tutorials & Notes",
        description:
          "CSDN posts with source code, steps and notes on what went wrong, written so someone can actually follow along.",
      },
      {
        index: "03",
        title: "Video Logs",
        description:
          "Bilibili, Xiaohongshu and Douyin — recording each project from the first failure to a working run.",
      },
      {
        index: "04",
        title: "Build Packs",
        description:
          "Packing up what I learned from replicating projects — to lower the bar for getting started and save you a bit of wasted money.",
      },
    ],
    statusNote:
      "05 content platforms, 03 QQ groups and 02 WeChat groups are all still open. Projects, tutorials and materials will keep arriving, and the lights stay on.",
  },

  /**
   * Projects run in index order: 001–002 released, 003–005 in progress.
   * 001 deliberately has no cover image; the prototype on the test bench is the visual.
   */
  projects: [
    {
      id: "pingpong",
      index: "001",
      kind: "released",
      featured: true,
      year: "2026",
      title: "Ping-Pong Ball Launcher",
      category: "Robotics / Embedded",
      status: "Still iterating",
      summary:
        "A ping-pong ball launcher I built myself. It serves topspin, backspin and flat balls, with adjustable speed and frequency; an STM32 runs it, servos and a DC motor work together to launch the ball, and a touchscreen handles every control.",
      description:
        "From modelling the structure and 3D printing to the control program, I took this launcher through the whole process myself. It supports three serve modes — topspin, backspin and flat — with adjustable launch speed and frequency, all controlled from a single touchscreen. I'm still iterating on the structure and serve consistency. From a rough sketch to a machine that can serve ball after ball, the process has been more interesting than the result.",
      tags: ["STM32", "Servo gimbal", "Touchscreen", "3D printing", "DC motor"],
      specs: [
        { label: "Controller", value: "STM32" },
        { label: "Serve modes", value: "Topspin / backspin / flat" },
        { label: "Adjustments", value: "Speed and frequency" },
        { label: "Control", value: "Touchscreen" },
      ],
      links: [
        {
          label: "Watch the first-generation demo",
          href: "https://www.bilibili.com/video/BV1b6Lg6SEAa/",
          primary: true,
          external: true,
        },
        {
          label: "Bilibili channel",
          href: "https://space.bilibili.com/3494354003954471",
          external: true,
        },
      ],
      note: "The prototype is on the test bench on the right side of the workshop; demos and build notes are on Bilibili.",
      stationNote:
        "The machine on this bench is 001 itself — the hopper, friction wheels, gimbal and touchscreen are all still there. Press “Try one serve” and watch it actually launch a ball.",
    },
    {
      id: "gps-tracker",
      index: "002",
      kind: "released",
      year: "2026",
      title: "4G + GPS Anti-Loss Locator",
      category: "Locator Terminal / 4G + GPS",
      status: "Open-sourced · V1.0",
      summary:
        "An STM32F103-based 4G + GPS locator: GPS positioning, DHT11 temperature and humidity sensing, a local OLED display, and periodic reports to OneNET over 4G via MQTT. The board measures 50 × 75 mm and is powered over Type-C.",
      description:
        "V1.0 is finished and open-sourced. The main controller is an STM32F103: the GPS module sits on USART3 (9600 baud) and parses $GNRMC / $GPRMC / $GNGGA, converting degree-minute coordinates into decimal degrees. The 4G module sits on USART2 and uses AT commands to reach OneNET over MQTT, reporting temperature, humidity and coordinates about every 5 seconds. A DHT11 reads temperature and humidity, the OLED shows current readings and thresholds right on the device, and OneNET also lets me subscribe to a command topic — for example, to switch an LED on or off remotely.\n\nPCB: 50 × 75 mm, which fits within JLCPCB's free prototyping size limit; with Type-C power, a power bank or a Type-C battery pack can take it out the door. Replicating it costs around ¥100. Hardware and firmware files are on the JLC Open Source Plaza (OSHWHub); demos and the long outdoor test are on Bilibili.\n\nFor V2, I'd like to add base-station + WiFi-assisted positioning, low power, a geofence and OTA, then squeeze the size down a bit and give the host app a newer map API while I'm at it.",
      tags: ["STM32F103", "4G", "GPS", "DHT11", "OLED", "OneNET", "MQTT"],
      cover: "assets/img/projects/locator-v1.jpg",
      coverAlt:
        "4G + GPS anti-loss locator V1.0 hardware: STM32F103 main controller, ATGM336H GPS module, 4G module, DHT11 and OLED, with temperature, humidity and coordinates shown on the screen",
      specs: [
        { label: "Controller", value: "STM32F103 (Cortex-M3)" },
        { label: "Positioning", value: "GPS · NMEA (USART3 / 9600)" },
        { label: "Connectivity", value: "4G · AT commands · MQTT → OneNET" },
        { label: "Sensing", value: "DHT11 temperature & humidity" },
        { label: "Display", value: "OLED, live local readout" },
        { label: "Power", value: "Type-C (power bank / battery pack)" },
        { label: "Board", value: "50 × 75 mm · ~¥100 to replicate" },
        { label: "License", value: "CC BY-NC-SA 4.0" },
      ],
      links: [
        {
          label: "Watch the V1.0 demo and upgrade plans",
          href: "https://www.bilibili.com/video/BV1UzMh6xEnK/",
          primary: true,
          external: true,
        },
        {
          label: "Long-run outdoor tracking test",
          href: "https://www.bilibili.com/video/BV1LsLh6HEgo/",
          external: true,
        },
        {
          label: "JLC open-source project · V1.0",
          href: "https://oshwhub.com/amai100/ding-wei-qi-xiang-mu-v1-0",
          external: true,
        },
      ],
      note: "V1.0 is open-sourced: hardware, firmware and build notes are on the JLC Open Source Plaza; the demo video and outdoor tracking test are on Bilibili. For V2 I want to add base-station + WiFi positioning, low power, a geofence and OTA — still working out the approach.",
    },
    {
      id: "uwb-indoor",
      index: "003",
      kind: "wip",
      year: "2026",
      title: "UWB Indoor Positioning",
      category: "Positioning Experiments / UWB",
      status: "Organising materials",
      summary:
        "Ranging and positioning experiments with UWB modules — starting by turning the docs and debugging process into notes that can be reused.",
      description:
        "Ranging and positioning experiments built on UWB modules. I'm sorting through the module documentation and debugging process, turning them into notes that can be reused.",
      tags: ["UWB", "Ranging", "Indoor positioning"],
    },
    {
      id: "pingpong-v2",
      index: "004",
      kind: "wip",
      year: "2026",
      title: "Second-Generation Ping-Pong Ball Launcher",
      category: "Robotics / Embedded",
      status: "Reworking the structure",
      summary:
        "The next iteration of the first generation — both the structure and serve consistency are being reworked.",
      description:
        "The next iteration of the first generation. Both the structure and serve consistency are being reworked, with the aim of being more reliable and easier to assemble.",
      tags: ["Structure", "Serve mechanism", "Iteration"],
    },
    {
      id: "locator-v2",
      index: "005",
      kind: "wip",
      year: "2026",
      title: "Locator V2: Base Station + WiFi Positioning",
      category: "Locator Terminal / Iteration",
      status: "Exploring the design",
      summary:
        "V1.0 is already open-sourced and working. Next I want to add base-station and WiFi-assisted positioning, then low power, a geofence and OTA updates.",
      description:
        "The upgrade list for Locator V2: base-station + WiFi-assisted positioning, a low-power mode, a geofence and OTA updates — plus a smaller footprint and a host app using a newer map API. The design is still taking shape; I'll write it down as I go.",
      tags: ["Base-station positioning", "WiFi positioning", "Low power", "Geofence", "OTA"],
    },
  ],

  resources: {
    eyebrow: "DOCS & MATERIALS",
    title: "Resources & Shop / A Few Fewer Detours",
    lead: "The materials, source code and notes that turn up in my videos are all gathered in these two places. I'll keep adding to them — take a look first, then get hands-on.",
    items: [
      {
        id: "csdn",
        kicker: "DOCS / CSDN",
        title: "Everything from the videos is here",
        description:
          "Tutorials, source code and notes on what went wrong are updated as I go. If you want to replicate a project yourself, start with the notes on the blog.",
        meta: "Tutorials · Source code · Lessons learned · Updated regularly",
        cta: "Read the docs on CSDN",
        href: "https://diyjqr.blog.csdn.net/",
        tone: "teal",
      },
      {
        id: "taobao",
        kicker: "SHOP / TAOBAO",
        title: "Build Packs",
        description:
          "I've packed up what I learned replicating all kinds of robots into build packs — if it saves you even one snag, that's worth it. More replication notes will keep coming.",
        meta: "From ¥0.99",
        cta: "Take a look on Taobao",
        href: "https://m.tb.cn/h.6nXwFZj6hrlCBPG",
        tone: "amber",
      },
    ],
  },

  channels: {
    eyebrow: "FIND ME ONLINE",
    title: "Where else I post",
    lead: "Videos, notes, materials and community entry points are all here. Pick the platform you already use and come join in.",
    platforms: [
      {
        id: "bilibili",
        name: "Bilibili",
        tag: "MAIN / VIDEO",
        description:
          "I'm most active here. Project videos, build processes and lessons learned go up on Bilibili first.",
        href: "https://space.bilibili.com/3494354003954471",
      },
      {
        id: "xiaohongshu",
        name: "Xiaohongshu",
        tag: "VIDEO",
        description: "Videos are posted here too, plus the occasional build clip or project fragment.",
        href: "https://www.xiaohongshu.com/user/profile/64fe318a000000000200c68e",
      },
      {
        id: "douyin",
        name: "Douyin",
        tag: "SHORT VIDEO",
        description:
          "Videos are posted here too, in shorter form — a quick record of the moment a machine starts moving.",
        href: "https://v.douyin.com/uVyAlr0IoGc/",
      },
      {
        id: "csdn",
        name: "CSDN",
        tag: "NOTES / DOCS",
        description:
          "My learning notes live here. Tutorials, source code and lessons learned — good for a slow read and a second look later.",
        href: "https://diyjqr.blog.csdn.net/",
      },
      {
        id: "taobao",
        name: "Taobao Build Packs",
        tag: "SHOP / BUILD PACKS",
        description:
          "Build packs are listed here, from ¥0.99. More replication notes will keep coming.",
        href: "https://m.tb.cn/h.6nXwFZj6hrlCBPG",
      },
    ],
    community: {
      kicker: "COMMUNITY",
      title: "Scan to join a group — let's get through the snags together.",
      description:
        "There are currently 3 QQ groups and 2 WeChat groups; scan with your phone to join, trade notes and work through snags together.",
      counts: { qq: 3, wechat: 2 },
      qrImage: "assets/img/community-qr.png",
      qrAlt: "DIY Robot Workshop community QR code",
      hint: "If the QR code has expired, feel free to email me for the latest way in.",
    },
  },

  contact: {
    eyebrow: "GET IN TOUCH",
    title: "Got an idea? Let's build it together.",
    lead: "Project suggestions, business enquiries, or just a chat about robots — email me anytime. If you'd like to say hello, or talk about something else entirely, that's welcome too.",
    email: "1323280131@qq.com",
    emailLabel: "Email",
    copyLabel: "Copy email",
    copiedLabel: "Email copied",
    futurePlan:
      "I'll keep sharing more fun projects and growing the community. Got a new project you'd like to build together? Whether it's an idea, hardware or code, send me an email and let's talk.",
  },

  footer: {
    tagline:
      "A creative space focused on robot design, building and programming. Turn ideas into moving machines.",
    builtWith: "Built with care.",
    copyright: "© 2026 DIY Robot Workshop",
    // ICP and police filing numbers are empty in the source too: shown only once
    // confirmed, never invented. Hrefs and icon path are kept exactly as-is.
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
