// build-blueprint.cjs — turn the raw `sculta draw --scene` SVG into the wall-poster
// blueprint used by the workshop scene.
//
//   Input : site/assets/sculta/desk-robot-arm.blueprint.native.svg  (native, 1200x900)
//   Output: site/public/assets/img/blueprint-arm.svg               (1040x1400 portrait poster)
//
// Why portrait: site/src/scene/room.ts hangs the blueprint on a 0.86 m × 1.16 m
// (aspect 0.741) wall plane, so the poster is laid out at 1040×1400 (aspect 0.743)
// to map onto that plane with <0.2 % stretch. The earlier landscape draft would
// have been squashed ~1.9× horizontally as a texture.
//
// What the script does (no dependencies, plain Node):
//   1. Parses the four native feature-line groups (FRONT / RIGHT / TOP / ISOMETRIC)
//      emitted by Sculta — the actual projected geometry is kept 1:1.
//   2. De-duplicates coincident segments and drops sub-pixel chatter, then re-lays
//      the views out as a poster: side elevation + front + plan on the left, tall
//      isometric + joint/notes panel on the right.
//   3. Adds an archival-paper frame, title block, material swatches, dimensions,
//      joint datums (GLB metres), red workshop stamp and sheet metadata.
//
// Usage: node site/assets/sculta/build-blueprint.cjs
'use strict';
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const SITE = path.resolve(HERE, '..', '..');
const NATIVE = path.join(HERE, 'desk-robot-arm.blueprint.native.svg');
const OUT = path.join(SITE, 'public', 'assets', 'img', 'blueprint-arm.svg');

const INK = '#2a2118';
const SOFT = '#6f5c44';
const MUTED = '#8d7a60';
const RULE = '#a68f6e';
const ORANGE = '#c9541f';
const RED = '#b33a2a';
const TEAL = '#2f6f68';
const BRASS = '#b68a4e';
const PAPER = '#f2e9d8';

const SERIF = "'Noto Serif SC','Songti SC','STSong',serif";
const SANS = "'Noto Sans SC','Microsoft YaHei','PingFang SC',sans-serif";
const MONO = "'IBM Plex Mono','Cascadia Mono',Consolas,'Courier New',monospace";
const HAND = "'LXGW WenKai','KaiTi','STKaiti','SimKai',cursive";

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

function T(x, y, str, o = {}) {
  const a = [
    `x="${x}"`, `y="${y}"`,
    `font-family="${o.font || SANS}"`,
    `font-size="${o.size ?? 11}"`,
    `fill="${o.fill || INK}"`,
  ];
  if (o.weight) a.push(`font-weight="${o.weight}"`);
  if (o.anchor) a.push(`text-anchor="${o.anchor}"`);
  if (o.ls !== undefined) a.push(`letter-spacing="${o.ls}"`);
  if (o.opacity !== undefined) a.push(`opacity="${o.opacity}"`);
  if (o.transform) a.push(`transform="${o.transform}"`);
  return `<text ${a.join(' ')}>${esc(str)}</text>`;
}
function L(x1, y1, x2, y2, o = {}) {
  const a = [`x1="${f1(x1)}"`, `y1="${f1(y1)}"`, `x2="${f1(x2)}"`, `y2="${f1(y2)}"`, `stroke="${o.stroke || INK}"`, `stroke-width="${o.w ?? 1}"`];
  if (o.dash) a.push(`stroke-dasharray="${o.dash}"`);
  if (o.opacity !== undefined) a.push(`opacity="${o.opacity}"`);
  if (o.cap) a.push(`stroke-linecap="${o.cap}"`);
  if (o.markerStart) a.push(`marker-start="url(#${o.markerStart})"`);
  if (o.markerEnd) a.push(`marker-end="url(#${o.markerEnd})"`);
  return `<line ${a.join(' ')}/>`;
}
function R(x, y, w, h, o = {}) {
  const a = [`x="${x}"`, `y="${y}"`, `width="${w}"`, `height="${h}"`, `fill="${o.fill ?? 'none'}"`];
  if (o.stroke) a.push(`stroke="${o.stroke}"`, `stroke-width="${o.w ?? 1}"`);
  if (o.rx !== undefined) a.push(`rx="${o.rx}"`);
  if (o.opacity !== undefined) a.push(`opacity="${o.opacity}"`);
  if (o.dash) a.push(`stroke-dasharray="${o.dash}"`);
  return `<rect ${a.join(' ')}/>`;
}

