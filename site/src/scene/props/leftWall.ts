/**
 * Left wall props: pegboard tool wall, parts shelf with labelled drawers,
 * steel-and-wood tall shelf, and the hero "红灯 601" radio (contact hotspot).
 *
 * All geometry is authored in WORLD coordinates (root stays at the origin) so
 * the lead can simply `scene.add(createLeftWall())`.
 *
 * Zones:
 *   - root / pegboard / parts-shelf / tall-shelf : "resources"
 *   - radio group (direct child of root)         : "contact"
 */
import * as THREE from "three";
import { ANCHORS, PEGBOARD, TALL_SHELF } from "../layout";
import { sc } from "../locale";
import { PALETTE } from "../palette";
import {
  box,
  rbox,
  cyl,
  sphere,
  torus,
  plane,
  cable,
  mesh,
  matte,
  metal,
  rubber,
  glow,
  standard,
  woodMaterial,
  pegboardMaterial,
  labelMesh,
  canvasTexture,
  contactShadow,
  bulb,
  mulberry32,
  type LabelOpts,
} from "../kit";

// ---------------------------------------------------------------------------
// Local text / canvas helpers (kept here so the props file is self-contained)
// ---------------------------------------------------------------------------

function paperTag(
  text: string,
  w: number,
  h: number,
  o: {
    bg?: string;
    fg?: string;
    font?: LabelOpts["font"];
    weight?: number;
    border?: boolean;
    fontSize?: number;
  } = {}
): THREE.Mesh {
  const ch = 96;
  const cw = Math.max(128, Math.min(1024, Math.round(ch * (w / h))));
  return labelMesh(text, w, h, {
    bg: o.bg ?? "#efe3cd",
    fg: o.fg ?? "#241c15",
    font: o.font ?? "mono",
    weight: o.weight ?? 700,
    border: o.border ?? false,
    fontSize: o.fontSize ?? 44,
    width: cw,
    height: ch,
    cast: false,
    receive: false,
  });
}

function stickyNoteTexture(lines: string[], bg = "#f0e2a8", seed = 11): THREE.CanvasTexture {
  const w = 420;
  const h = 300;
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const rnd = mulberry32(seed);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(80,55,25,${0.02 + rnd() * 0.04})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    const sh = ctx.createLinearGradient(0, 0, 0, 44);
    sh.addColorStop(0, "rgba(70,45,15,0.2)");
    sh.addColorStop(1, "rgba(70,45,15,0)");
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, w, 44);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#241c15";
    ctx.font = '600 54px "LXGW WenKai", "KaiTi", "STKaiti", cursive';
    let y = 34;
    for (const line of lines) {
      ctx.fillText(line, 34, y, w - 68);
      y += 66;
    }
    ctx.strokeStyle = "rgba(179,58,42,0.58)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(36, y - 12);
    ctx.bezierCurveTo(w * 0.32, y - 24, w * 0.64, y - 2, w - 48, y - 16);
    ctx.stroke();
  });
}