// ---------------------------------------------------------------------------
// 1. Parse native Sculta SVG (4 feature-line groups in order: FRONT, RIGHT, TOP, ISO)
// ---------------------------------------------------------------------------
if (!fs.existsSync(NATIVE)) {
  console.error('Missing native blueprint: ' + NATIVE);
  console.error('Generate it first: node forma/bin/sculta.mjs draw --scene --out site/assets/sculta/desk-robot-arm.blueprint.native.svg site/assets/sculta/desk-robot-arm.sculta');
  process.exit(1);
}
const native = fs.readFileSync(NATIVE, 'utf8');
const groups = [...native.matchAll(/<g stroke="#0f172a"[^>]*>([\s\S]*?)<\/g>/g)].map((m) => m[1]);
if (groups.length !== 4) {
  console.error(`Expected 4 native feature groups (FRONT/RIGHT/TOP/ISO), found ${groups.length}`);
  process.exit(1);
}
const VIEW_ORDER = ['FRONT', 'RIGHT', 'TOP', 'ISO'];
// Native pixel thresholds: drop only sub-pixel chatter so the long bevel/edge runs
// stay continuous; density is controlled with stroke weight instead of cutting lines.
const THRESH = { FRONT: 1.0, RIGHT: 1.0, TOP: 1.0, ISO: 1.15 };
const raw = {};
groups.forEach((g, gi) => {
  const name = VIEW_ORDER[gi];
  const segs = [];
  let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
  for (const m of g.matchAll(/<line x1="([\d.eE+-]+)" y1="([\d.eE+-]+)" x2="([\d.eE+-]+)" y2="([\d.eE+-]+)"\/>/g)) {
    const x1 = +m[1], y1 = +m[2], x2 = +m[3], y2 = +m[4];
    minx = Math.min(minx, x1, x2); miny = Math.min(miny, y1, y2);
    maxx = Math.max(maxx, x1, x2); maxy = Math.max(maxy, y1, y2);
    segs.push([x1, y1, x2, y2]);
  }
  raw[name] = { segs, bbox: { x0: minx, y0: miny, x1: maxx, y1: maxy } };
});

function clean(view) {
  const { segs } = raw[view];
  const th = THRESH[view];
  const seen = new Set();
  const kept = [];
  for (const [x1, y1, x2, y2] of segs) {
    if (Math.hypot(x2 - x1, y2 - y1) < th) continue;
    const a = `${f1(x1)},${f1(y1)}`;
    const b = `${f1(x2)},${f1(y2)}`;
    const key = a < b ? a + '|' + b : b + '|' + a;
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push([x1, y1, x2, y2]);
  }
  return kept;
}

// Fit a native view into a target box, preserving aspect, centred. Returns path geometry.
function fit(view, box) {
  const { bbox } = raw[view];
  const segs = clean(view);
  const bw = bbox.x1 - bbox.x0, bh = bbox.y1 - bbox.y0;
  const s = Math.min(box.w / bw, box.h / bh);
  const pw = bw * s, ph = bh * s;
  const ox = box.x + (box.w - pw) / 2;
  const oy = box.y + (box.h - ph) / 2;
  const map = (x, y) => [ox + (x - bbox.x0) * s, oy + (y - bbox.y0) * s];
  const d = segs.map(([x1, y1, x2, y2]) => {
    const [a, b] = map(x1, y1), [c, e] = map(x2, y2);
    return `M${f1(a)} ${f1(b)}L${f1(c)} ${f1(e)}`;
  }).join('');
  return { view, d, rect: { x0: ox, y0: oy, x1: ox + pw, y1: oy + ph }, native: segs.length };
}

// ---------------------------------------------------------------------------
// 2. Layout — 1040 × 1400 portrait (matches the 0.86 × 1.16 m wall plane)
// ---------------------------------------------------------------------------
const W = 1040, H = 1400;
const SIDE = fit('RIGHT', { x: 64, y: 190, w: 556, h: 424 });
const ISO = fit('ISO', { x: 676, y: 190, w: 308, h: 610 });
const FRONT = fit('FRONT', { x: 66, y: 748, w: 244, h: 330 });
const TOP = fit('TOP', { x: 366, y: 748, w: 254, h: 330 });

const viewPath = (v, width, color = INK, opacity = 0.94) =>
  `<path d="${v.d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;

function badge(x, y, letter) {
  return [
    R(x, y, 20, 20, { fill: ORANGE, rx: 2 }),
    T(x + 10, y + 14, letter, { font: MONO, size: 12, weight: 700, fill: '#fbf6ec', anchor: 'middle' }),
  ].join('');
}
function viewLabel(x, y, letter, en, zh, meta, metaX) {
  const parts = [badge(x, y, letter)];
  parts.push(T(x + 29, y + 14, en, { font: MONO, size: 11, weight: 700, fill: INK, ls: 1.1 }));
  const enW = en.length * 7.5;
  parts.push(T(x + 29 + enW + 12, y + 14, zh, { font: SERIF, size: 12, weight: 600, fill: SOFT }));
  if (meta) parts.push(T(metaX, y + 14, meta, { font: MONO, size: 8, fill: MUTED, anchor: 'end', ls: 0.8 }));
  return parts.join('');
}
function cornerTicks(x0, y0, x1, y1, len = 9, color = RULE, w = 1) {
  return [
    L(x0, y0 + len, x0, y0, { stroke: color, w }), L(x0, y0, x0 + len, y0, { stroke: color, w }),
    L(x1 - len, y0, x1, y0, { stroke: color, w }), L(x1, y0, x1, y0 + len, { stroke: color, w }),
    L(x0, y1 - len, x0, y1, { stroke: color, w }), L(x0, y1, x0 + len, y1, { stroke: color, w }),
    L(x1 - len, y1, x1, y1, { stroke: color, w }), L(x1, y1, x1, y1 - len, { stroke: color, w }),
  ].join('');
}

const S = [];
// UTF-8 declaration + ASCII-only root attributes keep the SVG header portable across
// editors/tools that sniff encoding; the Chinese accessible name lives in <title>
// (valid UTF-8, rendered as tooltip, not painted on the poster).
S.push('<?xml version="1.0" encoding="UTF-8"?>');
S.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Desk-Robot Arm R-01 assembly blueprint - DIY Robot Workshop">`);
S.push('<title>桌面机械臂 R-01 装配蓝图 · DIY机器人工房 · 工房 001</title>');
S.push('<defs>');
S.push(`<linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6efe1"/><stop offset="0.55" stop-color="${PAPER}"/><stop offset="1" stop-color="#e9dcc5"/></linearGradient>`);
S.push('<radialGradient id="vig" cx="0.5" cy="0.46" r="0.78"><stop offset="0.55" stop-color="#5a401e" stop-opacity="0"/><stop offset="1" stop-color="#5a401e" stop-opacity="0.16"/></radialGradient>');
S.push(`<pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="${BRASS}" stroke-width="0.5" opacity="0.16"/></pattern>`);
S.push(`<pattern id="gridMajor" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="${BRASS}" stroke-width="0.7" opacity="0.22"/></pattern>`);
S.push(`<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 1.5L9 5L0 8.5Z" fill="${ORANGE}"/></marker>`);
S.push(`<marker id="arrowInk" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 1.5L9 5L0 8.5Z" fill="${INK}"/></marker>`);
S.push('</defs>');