function wallNoteTexture(title: string, lines: string[], bg = "#efe3cd", seed = 5): THREE.CanvasTexture {
  const w = 512;
  const h = 352;
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const rnd = mulberry32(seed);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `rgba(80,55,25,${0.02 + rnd() * 0.04})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    // tape strip at the top
    ctx.save();
    ctx.translate(w / 2, 10);
    ctx.rotate(-0.025);
    ctx.fillStyle = "rgba(214,196,158,0.92)";
    ctx.fillRect(-104, -22, 208, 46);
    ctx.fillStyle = "rgba(120,95,60,0.16)";
    ctx.fillRect(-104, 18, 208, 5);
    ctx.restore();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#2c241b";
    ctx.font = '700 44px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(title, 42, 76, w - 84);
    ctx.strokeStyle = "rgba(179,58,42,0.72)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(44, 136);
    ctx.lineTo(190, 131);
    ctx.stroke();
    ctx.fillStyle = "#2c241b";
    ctx.font = '500 40px "LXGW WenKai", "KaiTi", "STKaiti", cursive';
    let y = 158;
    for (const line of lines) {
      ctx.fillText(line, 44, y, w - 88);
      y += 56;
    }
    ctx.strokeStyle = "rgba(179,58,42,0.5)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(46, y - 12);
    ctx.bezierCurveTo(w * 0.3, y - 24, w * 0.66, y - 4, w - 66, y - 18);
    ctx.stroke();
  });
}

/**
 * The workshop's official logo — the same mark that is still used across
 * Bilibili / Xiaohongshu / Douyin / CSDN. It sits on the "工房周边" box as a
 * current brand sticker, not as a retired artefact.
 */
function brandLogoStickerMaterial(): THREE.MeshStandardMaterial {
  const fallback = canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#14333f");
    g.addColorStop(1, "#0a1820");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#3f8b82";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#f1e7d5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 54px "Noto Serif SC", "STSong", serif';
    ctx.fillText("DIY", w / 2, 96);
    ctx.font = '700 32px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(sc("机器人工房", "ROBOT WORKSHOP"), w / 2, 152);
    ctx.fillStyle = "#d8612a";
    ctx.fillRect(88, 184, 80, 8);
    ctx.fillStyle = "#9fb7b8";
    ctx.font = '500 18px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(sc("ROBOT WORKSHOP", "EST. DIY"), w / 2, 214);
  });
  const mat = standard(0xffffff, { map: fallback, roughness: 0.8, metalness: 0 });
  try {
    const loader = new THREE.TextureLoader();
    loader.load(
      new URL("assets/img/logo.webp", document.baseURI).href,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        mat.map = tex;
        mat.needsUpdate = true;
      },
      undefined,
      () => {
        /* keep the drawn fallback */
      }
    );
  } catch {
    /* keep the drawn fallback */
  }
  return mat;
}

/** Backlit cream tuning dial for the radio: FM scale, red needle, 红灯 601. */
function dialTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#f7e7c2");
    g.addColorStop(0.55, "#efd39a");
    g.addColorStop(1, "#c99c5e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rg = ctx.createRadialGradient(w * 0.52, h * 0.56, 12, w * 0.52, h * 0.56, w * 0.56);
    rg.addColorStop(0, "rgba(255,216,146,0.62)");
    rg.addColorStop(1, "rgba(255,170,80,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#33271a";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = "#3a2a1a";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = '700 36px "Noto Serif SC", "STSong", serif';
    ctx.fillText(sc("红灯 601", "RED 601"), 30, 48);
    ctx.fillStyle = "#8a5a2b";
    ctx.font = '600 17px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("FM / AM  ·  TRANSISTOR", 32, 78);
    const x0 = 38;
    const x1 = w - 38;
    const y = h * 0.57;
    ctx.strokeStyle = "#3a2a1a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
    for (let i = 0; i <= 40; i++) {
      const x = x0 + ((x1 - x0) * i) / 40;
      const tall = i % 8 === 0;
      ctx.strokeStyle = "#3a2a1a";
      ctx.lineWidth = tall ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(x, y - (tall ? 20 : 10));
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.font = '700 23px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#3a2a1a";
    ["88", "92", "96", "100", "104", "108"].forEach((f, i) => {
      ctx.fillText(f, x0 + ((x1 - x0) * (i * 8)) / 40, y + 8);
    });
    // red needle at ~99 MHz
    const nx = x0 + (x1 - x0) * 0.56;
    ctx.strokeStyle = "#b33a2a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(nx, y - 24);
    ctx.lineTo(nx + 7, y + 16);
    ctx.stroke();
    ctx.fillStyle = "#b33a2a";
    ctx.beginPath();
    ctx.arc(nx, y - 24, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5a4226";
    ctx.font = '500 16px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(sc("工房旧物 · 还能响", "Old workshop finds · still humming"), 32, h - 30);
    const gl = ctx.createLinearGradient(0, 0, w, h);
    gl.addColorStop(0, "rgba(255,255,255,0.34)");
    gl.addColorStop(0.35, "rgba(255,255,255,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Woven brown speaker cloth with tiny brass weave dots. */
function grilleTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#5b4630");
    bg.addColorStop(0.5, "#3a2c1e");
    bg.addColorStop(1, "#1e1710");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? "rgba(232,196,134,0.24)" : "rgba(0,0,0,0.32)";
      ctx.fillRect(x, 0, 2, h);
    }
    for (let y = 0; y < h; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? "rgba(232,196,134,0.2)" : "rgba(0,0,0,0.28)";
      ctx.fillRect(0, y, w, 2);
    }
    for (let gy = 16; gy < h; gy += 32) {
      for (let gx = 16; gx < w; gx += 32) {
        ctx.fillStyle = "rgba(236,198,132,0.52)";
        ctx.beginPath();
        ctx.arc(gx + ((gy / 32) % 2) * 16, gy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w * 0.72);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Brushed stainless ruler face: ticks from 0–30 cm. */
function rulerTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 768, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#8d9297");
    g.addColorStop(0.35, "#c8ccce");
    g.addColorStop(0.7, "#a7acb0");
    g.addColorStop(1, "#74797d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#2a2e31";
    ctx.fillStyle = "#24282b";
    for (let mm = 0; mm <= 300; mm++) {
      const y = 12 + (mm / 300) * (h - 24);
      const len = mm % 10 === 0 ? 34 : mm % 5 === 0 ? 22 : 13;
      ctx.lineWidth = mm % 10 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(len, y);
      ctx.stroke();
      if (mm % 50 === 0) {
        ctx.font = '700 26px "IBM Plex Mono", Consolas, monospace';
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(String(mm / 10), 42, y);
      }
    }
    ctx.save();
    ctx.translate(w - 18, h / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#3a3f42";
    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.fillText("STAINLESS · 300mm", 0, 0);
    ctx.restore();
  });
}

// ---------------------------------------------------------------------------
// createLeftWall
// ---------------------------------------------------------------------------

export function createLeftWall(): THREE.Group {
  const root = new THREE.Group();
  root.name = "left-wall";
  root.userData.zone = "resources";

  // ---- shared materials / textures ---------------------------------------
  const dialTex = dialTexture();
  const grilleTex = grilleTexture();
  const rulerTex = rulerTexture();

  const M = {
    oak: woodMaterial("oak", { seed: 33, roughness: 0.64, repeat: [2, 1] }),
    walnut: woodMaterial("walnut", { seed: 19, roughness: 0.6 }),
    steel: metal(PALETTE.steel, 0.42, 0.78),
    steelLight: metal(PALETTE.steelLight, 0.34, 0.88),
    brass: metal(PALETTE.brass, 0.32, 0.86),
    brassDark: metal(PALETTE.brassDark, 0.44, 0.8),
    ink: matte(PALETTE.ink, 0.9),
    ink2: matte(PALETTE.ink2, 0.86),
    ink3: matte(PALETTE.ink3, 0.84),
    rubber: rubber(PALETTE.rubber),
    paper: matte(PALETTE.paper, 0.92),
    paper2: matte(PALETTE.paper2, 0.92),
    cream: matte(PALETTE.cream, 0.88),
    kraft: matte(0xb98d5f, 0.94),
    kraftDark: matte(0xa57a4e, 0.94),
    orange: matte(PALETTE.orange, 0.62),
    orangeDark: matte(PALETTE.orangeDark, 0.66),
    orangeDS: standard(PALETTE.orange, { roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide }),
    red: matte(PALETTE.red, 0.7),
    teal: matte(PALETTE.teal, 0.65),
    tealDeep: matte(PALETTE.tealDeep, 0.7),
    leaf: matte(PALETTE.leaf, 0.82),
    leafDark: matte(PALETTE.leafDark, 0.82),
    amber: matte(PALETTE.amber, 0.62),
    leather: matte(0x5a3a26, 0.86),
    cardboardCore: matte(0xd2bd98, 0.95),
    tape: matte(0xd9c49a, 0.86),
    tapeOrange: matte(0xd8702e, 0.78),
    tapeTeal: matte(0x3d8b82, 0.78),
    solder: metal(PALETTE.solder, 0.3, 0.9),
    glassJar: standard(0xd9e6e0, {
      roughness: 0.12,
      metalness: 0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    lens: standard(0xa9d6cc, {
      roughness: 0.16,
      metalness: 0.15,
      transparent: true,
      opacity: 0.52,
    }),
    pegboard: pegboardMaterial(),
    dial: standard(0xffffff, {
      map: dialTex,
      roughness: 0.5,
      metalness: 0,
      emissive: new THREE.Color(0xffb56a),
      emissiveMap: dialTex,
      emissiveIntensity: 0.55,
    }),
    grille: standard(0xffffff, { map: grilleTex, roughness: 0.94, metalness: 0.04 }),
    ruler: standard(0xffffff, { map: rulerTex, roughness: 0.42, metalness: 0.55 }),
    ledTeal: glow(0x7fe6d2, 2.6),
    ledAmber: glow(PALETTE.amberHot, 2.6),
  };

  // =========================================================================
  // 1. PEGBOARD TOOL WALL  (PEGBOARD: x=-5.44, z -3.45..-0.5, y 1.72..3.48)
  //    local: +x -> world -z (0 at z=-0.5), +y = up, +z -> world +x (room)
  // =========================================================================
  const pw = PEGBOARD.z1 - PEGBOARD.z0; // 2.95
  const ph = PEGBOARD.y1 - PEGBOARD.y0; // 1.76

  const peg = new THREE.Group();
  peg.name = "pegboard";
  peg.userData.zone = "resources";
  peg.position.set(PEGBOARD.x, PEGBOARD.y0, PEGBOARD.z1);
  peg.rotation.y = Math.PI / 2;
  root.add(peg);

  // Backing carcass reaches the real wall (room inner face x=-5.60) so the
  // framed board reads as a mounted cabinet rather than floating.
  peg.add(
    box(pw - 0.1, ph - 0.1, 0.15, M.walnut, {
      name: "pegboard-backing",
      position: [pw / 2, ph / 2, -0.085],
      cast: true,
      receive: true,
    })
  );
  peg.add(
    box(pw, ph, 0.028, M.pegboard, {
      name: "pegboard-board",
      position: [pw / 2, ph / 2, 0],
      cast: true,
      receive: true,
    })
  );
  // walnut frame (inset so the outer bounds stay inside PEGBOARD)
  peg.add(box(pw, 0.05, 0.062, M.walnut, { name: "pegboard-frame-top", position: [pw / 2, ph - 0.025, 0.022] }));
  peg.add(box(pw, 0.05, 0.062, M.walnut, { name: "pegboard-frame-bottom", position: [pw / 2, 0.025, 0.022] }));
  peg.add(box(0.05, ph, 0.062, M.walnut, { name: "pegboard-frame-left", position: [0.025, ph / 2, 0.022] }));
  peg.add(box(0.05, ph, 0.062, M.walnut, { name: "pegboard-frame-right", position: [pw - 0.025, ph / 2, 0.022] }));

  // small label on the top frame rail
  const toolLabel = paperTag(sc("工具用完请归位", "Tools back in place"), 0.52, 0.055, {
    bg: "#f1e7d5",
    fg: "#271f17",
    font: "sans",
    fontSize: 64,
  });
  toolLabel.position.set(pw / 2, ph - 0.025, 0.0555);
  toolLabel.name = "pegboard-label";
  peg.add(toolLabel);

  // mounting pegs: small steel pins on the hole lattice
  const pegAt = (x: number, y: number, zc = 0.048, len = 0.07, r = 0.0065, mat: THREE.Material = M.steelLight) => {
    const p = cyl(r, r, len, mat, {
      name: "peg",
      position: [x, y, zc],
      rotation: [Math.PI / 2, 0, 0],
      radialSegments: 8,
      cast: false,
      receive: false,
    });
    peg.add(p);
    return p;
  };
  const tool = (name: string, x: number, y: number, z = 0.062, rz = 0): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    g.rotation.z = rz;
    peg.add(g);
    return g;
  };

  // --- combination wrench (hangs by its ring) ------------------------------
  const wrench = tool("wrench", 0.276, 1.158, 0.062, 0.08);
  wrench.add(rbox(0.046, 0.32, 0.015, 0.012, M.steelLight, { cast: true }));
  wrench.add(torus(0.03, 0.013, M.steelLight, { position: [0, -0.19, 0], radialSegments: 10, tubularSegments: 24, cast: true }));
  wrench.add(rbox(0.09, 0.045, 0.015, 0.01, M.steelLight, { position: [0, 0.185, 0], cast: true }));
  wrench.add(rbox(0.026, 0.07, 0.015, 0.008, M.steelLight, { position: [-0.036, 0.235, 0], rotation: [0, 0, 0.16], cast: false }));
  wrench.add(rbox(0.026, 0.07, 0.015, 0.008, M.steelLight, { position: [0.036, 0.235, 0], rotation: [0, 0, -0.16], cast: false }));
  pegAt(0.276, 0.968, 0.046, 0.062, 0.007);

  // --- screwdriver rack: three drivers in a walnut holder -------------------
  peg.add(rbox(0.38, 0.048, 0.075, 0.012, M.walnut, { name: "screwdriver-rack", position: [0.8295, 0.955, 0.068] }));
  const screwdriver = (
    x: number,
    handleMat: THREE.Material,
    handleY: number,
    handleH: number,
    shaftLen: number,
    phillips = false
  ) => {
    peg.add(rbox(0.044, handleH, 0.044, 0.018, handleMat, { name: "screwdriver-handle", position: [x, handleY, 0.064], cast: true }));
    const shaftY = handleY - handleH / 2 - shaftLen / 2 + 0.006;
    peg.add(cyl(0.007, 0.007, shaftLen, M.steelLight, { name: "screwdriver-shaft", position: [x, shaftY, 0.064], radialSegments: 8, cast: false }));
    const tipY = shaftY - shaftLen / 2;
    if (phillips) {
      peg.add(cyl(0.0025, 0.009, 0.03, M.steelLight, { position: [x, tipY - 0.013, 0.064], radialSegments: 8, cast: false }));
    } else {
      peg.add(box(0.018, 0.03, 0.008, M.steelLight, { position: [x, tipY - 0.014, 0.064], cast: false }));
    }
  };
  screwdriver(0.69, M.orange, 1.17, 0.125, 0.2, false);
  screwdriver(0.83, M.teal, 1.175, 0.14, 0.22, true);
  screwdriver(0.97, M.amber, 1.165, 0.115, 0.18, false);

  // --- combination pliers ---------------------------------------------------
  const pliers = tool("pliers", 1.382, 0.99, 0.064, 0.06);
  pliers.add(rbox(0.034, 0.21, 0.02, 0.014, M.orangeDark, { position: [-0.03, -0.09, 0], rotation: [0, 0, -0.16], cast: true }));
  pliers.add(rbox(0.034, 0.21, 0.02, 0.014, M.orangeDark, { position: [0.03, -0.09, 0], rotation: [0, 0, 0.16], cast: true }));
  pliers.add(cyl(0.021, 0.021, 0.018, M.steel, { position: [0, 0.018, 0.004], rotation: [Math.PI / 2, 0, 0], radialSegments: 16, cast: false }));
  pliers.add(rbox(0.03, 0.115, 0.016, 0.008, M.steelLight, { position: [-0.022, 0.09, 0], rotation: [0, 0, -0.1], cast: true }));
  pliers.add(rbox(0.03, 0.115, 0.016, 0.008, M.steelLight, { position: [0.022, 0.09, 0], rotation: [0, 0, 0.1], cast: true }));
  pliers.add(rbox(0.02, 0.05, 0.014, 0.006, M.steelLight, { position: [-0.009, 0.163, 0], rotation: [0, 0, -0.06], cast: false }));
  pliers.add(rbox(0.02, 0.05, 0.014, 0.006, M.steelLight, { position: [0.009, 0.163, 0], rotation: [0, 0, 0.06], cast: false }));
  pegAt(1.382, 1.17, 0.045, 0.06, 0.0065);

  // --- digital caliper resting on two pegs ----------------------------------
  const caliper = tool("caliper", 1.72, 1.34, 0.062, -0.015);
  caliper.add(rbox(0.48, 0.034, 0.012, 0.007, M.steelLight, { cast: true }));
  caliper.add(rbox(0.024, 0.125, 0.016, 0.006, M.steelLight, { position: [-0.226, -0.068, 0.004], cast: false }));
  caliper.add(rbox(0.082, 0.058, 0.022, 0.008, M.steel, { position: [0.07, 0, 0.006], cast: false }));
  caliper.add(rbox(0.024, 0.125, 0.016, 0.006, M.steelLight, { position: [0.042, -0.068, 0.004], cast: false }));
  caliper.add(rbox(0.072, 0.042, 0.014, 0.006, M.ink, { position: [0.072, 0.018, 0.021], cast: false }));
  const caliperLcd = paperTag("12.48", 0.056, 0.026, { bg: "#a9cfbd", fg: "#16261f", font: "mono", fontSize: 54 });
  caliperLcd.position.set(0.072, 0.018, 0.0285);
  caliper.add(caliperLcd);
  pegAt(1.567, 1.32, 0.044, 0.05, 0.0065);
  pegAt(1.935, 1.32, 0.044, 0.05, 0.0065);

  // --- small hand saw (walnut handle + toothed blade) -----------------------
  const saw = tool("hand-saw", 2.488, 1.15, 0.062, -0.04);
  const sawShape = new THREE.Shape();
  sawShape.moveTo(0.042, 0.16);
  sawShape.lineTo(-0.042, 0.16);
  for (let i = 0; i < 11; i++) {
    const y0 = 0.16 - i * 0.04;
    sawShape.lineTo(-0.054, y0 - 0.02);
    sawShape.lineTo(-0.042, y0 - 0.04);
  }
  sawShape.lineTo(-0.03, -0.31);
  sawShape.lineTo(0.0, -0.42);
  sawShape.lineTo(0.042, -0.34);
  sawShape.lineTo(0.042, 0.16);
  const sawGeo = new THREE.ExtrudeGeometry(sawShape, { depth: 0.007, bevelEnabled: false, curveSegments: 1 });
  sawGeo.translate(0, 0, -0.0035);
  saw.add(mesh(sawGeo, M.steelLight, { name: "saw-blade", cast: true, receive: true }));
  saw.add(rbox(0.08, 0.17, 0.038, 0.022, M.walnut, { name: "saw-handle", position: [0, 0.215, 0.004], cast: true }));
  saw.add(rbox(0.036, 0.07, 0.01, 0.014, M.ink, { position: [0, 0.215, 0.0245], cast: false }));
  pegAt(2.488, 1.365, 0.055, 0.072, 0.007);

  // --- 30 cm steel ruler (textured plane on a thin backing) -----------------
  const ruler = tool("steel-ruler", 2.857, 0.97, 0.062, 0);
  ruler.add(plane(0.054, 0.452, M.ruler, { position: [0, 0, 0], receive: true }));
  pegAt(2.857, 1.19, 0.055, 0.07, 0.007);

  // --- safety goggles hanging by their strap --------------------------------
  const goggles = tool("safety-goggles", 0.461, 0.63, 0.06, 0.05);
  goggles.add(rbox(0.132, 0.092, 0.018, 0.03, M.tealDeep, { position: [-0.073, 0, 0], cast: true }));
  goggles.add(rbox(0.132, 0.092, 0.018, 0.03, M.tealDeep, { position: [0.073, 0, 0], cast: true }));
  goggles.add(rbox(0.112, 0.072, 0.012, 0.024, M.lens, { position: [-0.073, 0, 0.014], cast: false }));
  goggles.add(rbox(0.112, 0.072, 0.012, 0.024, M.lens, { position: [0.073, 0, 0.014], cast: false }));
  goggles.add(rbox(0.045, 0.024, 0.018, 0.008, M.steel, { position: [0, 0.012, 0.006], cast: false }));
  goggles.add(rbox(0.012, 0.02, 0.12, 0.005, M.tealDeep, { position: [-0.143, 0.022, -0.036], rotation: [0, 0.32, 0], cast: false }));
  goggles.add(rbox(0.012, 0.02, 0.12, 0.005, M.tealDeep, { position: [0.143, 0.022, -0.036], rotation: [0, -0.32, 0], cast: false }));
  goggles.add(
    cable(
      [
        [-0.145, 0.03, -0.06],
        [-0.1, 0.14, -0.02],
        [0, 0.168, 0],
        [0.1, 0.14, -0.02],
        [0.145, 0.03, -0.06],
      ],
      0.006,
      M.ink,
      { name: "goggle-strap" }
    )
  );
  pegAt(0.461, 0.792, 0.045, 0.06, 0.0065);

  // --- two tape rolls hanging on wooden dowels ------------------------------
  const tapeRoll = (x: number, mat: THREE.Material) => {
    peg.add(torus(0.052, 0.027, mat, { name: "tape-roll", position: [x, 0.63, 0.072], radialSegments: 12, tubularSegments: 30, cast: true }));
    peg.add(torus(0.026, 0.007, M.cardboardCore, { position: [x, 0.63, 0.072], radialSegments: 8, tubularSegments: 20, cast: false }));
    pegAt(x, 0.63, 0.045, 0.065, 0.013, M.oak);
  };
  tapeRoll(0.755, M.tapeOrange);
  tapeRoll(0.905, M.tapeTeal);

  // --- two files with walnut handles ----------------------------------------
  const addFile = (x: number, y: number, z: number, rz: number, pegY: number) => {
    const g = tool("file", x, y, z, rz);
    g.add(rbox(0.024, 0.25, 0.009, 0.004, M.steel, { position: [0, -0.05, 0], cast: false }));
    g.add(rbox(0.04, 0.105, 0.032, 0.014, M.walnut, { position: [0, 0.145, 0.004], cast: true }));
    pegAt(x, pegY, 0.042, 0.06, 0.0065);
  };
  addFile(1.475, 0.545, 0.06, 0.1, 0.752);
  addFile(1.6, 0.52, 0.064, -0.09, 0.725);

  // --- orange 5m tape measure hanging off a peg -----------------------------
  const tapeMeasure = tool("tape-measure", 1.935, 0.62, 0.07, -0.05);
  tapeMeasure.add(rbox(0.125, 0.115, 0.055, 0.022, M.orange, { cast: true }));
  tapeMeasure.add(rbox(0.13, 0.036, 0.057, 0.016, M.rubber, { position: [0, -0.044, 0], cast: false }));
  tapeMeasure.add(rbox(0.028, 0.052, 0.008, 0.002, M.steelLight, { position: [0.026, 0.082, 0], cast: false }));
  tapeMeasure.add(rbox(0.064, 0.036, 0.008, 0.006, M.ink, { position: [0, 0.014, 0.031], cast: false }));
  const tmLbl = paperTag("5m", 0.048, 0.024, { bg: "#f1e7d5", fg: "#271f17", font: "mono", fontSize: 54 });
  tmLbl.position.set(0, 0.014, 0.0365);
  tapeMeasure.add(tmLbl);
  tapeMeasure.add(
    cable(
      [
        [-0.046, 0.05, 0],
        [-0.032, 0.135, -0.012],
        [0, 0.168, -0.008],
        [0.032, 0.135, -0.012],
        [0.046, 0.05, 0],
      ],
      0.006,
      M.ink,
      { name: "tape-strap" }
    )
  );
  pegAt(1.935, 0.792, 0.045, 0.06, 0.0065);

  // --- coiled orange extension cord on a peg --------------------------------
  const cord = tool("cord-coil", 2.304, 0.55, 0.062, 0);
  cord.add(torus(0.062, 0.011, M.orange, { arc: Math.PI * 1.82, position: [0, 0, 0.008], rotation: [0, 0, 0.62], radialSegments: 8, tubularSegments: 28, cast: false }));
  cord.add(torus(0.055, 0.011, M.orangeDark, { arc: Math.PI * 1.78, position: [0.008, -0.004, 0.02], rotation: [0, 0, 1.05], radialSegments: 8, tubularSegments: 26, cast: false }));
  cord.add(rbox(0.042, 0.058, 0.026, 0.008, M.ink, { position: [0, -0.092, 0.018], cast: false }));
  pegAt(2.304, 0.616, 0.046, 0.07, 0.0065);

  // --- handwritten sticky note: solder is running out -----------------------
  const stickyMat = standard(0xffffff, {
    map: stickyNoteTexture([sc("焊锡快没了！", "Solder running low!"), sc("下周一补货 →", "Restock Monday →"), sc("别又忘了", "Don't forget again")], "#f3e08f", 9),
    roughness: 0.92,
    metalness: 0,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: stickyNoteTexture([sc("焊锡快没了！", "Solder running low!"), sc("下周一补货 →", "Restock Monday →"), sc("别又忘了", "Don't forget again")], "#f3e08f", 9),
    emissiveIntensity: 0.1,
  });
  const sticky = plane(0.22, 0.157, stickyMat, {
    name: "sticky-solder-note",
    position: [1.8, 0.895, 0.0185],
    rotation: [0, 0, -0.05],
  });
  sticky.receiveShadow = true;
  peg.add(sticky);

  // =========================================================================
  // 2. PARTS SHELF BELOW THE PEGBOARD (y 1.42 shelf, bins up to ~1.63)
  //    local: +x -> world -z (0 at z=-0.62), +z -> world +x
  // =========================================================================
  const parts = new THREE.Group();
  parts.name = "parts-shelf";
  parts.userData.zone = "resources";
  parts.position.set(-5.44, 1.42, -0.62);
  parts.rotation.y = Math.PI / 2;
  root.add(parts);

  // wall cleat bridges the 0.16 m gap between board back and actual wall (-5.60)
  parts.add(box(2.6, 0.1, 0.16, M.walnut, { name: "parts-wall-cleat", position: [1.365, -0.06, -0.08] }));
  parts.add(box(2.73, 0.045, 0.38, M.oak, { name: "parts-shelf-board", position: [1.365, -0.0225, 0.19] }));
  parts.add(box(2.73, 0.05, 0.016, M.walnut, { name: "parts-shelf-lip", position: [1.365, -0.028, 0.386] }));
  // two brass under-shelf arms
  for (const bx of [0.38, 2.35]) {
    parts.add(box(0.035, 0.036, 0.38, M.brass, { name: "parts-bracket", position: [bx, -0.06, 0.18], cast: true, receive: true }));
  }

  // little wooden drawer rack: 5 labelled bins
  parts.add(box(1.46, 0.02, 0.3, M.walnut, { name: "parts-rack-top", position: [0.83, 0.199, 0.18] }));
  parts.add(box(0.02, 0.208, 0.3, M.walnut, { position: [0.11, 0.104, 0.18] }));
  parts.add(box(0.02, 0.208, 0.3, M.walnut, { position: [1.55, 0.104, 0.18] }));
  parts.add(box(1.42, 0.208, 0.016, M.walnut, { position: [0.83, 0.104, 0.049] }));

  const binDefs: Array<{ x: number; mat: THREE.Material; text: string; font: LabelOpts["font"] }> = [
    { x: 0.3, mat: M.cream, text: "STM32", font: "mono" },
    { x: 0.576, mat: M.teal, text: sc("传感器", "Sensors"), font: "sans" },
    { x: 0.852, mat: M.paper2, text: sc("线材", "Cables"), font: "sans" },
    { x: 1.128, mat: M.orangeDark, text: sc("螺丝", "Screws"), font: "sans" },
    { x: 1.404, mat: M.cream, text: sc("焊锡", "Solder"), font: "sans" },
  ];
  for (const b of binDefs) {
    parts.add(rbox(0.25, 0.18, 0.24, 0.012, b.mat, { name: "parts-bin", position: [b.x, 0.095, 0.175], cast: false, receive: true }));
    const lbl = paperTag(b.text, 0.165, 0.048, { bg: "#f1e7d5", fg: "#271f17", font: b.font, fontSize: 46 });
    lbl.position.set(b.x, 0.132, 0.2975);
    parts.add(lbl);
    parts.add(cyl(0.009, 0.009, 0.022, M.brass, { position: [b.x, 0.052, 0.31], rotation: [Math.PI / 2, 0, 0], radialSegments: 12, cast: false }));
  }
  const rackLabel = paperTag(sc("零件抽屉 · 按标签取用", "Parts drawers · use labels"), 0.34, 0.034, { bg: "#f1e7d5", fg: "#271f17", font: "sans", fontSize: 42 });
  rackLabel.position.set(0.83, 0.199, 0.332);
  parts.add(rackLabel);

  // flat tape stack
  parts.add(torus(0.052, 0.027, M.tapeTeal, { rotation: [Math.PI / 2, 0, 0], position: [1.8, 0.03, 0.2], radialSegments: 12, tubularSegments: 30, cast: false }));
  parts.add(torus(0.026, 0.007, M.cardboardCore, { rotation: [Math.PI / 2, 0, 0], position: [1.8, 0.032, 0.2], radialSegments: 8, tubularSegments: 20, cast: false }));
  parts.add(torus(0.052, 0.027, M.tapeOrange, { rotation: [Math.PI / 2, 0, 0], position: [1.8, 0.084, 0.2], radialSegments: 12, tubularSegments: 30, cast: false }));
  parts.add(torus(0.026, 0.007, M.cardboardCore, { rotation: [Math.PI / 2, 0, 0], position: [1.8, 0.086, 0.2], radialSegments: 8, tubularSegments: 20, cast: false }));

  // solder spool + loose wire tail
  parts.add(cyl(0.038, 0.038, 0.008, M.cream, { position: [2.06, 0.006, 0.19], radialSegments: 20, cast: false }));
  parts.add(cyl(0.03, 0.03, 0.055, M.solder, { position: [2.06, 0.038, 0.19], radialSegments: 20, cast: false }));
  parts.add(cyl(0.038, 0.038, 0.008, M.cream, { position: [2.06, 0.0695, 0.19], radialSegments: 20, cast: false }));
  // glass jar of screws
  parts.add(cyl(0.05, 0.05, 0.13, M.glassJar, { name: "screw-jar", position: [2.3, 0.065, 0.19], radialSegments: 20, cast: false, receive: false }));
  parts.add(cyl(0.053, 0.053, 0.02, M.brass, { position: [2.3, 0.14, 0.19], radialSegments: 20, cast: false }));
  parts.add(sphere(0.01, M.steel, { position: [2.28, 0.024, 0.18], cast: false, receive: false }, 8));
  parts.add(sphere(0.009, M.brass, { position: [2.32, 0.024, 0.2], cast: false, receive: false }, 8));

  // kraft "杂件" box
  parts.add(rbox(0.26, 0.15, 0.22, 0.01, M.kraft, { name: "box-misc-parts", position: [2.5, 0.075, 0.19] }));
  parts.add(box(0.05, 0.005, 0.22, M.tape, { position: [2.5, 0.152, 0.19], cast: false }));
  const miscLabel = paperTag(sc("杂件", "Misc"), 0.14, 0.045, { bg: "#f1e7d5", fg: "#271f17", font: "sans", fontSize: 48 });
  miscLabel.position.set(2.5, 0.085, 0.302);
  parts.add(miscLabel);

  // =========================================================================
  // 3. TALL SHELF  (TALL_SHELF: x -5.38..-4.46, z 0.05..2.75, h 2.95)
  //    local: +x -> world -z (0 at z=2.75), +y = up, +z -> world +x
  // =========================================================================
  const sw = TALL_SHELF.z1 - TALL_SHELF.z0; // 2.70
  const sd = TALL_SHELF.x1 - TALL_SHELF.x0; // 0.92
  const S0 = 0.24;
  const S1 = 0.96;
  const S2 = 1.86;
  const S3 = 2.5;
  const S_TOP = 2.93;

  const shelf = new THREE.Group();
  shelf.name = "tall-shelf";
  shelf.userData.zone = "resources";
  shelf.position.set(TALL_SHELF.x0, 0, TALL_SHELF.z1);
  shelf.rotation.y = Math.PI / 2;
  root.add(shelf);

  // --- steel frame ----------------------------------------------------------
  for (const [px, pz] of [
    [0.05, 0.05],
    [0.05, 0.87],
    [2.65, 0.05],
    [2.65, 0.87],
  ] as const) {
    shelf.add(box(0.045, 2.92, 0.045, M.steel, { name: "shelf-post", position: [px, 1.49, pz], cast: true, receive: true }));
  }
  for (const px of [0.05, 2.65]) {
    shelf.add(box(0.062, 0.03, 0.9, M.steel, { name: "shelf-foot", position: [px, 0.015, 0.46], cast: true, receive: true }));
  }
  for (const top of [S0, S1, S2, S3, S_TOP]) {
    shelf.add(box(sw, 0.045, sd, M.oak, { name: "shelf-board", position: [sw / 2, top - 0.0225, sd / 2], cast: true, receive: true }));
    shelf.add(box(sw, 0.05, 0.018, M.steel, { name: "shelf-rail", position: [sw / 2, top - 0.026, sd - 0.006], cast: true, receive: true }));
  }
  // X-bracing on the camera-facing end (local x≈0 -> world z≈2.75)
  const addBrace = (y0: number, z0: number, y1: number, z1: number) => {
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.hypot(dy, dz);
    const ang = Math.atan2(dz, dy);
    shelf.add(
      box(0.022, len, 0.022, M.steel, {
        name: "shelf-brace",
        position: [0.018, (y0 + y1) / 2, (z0 + z1) / 2],
        rotation: [ang, 0, 0],
        cast: true,
        receive: true,
      })
    );
  };
  addBrace(0.32, 0.1, 2.44, 0.82);
  addBrace(2.44, 0.1, 0.32, 0.82);
  // wall cleats close the 0.22 m gap between the shelf back and the real wall
  for (const cx of [0.05, 2.65]) {
    shelf.add(box(0.08, 2.7, 0.22, M.walnut, { name: "shelf-wall-cleat", position: [cx, 1.5, -0.11], cast: true, receive: true }));
  }
  const shelfPlate = paperTag(sc("工房物资 · 001", "Workshop stores · 001"), 0.26, 0.042, { bg: "#b68a4e", fg: "#241c15", font: "mono", fontSize: 44, border: false });
  shelfPlate.position.set(sw / 2, S_TOP - 0.026, 0.9245);
  shelfPlate.name = "shelf-plate";
  shelf.add(shelfPlate);

  // --- BAY A (floor of bay: S0=0.24) ---------------------------------------
  // UWB project box (low, left)
  shelf.add(rbox(0.48, 0.28, 0.38, 0.014, M.kraft, { name: "box-uwb", position: [0.44, 0.38, 0.47], cast: true, receive: true }));
  shelf.add(box(0.055, 0.006, 0.38, M.tape, { position: [0.44, 0.522, 0.47], cast: false }));
  const uwbLabel = paperTag(sc("UWB 室内定位", "UWB Indoor Positioning"), 0.32, 0.07, { bg: "#f1e7d5", fg: "#224d49", font: "sans", border: true });
  uwbLabel.position.set(0.44, 0.415, 0.662);
  shelf.add(uwbLabel);
  const uwbSub = paperTag(sc("在研 003", "WIP 003"), 0.16, 0.042, { bg: "#224d49", fg: "#f1e7d5", font: "sans" });
  uwbSub.position.set(0.44, 0.322, 0.662);
  shelf.add(uwbSub);
  shelf.add(box(0.05, 0.032, 0.045, M.cream, { name: "uwb-anchor", position: [0.58, 0.536, 0.44], cast: false }));
  shelf.add(sphere(0.006, M.ledTeal, { position: [0.58, 0.555, 0.44], cast: false, receive: false }, 10));

  // teal "3D 打印件" storage bin
  shelf.add(rbox(0.58, 0.31, 0.54, 0.026, M.tealDeep, { name: "bin-3d-prints", position: [1.29, 0.395, 0.45], cast: true, receive: true }));
  shelf.add(rbox(0.62, 0.035, 0.58, 0.012, M.teal, { name: "bin-3d-lid", position: [1.29, 0.5675, 0.45], cast: true, receive: true }));
  const binLabel = paperTag(sc("3D 打印件", "3D prints"), 0.24, 0.065, { bg: "#f1e7d5", fg: "#224d49", font: "sans" });
  binLabel.position.set(1.29, 0.4, 0.723);
  shelf.add(binLabel);
  shelf.add(rbox(0.06, 0.035, 0.022, 0.008, M.orange, { name: "bin-latch", position: [1.29, 0.548, 0.735], cast: false }));
  // 3D printed calibration cube + printed bracket on the lid
  shelf.add(rbox(0.08, 0.08, 0.08, 0.008, M.cream, { name: "calibration-cube", position: [1.15, 0.625, 0.42], cast: false }));
  const cubeLbl = paperTag("XYZ", 0.055, 0.03, { bg: "#f1e7d5", fg: "#271f17", font: "mono", fontSize: 54 });
  cubeLbl.position.set(1.15, 0.625, 0.462);
  shelf.add(cubeLbl);
  shelf.add(box(0.09, 0.018, 0.05, M.orange, { name: "printed-bracket", position: [1.4, 0.594, 0.47], cast: false }));
  shelf.add(box(0.018, 0.06, 0.05, M.orange, { position: [1.445, 0.618, 0.47], cast: false }));

  // notebook stack with a title label on the cover
  shelf.add(rbox(0.34, 0.04, 0.26, 0.008, M.teal, { name: "notebook", position: [1.86, 0.26, 0.5], rotation: [0, 0.05, 0], cast: true, receive: true }));
  shelf.add(box(0.315, 0.026, 0.245, M.paper, { position: [1.885, 0.26, 0.5], rotation: [0, 0.05, 0] }));
  shelf.add(rbox(0.32, 0.036, 0.25, 0.008, M.orangeDark, { name: "notebook", position: [1.85, 0.3, 0.505], rotation: [0, 0.08, 0], cast: true, receive: true }));
  shelf.add(box(0.295, 0.022, 0.235, M.paper, { position: [1.875, 0.3, 0.505], rotation: [0, 0.08, 0] }));
  const noteLbl = paperTag(sc("工房笔记 2025", "Workshop notes 2025"), 0.22, 0.06, { bg: "#f1e7d5", fg: "#271f17", font: "sans" });
  noteLbl.position.set(1.862, 0.3208, 0.512);
  noteLbl.rotation.set(-Math.PI / 2, 0, 0.04);
  shelf.add(noteLbl);

  // upright folder
  shelf.add(rbox(0.24, 0.36, 0.28, 0.014, M.orangeDark, { name: "folder", position: [2.46, 0.42, 0.44], cast: true, receive: true }));
  const folderLbl = paperTag(sc("图纸 / 资料", "Drawings / docs"), 0.18, 0.06, { bg: "#f1e7d5", fg: "#271f17", font: "sans" });
  folderLbl.position.set(2.46, 0.47, 0.582);
  shelf.add(folderLbl);

  // --- BAY B (floor S1=0.96) ------------------------------------------------
  // 4G + GPS project box
  shelf.add(rbox(0.46, 0.32, 0.42, 0.014, M.kraft, { name: "box-4g-gps", position: [0.38, 1.12, 0.46], cast: true, receive: true }));
  shelf.add(box(0.055, 0.006, 0.42, M.tape, { position: [0.38, 1.282, 0.46], cast: false }));
  shelf.add(cyl(0.0035, 0.005, 0.18, M.steelLight, { name: "4g-antenna", position: [0.57, 1.385, 0.38], radialSegments: 8, cast: false }));
  shelf.add(sphere(0.009, M.orange, { position: [0.57, 1.482, 0.38], cast: false, receive: false }, 10));
  const g4Label = paperTag(sc("4G + GPS 定位器", "4G + GPS Locator"), 0.34, 0.075, { bg: "#f1e7d5", fg: "#271f17", font: "sans" });
  g4Label.position.set(0.38, 1.16, 0.672);
  shelf.add(g4Label);
  const g4Sub = paperTag(sc("在研 002", "WIP 002"), 0.16, 0.042, { bg: "#d8612a", fg: "#f1e7d5", font: "sans" });
  g4Sub.position.set(0.38, 1.065, 0.672);
  shelf.add(g4Sub);
  shelf.add(sphere(0.006, M.ledTeal, { position: [0.56, 1.05, 0.675], cast: false, receive: false }, 10));

  // small potted succulent
  const plantBase = new THREE.Vector3(1.52, S1, 0.5);
  shelf.add(cyl(0.066, 0.05, 0.105, M.orangeDark, { name: "plant-pot", position: [plantBase.x, S1 + 0.0525, plantBase.z], radialSegments: 20 }));
  shelf.add(cyl(0.058, 0.058, 0.012, M.ink2, { position: [plantBase.x, S1 + 0.104, plantBase.z], radialSegments: 16, cast: false }));
  const leafDirs: Array<[number, number, number]> = [
    [0.62, 0.78, 0.22],
    [-0.55, 0.84, 0.34],
    [0.1, 0.96, -0.48],
    [0.74, 0.56, -0.28],
    [-0.68, 0.62, -0.12],
    [-0.18, 0.72, 0.72],
  ];
  leafDirs.forEach((d, i) => {
    const dir = new THREE.Vector3(d[0], d[1], d[2]).normalize();
    const leaf = sphere(0.055, i % 2 === 0 ? M.leaf : M.leafDark, {
      name: "plant-leaf",
      cast: false,
      receive: true,
    }, 12);
    leaf.scale.set(0.42, 0.2, 1.05);
    leaf.position.copy(plantBase).add(new THREE.Vector3(0, 0.1, 0)).addScaledVector(dir, 0.062);
    leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    shelf.add(leaf);
  });

  // row of standing books with two readable spines
  const bookDefs: Array<{ x: number; w: number; h: number; mat: THREE.Material; label?: string; labelFont?: LabelOpts["font"] }> = [
    { x: 1.79, w: 0.052, h: 0.28, mat: M.tealDeep, label: "STM32", labelFont: "mono" },
    { x: 1.85, w: 0.058, h: 0.31, mat: M.orangeDark, label: sc("电机控制", "Motor control"), labelFont: "sans" },
    { x: 1.906, w: 0.046, h: 0.24, mat: M.paper2 },
    { x: 1.96, w: 0.054, h: 0.29, mat: M.ink3 },
    { x: 2.018, w: 0.05, h: 0.255, mat: M.brassDark },
  ];
  for (const b of bookDefs) {
    shelf.add(box(b.w, b.h, 0.24, b.mat, { name: "book", position: [b.x, S1 + b.h / 2, 0.46], cast: true, receive: true }));
    if (b.label) {
      const spine = paperTag(b.label, 0.2, 0.036, { bg: "#f1e7d5", fg: "#271f17", font: b.labelFont ?? "sans", fontSize: 40 });
      spine.position.set(b.x, S1 + b.h / 2 + 0.005, 0.582);
      spine.rotation.set(0, 0, Math.PI / 2);
      shelf.add(spine);
    }
  }

  // pencil cup
  shelf.add(cyl(0.056, 0.048, 0.11, M.teal, { name: "pencil-cup", position: [2.46, S1 + 0.055, 0.48], radialSegments: 20 }));
  const pencils: Array<{ x: number; z: number; mat: THREE.Material; rx: number; rz: number }> = [
    { x: 2.445, z: 0.47, mat: M.orange, rx: 0.08, rz: 0.16 },
    { x: 2.475, z: 0.49, mat: M.cream, rx: -0.06, rz: -0.12 },
    { x: 2.46, z: 0.5, mat: M.tealDeep, rx: 0.12, rz: 0.02 },
  ];
  for (const p of pencils) {
    shelf.add(cyl(0.0055, 0.0055, 0.24, p.mat, { name: "pencil", position: [p.x, 1.13, p.z], rotation: [p.rx, 0, p.rz], radialSegments: 8, cast: false }));
  }

  // --- BAY C (floor S2=1.86) ------------------------------------------------
  // "工房周边" box: the official logo sticker lives here (visible from contact + overview).
  shelf.add(rbox(0.58, 0.38, 0.54, 0.012, M.kraft, { name: "box-brand-kit", position: [0.49, 2.05, 0.44], cast: true, receive: true }));
  shelf.add(box(0.06, 0.006, 0.54, M.tape, { position: [0.49, 2.242, 0.44], cast: false }));
  shelf.add(box(0.06, 0.055, 0.006, M.tape, { name: "box-brand-kit-tape", position: [0.49, 2.212, 0.7125], cast: false }));
  const logoMat = brandLogoStickerMaterial();
  shelf.add(mesh(new THREE.RingGeometry(0.08, 0.093, 40), M.paper, { name: "brand-logo-ring", position: [0.39, 2.075, 0.7125], cast: false, receive: false }));
  shelf.add(mesh(new THREE.CircleGeometry(0.082, 40), logoMat, { name: "brand-logo-sticker", position: [0.39, 2.075, 0.7145], cast: false, receive: false }));
  const brandKitLbl = paperTag(sc("工房周边", "Workshop merch"), 0.22, 0.062, { bg: "#f1e7d5", fg: "#271f17", font: "sans", fontSize: 46, border: true });
  brandKitLbl.position.set(0.63, 2.14, 0.712);
  brandKitLbl.name = "brand-kit-label";
  shelf.add(brandKitLbl);
  const brandLogoTag = paperTag(sc("工房 LOGO", "Workshop logo"), 0.18, 0.036, { bg: "#f1e7d5", fg: "#3a2a1a", font: "sans", fontSize: 46 });
  brandLogoTag.position.set(0.39, 1.956, 0.712);
  brandLogoTag.name = "brand-logo-tag";
  shelf.add(brandLogoTag);
  // rolled sketch paper lying on the box
  shelf.add(cyl(0.03, 0.03, 0.42, M.paper2, { name: "paper-roll", position: [0.52, 2.272, 0.44], rotation: [Math.PI / 2, 0, 0], radialSegments: 14, cast: false }));
  shelf.add(torus(0.031, 0.005, M.red, { position: [0.52, 2.272, 0.44], radialSegments: 8, tubularSegments: 20, cast: false }));

  // filament spools: one on edge (PLA orange), one lying flat (PETG teal)
  shelf.add(cyl(0.11, 0.11, 0.014, M.cream, { name: "spool-pla-back", position: [0.98, 1.97, 0.395], rotation: [Math.PI / 2, 0, 0], radialSegments: 28 }));
  shelf.add(cyl(0.083, 0.083, 0.075, M.orange, { name: "spool-pla-coil", position: [0.98, 1.97, 0.455], rotation: [Math.PI / 2, 0, 0], radialSegments: 24 }));
  shelf.add(cyl(0.11, 0.11, 0.014, M.cream, { name: "spool-pla-front", position: [0.98, 1.97, 0.515], rotation: [Math.PI / 2, 0, 0], radialSegments: 28 }));
  shelf.add(cyl(0.026, 0.026, 0.1, M.ink2, { position: [0.98, 1.97, 0.455], rotation: [Math.PI / 2, 0, 0], radialSegments: 16, cast: false }));
  const splaLbl = paperTag(sc("PLA · 橙", "PLA · Orange"), 0.13, 0.04, { bg: "#d8612a", fg: "#f1e7d5", font: "sans", fontSize: 44 });
  splaLbl.position.set(0.98, 1.97, 0.5235);
  shelf.add(splaLbl);

  shelf.add(cyl(0.1, 0.1, 0.012, M.cream, { name: "spool-petg-bottom", position: [1.28, 1.866, 0.5], radialSegments: 26 }));
  shelf.add(cyl(0.078, 0.078, 0.055, M.teal, { name: "spool-petg-coil", position: [1.28, 1.9, 0.5], radialSegments: 24 }));
  shelf.add(cyl(0.1, 0.1, 0.012, M.cream, { name: "spool-petg-top", position: [1.28, 1.9335, 0.5], radialSegments: 26 }));
  const spetgLbl = paperTag(sc("PETG · 青", "PETG · Teal"), 0.13, 0.04, { bg: "#224d49", fg: "#f1e7d5", font: "sans", fontSize: 44 });
  spetgLbl.position.set(1.28, 1.9405, 0.5);
  spetgLbl.rotation.set(-Math.PI / 2, 0, 0);
  shelf.add(spetgLbl);

  // stacked manuals
  shelf.add(rbox(0.28, 0.026, 0.22, 0.006, M.tealDeep, { name: "manual", position: [1.68, 1.873, 0.5], rotation: [0, 0.04, 0], cast: true, receive: true }));
  shelf.add(rbox(0.3, 0.03, 0.24, 0.006, M.paper2, { position: [1.69, 1.901, 0.5], rotation: [0, -0.05, 0], cast: true, receive: true }));
  shelf.add(rbox(0.26, 0.018, 0.2, 0.005, M.orangeDark, { position: [1.67, 1.925, 0.5], rotation: [0, 0.08, 0], cast: true, receive: true }));
  const manualLbl = paperTag(sc("数据手册", "Datasheet"), 0.16, 0.045, { bg: "#f1e7d5", fg: "#271f17", font: "sans", fontSize: 46 });
  manualLbl.position.set(1.68, 1.936, 0.505);
  manualLbl.rotation.set(-Math.PI / 2, 0, -0.04);
  shelf.add(manualLbl);

  // little tin robot toy (safety orange + cream, warm eyes)
  shelf.add(box(0.085, 0.03, 0.06, M.ink2, { name: "tin-robot-base", position: [2.38, 1.875, 0.5], cast: false }));
  shelf.add(rbox(0.105, 0.105, 0.08, 0.02, M.orange, { name: "tin-robot-body", position: [2.38, 1.9475, 0.5], cast: true, receive: true }));
  shelf.add(rbox(0.09, 0.07, 0.07, 0.018, M.cream, { name: "tin-robot-head", position: [2.38, 2.038, 0.495], cast: true, receive: true }));
  shelf.add(sphere(0.0095, M.ledAmber, { position: [2.362, 2.043, 0.533], cast: false, receive: false }, 10));
  shelf.add(sphere(0.0095, M.ledAmber, { position: [2.398, 2.043, 0.533], cast: false, receive: false }, 10));
  shelf.add(cyl(0.0045, 0.0045, 0.09, M.steelLight, { position: [2.38, 2.108, 0.495], radialSegments: 8, cast: false }));

  // --- BAY D (floor S3=2.50) ------------------------------------------------
  // cable / power box with coiled lead on top
  shelf.add(rbox(0.5, 0.3, 0.4, 0.012, M.kraft, { name: "box-cables", position: [0.46, 2.65, 0.48], cast: true, receive: true }));
  shelf.add(box(0.055, 0.006, 0.4, M.tape, { position: [0.46, 2.802, 0.48], cast: false }));
  const cableLbl = paperTag(sc("电源 / 线材", "Power / cables"), 0.3, 0.065, { bg: "#f1e7d5", fg: "#271f17", font: "sans" });
  cableLbl.position.set(0.46, 2.67, 0.682);
  shelf.add(cableLbl);
  const warnLbl = paperTag(sc("小心 220V", "CAUTION 220V"), 0.14, 0.04, { bg: "#d8612a", fg: "#f1e7d5", font: "sans", fontSize: 44 });
  warnLbl.position.set(0.6, 2.58, 0.682);
  shelf.add(warnLbl);
  shelf.add(torus(0.05, 0.011, M.ink, { name: "cable-coil-top", rotation: [Math.PI / 2, 0, 0], position: [0.42, 2.812, 0.48], radialSegments: 8, tubularSegments: 26, cast: false }));

  // stacked folders / manuals
  shelf.add(rbox(0.32, 0.026, 0.26, 0.006, M.paper2, { name: "folder-stack", position: [1.02, 2.513, 0.47], rotation: [0, 0.03, 0], cast: true, receive: true }));
  shelf.add(rbox(0.3, 0.03, 0.24, 0.006, M.tealDeep, { position: [1.03, 2.541, 0.47], rotation: [0, -0.05, 0], cast: true, receive: true }));
  shelf.add(rbox(0.27, 0.018, 0.22, 0.005, M.orange, { position: [1.01, 2.565, 0.47], rotation: [0, 0.08, 0], cast: true, receive: true }));
  const docLbl = paperTag(sc("资料 / 手册", "Docs / manuals"), 0.18, 0.045, { bg: "#f1e7d5", fg: "#271f17", font: "sans", fontSize: 46 });
  docLbl.position.set(1.02, 2.577, 0.47);
  docLbl.rotation.set(-Math.PI / 2, 0, 0.05);
  shelf.add(docLbl);

  // two small kraft boxes
  shelf.add(rbox(0.26, 0.17, 0.28, 0.01, M.kraft, { name: "box-old-small", position: [1.42, 2.585, 0.5], cast: true, receive: true }));
  const oldSmallLbl = paperTag(sc("旧物", "Old finds"), 0.14, 0.045, { bg: "#f1e7d5", fg: "#271f17", font: "sans", fontSize: 48 });
  oldSmallLbl.position.set(1.42, 2.6, 0.642);
  shelf.add(oldSmallLbl);
  shelf.add(rbox(0.22, 0.13, 0.24, 0.01, M.kraftDark, { name: "box-misc-small", position: [1.43, 2.735, 0.5], cast: true, receive: true }));
  const miscSmallLbl = paperTag(sc("杂件", "Misc"), 0.12, 0.04, { bg: "#f1e7d5", fg: "#271f17", font: "sans", fontSize: 46 });
  miscSmallLbl.position.set(1.43, 2.75, 0.622);
  shelf.add(miscSmallLbl);

  // 3D-printed ball-launcher funnel prototype
  shelf.add(box(0.16, 0.018, 0.16, M.walnut, { name: "funnel-base", position: [1.86, 2.509, 0.48], cast: true, receive: true }));
  shelf.add(cyl(0.024, 0.024, 0.06, M.teal, { name: "funnel-tube", position: [1.86, 2.548, 0.48], radialSegments: 16, cast: false }));
  shelf.add(cyl(0.078, 0.024, 0.1, M.orangeDS, { name: "funnel", position: [1.86, 2.628, 0.48], openEnded: true, radialSegments: 20, cast: false }));
  shelf.add(sphere(0.026, M.cream, { name: "pingpong-ball", position: [1.86, 2.675, 0.48], cast: false, receive: true }, 18));

  // rolled blueprints in the corner
  shelf.add(cyl(0.024, 0.024, 0.34, M.paper2, { name: "blueprint-roll", position: [2.36, 2.67, 0.56], rotation: [0.06, 0, 0.08], radialSegments: 12, cast: false }));
  shelf.add(cyl(0.022, 0.022, 0.32, M.teal, { name: "blueprint-roll", position: [2.43, 2.66, 0.55], rotation: [-0.04, 0, -0.06], radialSegments: 12, cast: false }));

  // =========================================================================
  // 4. RADIO  "红灯 601" — direct child of root, zone "contact"
  //    sits on S2 (y=1.86); x/z follow ANCHORS.contactHotspot (-4.86, 2.34, 1.72)
  //    (the hotspot itself floats above the set for the label); scaled up 1.13x
  //    and pulled 0.06 m toward the room so it reads as the contact hero.
  //    local: +x -> world -z, +z -> world +x (front faces the room)
  // =========================================================================
  const radio = new THREE.Group();
  radio.name = "radio";
  radio.userData.zone = "contact";
  radio.userData.anchor = ANCHORS.contactHotspot;
  radio.position.set(ANCHORS.contactHotspot[0], S2, ANCHORS.contactHotspot[2]);
  radio.rotation.y = Math.PI / 2;
  radio.scale.setScalar(1.13);
  root.add(radio);

  // base plinth + walnut cabinet
  radio.add(box(0.38, 0.02, 0.2, M.rubber, { name: "radio-base", position: [0, 0.01, 0], cast: false }));
  radio.add(rbox(0.42, 0.3, 0.24, 0.03, M.walnut, { name: "radio-case", position: [0, 0.17, 0], cast: true, receive: true }));
  // dark faceplate
  radio.add(rbox(0.39, 0.26, 0.012, 0.014, M.tealDeep, { name: "radio-faceplate", position: [0, 0.17, 0.122], cast: false }));
  radio.add(box(0.4, 0.012, 0.01, M.brass, { name: "radio-trim", position: [0, 0.055, 0.132], cast: false }));
  // speaker: round cloth grille + brass ring
  radio.add(
    mesh(new THREE.CircleGeometry(0.078, 32), M.grille, {
      name: "radio-speaker-grille",
      position: [-0.105, 0.185, 0.134],
      cast: false,
      receive: false,
    })
  );
  radio.add(torus(0.08, 0.009, M.brass, { name: "radio-speaker-ring", position: [-0.105, 0.185, 0.137], radialSegments: 10, tubularSegments: 36, cast: false }));
  // tuning dial (warm emissive face) + brass bezel
  radio.add(rbox(0.17, 0.092, 0.012, 0.008, M.brass, { name: "radio-dial-bezel", position: [0.095, 0.236, 0.132], cast: false }));
  radio.add(plane(0.152, 0.074, M.dial, { name: "radio-dial", position: [0.095, 0.236, 0.1395] }));
  // warm pilot lamp
  const radioLamp = bulb(0.0075, PALETTE.amberHot, 3.0);
  radioLamp.position.set(0.176, 0.268, 0.138);
  radioLamp.name = "radio-lamp";
  radio.add(radioLamp);
  // brass knobs + cream index marks
  radio.add(cyl(0.021, 0.023, 0.028, M.brass, { name: "radio-knob", position: [0.055, 0.115, 0.145], rotation: [Math.PI / 2, 0, 0], radialSegments: 18, cast: false }));
  radio.add(cyl(0.021, 0.023, 0.028, M.brass, { name: "radio-knob", position: [0.14, 0.115, 0.145], rotation: [Math.PI / 2, 0, 0], radialSegments: 18, cast: false }));
  radio.add(box(0.004, 0.017, 0.004, M.cream, { position: [0.055, 0.127, 0.162], cast: false }));
  radio.add(box(0.004, 0.017, 0.004, M.cream, { position: [0.14, 0.127, 0.162], cast: false }));
  // leather carry handle
  radio.add(cyl(0.006, 0.006, 0.022, M.brass, { position: [-0.055, 0.331, 0], radialSegments: 10, cast: false }));
  radio.add(cyl(0.006, 0.006, 0.022, M.brass, { position: [0.055, 0.331, 0], radialSegments: 10, cast: false }));
  radio.add(rbox(0.15, 0.022, 0.03, 0.009, M.leather, { name: "radio-handle", position: [0, 0.347, 0], cast: false }));
  // telescopic antenna (shortened so the 1.13x radio still clears the shelf above)
  radio.add(cyl(0.003, 0.0045, 0.18, M.steelLight, { name: "radio-antenna", position: [0.16, 0.395, -0.075], rotation: [0, 0, -0.3], radialSegments: 8, cast: false }));
  radio.add(sphere(0.008, M.brass, { name: "radio-antenna-tip", position: [0.188, 0.49, -0.075], cast: false, receive: false }, 10));

  // tiny warm practical so the dial/speaker light the shelf around the radio
  const radioGlowLight = new THREE.PointLight(0xffb066, 0.2, 1.4, 2);
  radioGlowLight.name = "radio-glow-light";
  radioGlowLight.position.set(-4.4, 2.1, 1.72);
  root.add(radioGlowLight);

  // =========================================================================
  // 5. ACCENTS: wall note, side cord coil, contact shadows
  // =========================================================================
  // handwritten wall note above the gap between pegboard and tall shelf
  const wallNoteMat = standard(0xffffff, {
    map: wallNoteTexture(sc("本周待办", "This week's list"), [sc("焊好 UWB 底板", "Solder the UWB board"), sc("打印发球机漏斗", "Print the launcher hopper"), sc("回信给老张", "Reply to Lao Zhang")], "#efe3cd", 5),
    roughness: 0.92,
    metalness: 0,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: wallNoteTexture(sc("本周待办", "This week's list"), [sc("焊好 UWB 底板", "Solder the UWB board"), sc("打印发球机漏斗", "Print the launcher hopper"), sc("回信给老张", "Reply to Lao Zhang")], "#efe3cd", 5),
    emissiveIntensity: 0.1,
  });
  const wallNote = new THREE.Group();
  wallNote.name = "wall-note";
  wallNote.position.set(-5.596, 3.3, -0.26);
  wallNote.rotation.y = Math.PI / 2;
  const wallNotePlane = plane(0.27, 0.186, wallNoteMat, { name: "wall-note-paper", position: [0, 0, 0.002], rotation: [0, 0, -0.03] });
  wallNotePlane.receiveShadow = true;
  wallNote.add(wallNotePlane);
  // real masking tape + a brass pin so the note reads as pinned to the wall
  wallNote.add(box(0.12, 0.038, 0.006, M.tape, { name: "wall-note-tape", position: [0.0, 0.092, 0.008], rotation: [0, 0, 0.07], cast: false }));
  wallNote.add(cyl(0.011, 0.011, 0.012, M.brass, { name: "wall-note-pin", position: [-0.098, 0.078, 0.012], rotation: [Math.PI / 2, 0, 0], radialSegments: 12, cast: false }));
  root.add(wallNote);

  // (The vertical orange cord coil that used to hang on the front post was
  // removed on user feedback: it read as an unidentified, flickering ring.)

  // soft grounded shadows
  const shelfShadow = contactShadow(1.32, 3.05, 0.4);
  shelfShadow.name = "tall-shelf-contact-shadow";
  shelfShadow.position.set(-4.92, 0.004, 1.4);
  root.add(shelfShadow);

  const radioShadow = contactShadow(0.52, 0.68, 0.36);
  radioShadow.name = "radio-contact-shadow";
  radioShadow.position.set(-4.88, S2 + 0.0055, 1.72);
  radioShadow.userData.zone = "contact";
  root.add(radioShadow);

  return root;
}