// ---- paper, grid, vignette, frame -----------------------------------------
S.push(R(0, 0, W, H, { fill: 'url(#paper)' }));
S.push(R(0, 0, W, H, { fill: 'url(#grid)' }));
S.push(R(0, 0, W, H, { fill: 'url(#gridMajor)' }));
S.push(R(0, 0, W, H, { fill: 'url(#vig)' }));
S.push(R(24, 24, 992, 1352, { stroke: INK, w: 2.2 }));
S.push(R(32, 32, 976, 1336, { stroke: INK, w: 0.7 }));
S.push(cornerTicks(36, 36, 1004, 1364, 16, BRASS, 1.4));

// ---- header ----------------------------------------------------------------
S.push(`<g transform="rotate(-2.5 77 79)">`);
S.push(R(46, 48, 62, 62, { fill: RED, rx: 3 }));
S.push(R(51, 53, 52, 52, { stroke: '#f6e7d8', w: 1.2, rx: 1.5 }));
S.push(T(77, 80, '工', { font: SERIF, size: 27, weight: 900, fill: '#fbf2e6', anchor: 'middle' }));
S.push(T(77, 106, '房', { font: SERIF, size: 27, weight: 900, fill: '#fbf2e6', anchor: 'middle' }));
S.push('</g>');

S.push(`<text x="124" y="86" font-family="${SERIF}" font-size="42" font-weight="700" fill="${INK}" letter-spacing="1">桌面机械臂 <tspan fill="${ORANGE}">R-01</tspan></text>`);
S.push(T(126, 110, 'DESK-ROBOT ARM  ·  ASSEMBLY BLUEPRINT  ·  DWG RW-001-A  ·  SHEET 1 / 1', { font: MONO, size: 9.5, fill: SOFT, ls: 1.6 }));
S.push(T(994, 68, 'DIY 机器人工房 · 工房 001', { font: SERIF, size: 17, weight: 700, fill: INK, anchor: 'end', ls: 0.6 }));
S.push(T(994, 88, 'ROBOT WORKSHOP  ·  NIGHT-SHIFT MAKER ARCHIVE', { font: MONO, size: 8.5, fill: SOFT, anchor: 'end', ls: 1.5 }));
S.push(T(994, 108, 'SCULTA 0.4.6  ·  PURE-RUST 3D KERNEL  ·  WATERTIGHT NM=0', { font: MONO, size: 8.5, fill: MUTED, anchor: 'end', ls: 0.9 }));
S.push(L(46, 122, 994, 122, { stroke: INK, w: 1.5 }));
for (let x = 560; x <= 940; x += 20) {
  const long = (x - 560) % 100 === 0;
  S.push(L(x, 122, x, 122 + (long ? 7 : 4), { stroke: BRASS, w: 0.8 }));
}

// ---- panels ----------------------------------------------------------------
function panel(x0, y0, x1, y1, labelSvg) {
  return [
    R(x0, y0, x1 - x0, y1 - y0, { fill: '#faf5ea', opacity: 0.5, stroke: RULE, w: 0.8 }),
    cornerTicks(x0, y0, x1, y1, 8, BRASS, 1.1),
    labelSvg,
  ].join('');
}

// A. SIDE ELEVATION (hero, top left)
S.push(panel(46, 138, 640, 680, viewLabel(60, 150, 'A', 'SIDE ELEVATION', '侧视 · Y–Z', 'SCALE 1:2', 626)));
S.push(viewPath(SIDE, 0.68));

{
  const b = SIDE.rect;
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const dx = b.x1 + 32, dy = b.y1 + 26;
  // vertical overall height
  S.push(L(b.x1 + 5, b.y0, dx + 7, b.y0, { stroke: ORANGE, w: 0.7, opacity: 0.75 }));
  S.push(L(b.x1 + 5, b.y1, dx + 7, b.y1, { stroke: ORANGE, w: 0.7, opacity: 0.75 }));
  S.push(L(dx, b.y0 + 2, dx, b.y1 - 2, { stroke: ORANGE, w: 0.9, markerStart: 'arrow', markerEnd: 'arrow' }));
  S.push(T(dx - 8, cy, '0.493 m', { font: MONO, size: 11, weight: 700, fill: ORANGE, anchor: 'middle', transform: `rotate(-90 ${dx - 8} ${cy})` }));
  S.push(T(dx - 23, cy, 'OVERALL HEIGHT', { font: MONO, size: 7.5, fill: SOFT, anchor: 'middle', ls: 1, transform: `rotate(-90 ${dx - 23} ${cy})` }));
  // horizontal overall depth / reach
  S.push(L(b.x0, b.y1 + 5, b.x0, dy + 7, { stroke: ORANGE, w: 0.7, opacity: 0.75 }));
  S.push(L(b.x1, b.y1 + 5, b.x1, dy + 7, { stroke: ORANGE, w: 0.7, opacity: 0.75 }));
  S.push(L(b.x0 + 2, dy, b.x1 - 2, dy, { stroke: ORANGE, w: 0.9, markerStart: 'arrow', markerEnd: 'arrow' }));
  S.push(T(cx - 52, dy + 17, '0.414 m', { font: MONO, size: 11, weight: 700, fill: ORANGE, anchor: 'middle' }));
  S.push(T(cx + 24, dy + 17, 'BASE DEPTH / REACH', { font: MONO, size: 7.5, fill: SOFT, anchor: 'middle', ls: 1 }));
  // datum line
  S.push(L(140, b.y1, 540, b.y1, { stroke: SOFT, w: 0.65, dash: '5 4', opacity: 0.8 }));
  S.push(T(142, b.y1 - 6, 'DATUM 0.000', { font: MONO, size: 7.5, fill: MUTED, ls: 0.8 }));
}

// D. ISOMETRIC (tall, right column)
S.push(panel(656, 138, 994, 864, viewLabel(670, 150, 'D', 'ISOMETRIC', '轴测', '3/4 FRONT-RIGHT', 980)));
S.push(viewPath(ISO, 0.52));
{
  const ox = 706, oy = 772;
  const axes = [
    ['X', 0.7071, 0.3415, 35, INK],
    ['Y', 0, -0.8756, 32, ORANGE],
    ['Z', -0.7071, 0.3415, 35, INK],
  ];
  for (const [name, dx, dy, len, col] of axes) {
    const ex = ox + dx * len, ey = oy + dy * len;
    S.push(L(ox, oy, ex, ey, { stroke: col, w: 1.1, markerEnd: 'arrowInk' }));
    const lx = ex + dx * 10 + (name === 'Y' ? 0 : 0);
    const ly = ey + dy * 10 + (name === 'Y' ? -3 : 7);
    S.push(T(lx, ly, name, { font: MONO, size: 8.5, weight: 700, fill: col, anchor: 'middle' }));
  }
  S.push(`<circle cx="${ox}" cy="${oy}" r="2.2" fill="${INK}"/>`);
  S.push(T(ox, 806, 'GLB AXES · Y-UP · ARM +Z', { font: MONO, size: 7.2, fill: MUTED, anchor: 'middle', ls: 0.9 }));
  S.push(T(980, 806, 'NATIVE AXIS-ISO PROJECTION', { font: MONO, size: 7.2, fill: MUTED, anchor: 'end', ls: 0.8 }));
}

// B. FRONT ELEVATION (bottom left)
S.push(panel(46, 696, 330, 1136, viewLabel(60, 708, 'B', 'FRONT', '正视', 'X–Z', 316)));
S.push(viewPath(FRONT, 0.64));
{
  const b = FRONT.rect;
  const dy = b.y1 + 16, dx = b.x1 + 24;
  S.push(L(b.x0, b.y1 + 5, b.x0, dy + 6, { stroke: ORANGE, w: 0.65, opacity: 0.75 }));
  S.push(L(b.x1, b.y1 + 5, b.x1, dy + 6, { stroke: ORANGE, w: 0.65, opacity: 0.75 }));
  S.push(L(b.x0 + 2, dy, b.x1 - 2, dy, { stroke: ORANGE, w: 0.8, markerStart: 'arrow', markerEnd: 'arrow' }));
  S.push(T((b.x0 + b.x1) / 2, dy + 14, 'Ø 0.230 m', { font: MONO, size: 9, weight: 700, fill: ORANGE, anchor: 'middle' }));
  const cy = (b.y0 + b.y1) / 2;
  S.push(L(b.x1 + 5, b.y0, dx + 6, b.y0, { stroke: ORANGE, w: 0.65, opacity: 0.75 }));
  S.push(L(b.x1 + 5, b.y1, dx + 6, b.y1, { stroke: ORANGE, w: 0.65, opacity: 0.75 }));
  S.push(L(dx, b.y0 + 2, dx, b.y1 - 2, { stroke: ORANGE, w: 0.8, markerStart: 'arrow', markerEnd: 'arrow' }));
  S.push(T(dx + 10, cy, '0.493 m', { font: MONO, size: 9, weight: 700, fill: ORANGE, anchor: 'middle', transform: `rotate(-90 ${dx + 10} ${cy})` }));
}

// C. PLAN VIEW (bottom middle)
S.push(panel(346, 696, 640, 1136, viewLabel(360, 708, 'C', 'PLAN', '俯视', 'X–Y', 626)));
S.push(viewPath(TOP, 0.64));
{
  const b = TOP.rect;
  const dy = b.y1 + 16, dx = b.x1 + 24;
  S.push(L(b.x0, b.y1 + 5, b.x0, dy + 6, { stroke: ORANGE, w: 0.65, opacity: 0.75 }));
  S.push(L(b.x1, b.y1 + 5, b.x1, dy + 6, { stroke: ORANGE, w: 0.65, opacity: 0.75 }));
  S.push(L(b.x0 + 2, dy, b.x1 - 2, dy, { stroke: ORANGE, w: 0.8, markerStart: 'arrow', markerEnd: 'arrow' }));
  S.push(T((b.x0 + b.x1) / 2, dy + 14, '0.230 m', { font: MONO, size: 9, weight: 700, fill: ORANGE, anchor: 'middle' }));
  const cy = (b.y0 + b.y1) / 2;
  S.push(L(b.x1 + 5, b.y0, dx + 6, b.y0, { stroke: ORANGE, w: 0.65, opacity: 0.75 }));
  S.push(L(b.x1 + 5, b.y1, dx + 6, b.y1, { stroke: ORANGE, w: 0.65, opacity: 0.75 }));
  S.push(L(dx, b.y0 + 2, dx, b.y1 - 2, { stroke: ORANGE, w: 0.8, markerStart: 'arrow', markerEnd: 'arrow' }));
  S.push(T(dx + 10, cy, '0.414 m', { font: MONO, size: 9, weight: 700, fill: ORANGE, anchor: 'middle', transform: `rotate(-90 ${dx + 10} ${cy})` }));
}

// ---- joint datums & notes panel (right, below iso) --------------------------
S.push(R(656, 880, 338, 256, { fill: '#faf5ea', opacity: 0.56, stroke: RULE, w: 0.8 }));
S.push(cornerTicks(656, 880, 994, 1136, 8, BRASS, 1.1));
S.push(T(670, 902, 'JOINT DATUMS', { font: MONO, size: 9, weight: 700, fill: ORANGE, ls: 1.2 }));
S.push(T(980, 902, 'GLB · metres · X Y Z', { font: MONO, size: 7.5, fill: MUTED, anchor: 'end', ls: 0.8 }));
const datums = [
  ['YAW AXIS', 'Y @ (0, 0, 0)'],
  ['SHOULDER', '(0, 0.175, 0)'],
  ['ELBOW', '(0, 0.435, -0.035)'],
  ['WRIST', '(0, 0.430, 0.170)'],
  ['GRIPPER', '14T GEAR · m 0.0031'],
];
datums.forEach(([k, v], i) => {
  const by = 922 + i * 16;
  S.push(T(670, by, k, { font: MONO, size: 8, fill: SOFT, ls: 0.8 }));
  S.push(T(754, by, v, { font: MONO, size: 8.5, fill: INK, weight: 600 }));
});
S.push(L(670, 999, 980, 999, { stroke: RULE, w: 0.6 }));
const notes = [
  'ORIGIN = BASE CENTRE · UNDERSIDE y = 0',
  'ARM FACES +Z · +Y UP · ALL DIMENSIONS IN METRES',
  "YAW: ROTATE EMPTY NODE 'arm' ABOUT GLB +Y",
  '30 NAMED MESH NODES · 6 PBR MATERIALS · NO TEXTURES',
  'BASE Ø 0.230 m · H 0.493 m · FORWARD REACH 0.299 m',
  'SCULTA --strict → WATERTIGHT · NM=0',
];
notes.forEach((line, i) => {
  S.push(T(670, 1016 + i * 15, line, { font: MONO, size: 7.6, fill: i === notes.length - 1 ? TEAL : SOFT, ls: 0.25, weight: i === notes.length - 1 ? 700 : undefined }));
});
S.push(T(670, 1118, 'SRC: site/assets/sculta/desk-robot-arm.sculta · sculta draw --scene → re-laid out', { font: MONO, size: 6.6, fill: MUTED, ls: 0.2 }));

// ---- title block -----------------------------------------------------------
const TB_Y = 1152, TB_B = 1336;
S.push(R(46, TB_Y, 948, TB_B - TB_Y, { fill: '#f8f2e6', opacity: 0.82 }));
S.push(L(46, TB_Y, 994, TB_Y, { stroke: INK, w: 1.5 }));
S.push(L(46, TB_B, 994, TB_B, { stroke: INK, w: 1.3 }));
S.push(L(46, TB_Y, 46, TB_B, { stroke: INK, w: 1.3 }));
S.push(L(994, TB_Y, 994, TB_B, { stroke: INK, w: 1.3 }));
S.push(L(436, TB_Y, 436, TB_B, { stroke: RULE, w: 0.8 }));
S.push(L(756, TB_Y, 756, TB_B, { stroke: RULE, w: 0.8 }));

// Zone L — project + handwritten note + stamp
S.push(T(62, 1184, 'DIY 机器人工房 · 工房 001', { font: SERIF, size: 19.5, weight: 700, fill: INK, ls: 0.5 }));
S.push(T(62, 1206, 'DESK-ROBOT ARM R-01  ·  桌面机械臂装配蓝图', { font: SANS, size: 10.8, fill: SOFT }));
S.push(T(62, 1242, '“把想法，做成会动的机器。”', { font: HAND, size: 17.5, fill: INK }));
S.push(T(62, 1266, '先做出来，再调漂亮。 — 工房手记', { font: HAND, size: 12.5, fill: '#7a6649' }));
S.push(`<circle cx="68" cy="1288" r="3" fill="${TEAL}"/>`);
S.push(T(77, 1291, 'WATERTIGHT · NM=0 · 30 PARTS · 6 MATERIALS', { font: MONO, size: 7.6, fill: TEAL, ls: 0.4 }));
S.push(T(62, 1314, 'V=10112 · F=11696 · 0.230 × 0.414 × 0.493 m', { font: MONO, size: 7.6, fill: MUTED, ls: 0.4 }));
// red check stamp
S.push(`<g transform="rotate(-5 380 1220)" opacity="0.86">`);
S.push(R(334, 1178, 92, 84, { stroke: RED, w: 2.2, rx: 3 }));
S.push(R(339, 1183, 82, 74, { stroke: RED, w: 0.8, rx: 1.5 }));
S.push(T(380, 1208, '工房 001', { font: SERIF, size: 15, weight: 900, fill: RED, anchor: 'middle', ls: 1 }));
S.push(T(380, 1228, '已 校 核', { font: SERIF, size: 14, weight: 700, fill: RED, anchor: 'middle', ls: 3 }));
S.push(T(380, 1246, '2026-12-27', { font: MONO, size: 7.5, fill: RED, anchor: 'middle', ls: 1 }));
S.push('</g>');

// Zone M — materials swatches (2 columns × 3 rows)
S.push(T(452, 1174, 'MATERIALS & FINISH', { font: MONO, size: 9, weight: 700, fill: SOFT, ls: 1.4 }));
const swatches = [
  ['safety_orange', '安全橙', 'SAFETY ORANGE #d8612a', '#d8612a'],
  ['cream_enamel', '奶油白', 'CREAM ENAMEL #f1e7d5', '#f1e7d5'],
  ['deep_steel', '深钢', 'DEEP STEEL #2b2f33', '#2b2f33'],
  ['brass', '黄铜', 'BRASS #b68a4e', '#b68a4e'],
  ['rubber_black', '橡胶黑', 'RUBBER #161616', '#161616'],
  ['teal_status', '状态青', 'TEAL LED #3f8b82', '#3f8b82'],
];
swatches.forEach(([key, zh, code, hex], i) => {
  const col = i % 2, row = Math.floor(i / 2);
  const x = 452 + col * 148, y = 1186 + row * 34;
  S.push(R(x, y, 21, 21, { fill: hex, stroke: INK, w: 0.6, rx: 1.5 }));
  if (key === 'teal_status') S.push(R(x + 6.5, y + 6.5, 8, 8, { fill: '#d9fff7', opacity: 0.65, rx: 1 }));
  S.push(T(x + 28, y + 10, zh, { font: SANS, size: 10.5, weight: 700, fill: INK }));
  S.push(T(x + 28, y + 21, code, { font: MONO, size: 6.6, fill: SOFT, ls: 0.2 }));
});
S.push(T(452, 1302, 'FINISH: SATIN ENAMEL · ANODIZED STEEL · MACHINED BRASS', { font: MONO, size: 7.2, fill: MUTED, ls: 0.4 }));
S.push(T(452, 1316, 'RUBBER · TEAL STATUS LED · BRASS 14T GEAR · PBR METALLIC/ROUGHNESS', { font: MONO, size: 6.8, fill: MUTED, ls: 0.2 }));

// Zone R — drawing data
S.push(T(772, 1174, 'DRAWING DATA', { font: MONO, size: 9, weight: 700, fill: SOFT, ls: 1.4 }));
const dataRows = [
  ['DWG NO.', 'RW-001-A', false],
  ['SHEET', '1 / 1', false],
  ['SCALE', '1 : 2', false],
  ['UNIT', 'm · GLB Y-UP', false],
  ['SIZE', '0.230 × 0.414 × 0.493 m', false],
  ['DATE', '2026-12-27', false],
  ['TOOL', 'SCULTA 0.4.6 (WASM)', false],
  ['CHECK', '--strict PASS · WT NM=0', true],
];
dataRows.forEach(([k, v, tealRow], i) => {
  const y = 1192 + i * 17;
  S.push(T(772, y, k, { font: MONO, size: 7.2, fill: MUTED, ls: 0.8 }));
  S.push(T(838, y, v, { font: MONO, size: 8.2, fill: tealRow ? TEAL : INK, weight: tealRow ? 700 : 600 }));
});

// ---- footer line -----------------------------------------------------------
S.push(T(520, 1354, 'DIY 机器人工房  ·  ROBOT WORKSHOP  ·  工房 001  ·  把所有想法做成会动的机器  ·  2026', { font: MONO, size: 7.2, fill: MUTED, anchor: 'middle', ls: 1.4 }));

S.push('</svg>');
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const outSvg = S.join('\n') + '\n';
fs.writeFileSync(OUT, outSvg, 'utf8');

const stats = (v) => `${v.view}: kept ${v.native} segments -> ${Math.round(v.d.length / 1024)} KB path`;
console.log('blueprint written:', OUT);
console.log('  size:', (Buffer.byteLength(outSvg) / 1024).toFixed(1), 'KB · canvas', W + '×' + H, '· aspect', (W / H).toFixed(4), '(wall plane 0.86/1.16 = 0.7414)');
console.log('  ' + stats(SIDE));
console.log('  ' + stats(ISO));
console.log('  ' + stats(FRONT));
console.log('  ' + stats(TOP));
