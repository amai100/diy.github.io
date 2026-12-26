/**
 * Small shared toolkit for the 3D workshop props.
 * Keep this dependency-light: everything here is plain Three.js + Canvas 2D.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { PALETTE } from "./palette";

export type Vec3 = [number, number, number];

export interface MeshOpts {
  name?: string;
  position?: Vec3;
  rotation?: Vec3;
  scale?: Vec3;
  cast?: boolean;
  receive?: boolean;
}

export function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, opts: MeshOpts = {}): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material);
  if (opts.name) m.name = opts.name;
  if (opts.position) m.position.set(...opts.position);
  if (opts.rotation) m.rotation.set(...opts.rotation);
  if (opts.scale) m.scale.set(...opts.scale);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.receive ?? true;
  return m;
}

export function box(w: number, h: number, d: number, material: THREE.Material, opts: MeshOpts = {}): THREE.Mesh {
  return mesh(new THREE.BoxGeometry(w, h, d), material, opts);
}

export function rbox(
  w: number,
  h: number,
  d: number,
  radius: number,
  material: THREE.Material,
  opts: MeshOpts = {},
  segments = 3
): THREE.Mesh {
  const r = Math.min(radius, w / 2, h / 2, d / 2);
  return mesh(new RoundedBoxGeometry(w, h, d, segments, r), material, opts);
}

export function cyl(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  material: THREE.Material,
  opts: MeshOpts & { radialSegments?: number; openEnded?: boolean } = {}
): THREE.Mesh {
  return mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, opts.radialSegments ?? 24, 1, opts.openEnded ?? false),
    material,
    opts
  );
}

export function sphere(radius: number, material: THREE.Material, opts: MeshOpts = {}, seg = 24): THREE.Mesh {
  return mesh(new THREE.SphereGeometry(radius, seg, Math.max(12, Math.round(seg * 0.7))), material, opts);
}

export function torus(
  radius: number,
  tube: number,
  material: THREE.Material,
  opts: MeshOpts & { radialSegments?: number; tubularSegments?: number; arc?: number } = {}
): THREE.Mesh {
  return mesh(
    new THREE.TorusGeometry(radius, tube, opts.radialSegments ?? 12, opts.tubularSegments ?? 36, opts.arc ?? Math.PI * 2),
    material,
    opts
  );
}

export function plane(w: number, h: number, material: THREE.Material, opts: MeshOpts = {}): THREE.Mesh {
  const m = mesh(new THREE.PlaneGeometry(w, h), material, opts);
  m.castShadow = false;
  return m;
}

/** A tube following a smooth curve through the given points. */
export function cable(points: Vec3[], radius: number, material: THREE.Material, opts: { name?: string; tension?: number } = {}): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  curve.tension = opts.tension ?? 0.5;
  const m = mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), radius, 6, false), material);
  if (opts.name) m.name = opts.name;
  return m;
}

export function group(name: string, ...children: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  for (const c of children) g.add(c);
  return g;
}

// ---------------------------------------------------------------------------
// Deterministic randomness (so screenshots are stable between runs)
// ---------------------------------------------------------------------------

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

export function standard(
  color: THREE.ColorRepresentation,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.02,
    ...opts,
  });
}

export function matte(color: THREE.ColorRepresentation, roughness = 0.82): THREE.MeshStandardMaterial {
  return standard(color, { roughness, metalness: 0.02 });
}

export function metal(color: THREE.ColorRepresentation = PALETTE.steel, roughness = 0.36, metalness = 0.86): THREE.MeshStandardMaterial {
  return standard(color, { roughness, metalness });
}

export function plastic(color: THREE.ColorRepresentation, roughness = 0.58): THREE.MeshStandardMaterial {
  return standard(color, { roughness, metalness: 0.02 });
}

export function rubber(color: THREE.ColorRepresentation = PALETTE.rubber, roughness = 0.94): THREE.MeshStandardMaterial {
  return standard(color, { roughness, metalness: 0 });
}

export function glow(
  color: THREE.ColorRepresentation,
  intensity = 1.6,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.4,
    metalness: 0,
    toneMapped: false,
    ...opts,
  });
}

export function glass(
  color: THREE.ColorRepresentation = 0xcfe3e4,
  opacity = 0.16,
  roughness = 0.12
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    transparent: true,
    opacity,
    roughness,
    metalness: 0,
    transmission: 0.35,
    thickness: 0.02,
    depthWrite: false,
  });
}

// ---------------------------------------------------------------------------
// Canvas textures
// ---------------------------------------------------------------------------

export interface TextureOpts {
  repeat?: [number, number];
  srgb?: boolean;
  anisotropy?: number;
  wrap?: boolean;
}

export function canvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts: TextureOpts = {}
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas is unavailable");
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = opts.anisotropy ?? 8;
  if (opts.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  if (opts.wrap) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amount = 0.06, seed = 7): void {
  const rnd = mulberry32(seed);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 255 * amount * 2;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

export type WoodTone = "oak" | "walnut" | "dark" | "pine";

const WOOD_COLORS: Record<WoodTone, { light: string; mid: string; dark: string }> = {
  oak: { light: "#d5a66f", mid: "#b9834d", dark: "#8a5c31" },
  walnut: { light: "#8a5c3b", mid: "#5f3d28", dark: "#3a2417" },
  dark: { light: "#5b4636", mid: "#3e2f24", dark: "#241a13" },
  pine: { light: "#e0bd8a", mid: "#c99d63", dark: "#9a7243" },
};

export function woodTexture(tone: WoodTone = "oak", seed = 11, planks = 0, w = 1024, h = 1024): THREE.CanvasTexture {
  const c = WOOD_COLORS[tone];
  const rnd = mulberry32(seed);
  return canvasTexture(
    w,
    h,
    (ctx) => {
      const grd = ctx.createLinearGradient(0, 0, w, h);
      grd.addColorStop(0, c.mid);
      grd.addColorStop(0.5, c.light);
      grd.addColorStop(1, c.mid);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);

      // long grain
      for (let i = 0; i < 260; i++) {
        const y = rnd() * h;
        const thickness = 0.6 + rnd() * 2.6;
        ctx.strokeStyle = rnd() > 0.45 ? c.dark : c.light;
        ctx.globalAlpha = 0.04 + rnd() * 0.16;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        let py = y;
        ctx.moveTo(0, py);
        for (let x = 0; x <= w; x += 24) {
          py += (rnd() - 0.5) * 5;
          ctx.lineTo(x, py);
        }
        ctx.stroke();
      }
      // knots
      for (let k = 0; k < 5; k++) {
        const kx = rnd() * w;
        const ky = rnd() * h;
        for (let r = 26; r > 4; r -= 4) {
          ctx.strokeStyle = c.dark;
          ctx.globalAlpha = 0.08 + (26 - r) * 0.008;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(kx, ky, r * 1.9, r * 0.9, 0.15, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      if (planks > 0) {
        const step = h / planks;
        for (let i = 0; i < planks; i++) {
          const y = i * step;
          ctx.fillStyle = c.dark;
          ctx.globalAlpha = 0.35;
          ctx.fillRect(0, y, w, 2);
          ctx.globalAlpha = 0.1;
          ctx.fillRect(0, y + 2, w, 8);
        }
        ctx.globalAlpha = 1;
      }
      grain(ctx, w, h, 0.055, seed + 3);
    },
    { repeat: [1, 1] }
  );
}

export function woodMaterial(tone: WoodTone = "oak", opts: { roughness?: number; planks?: number; repeat?: [number, number]; seed?: number } = {}): THREE.MeshStandardMaterial {
  const map = woodTexture(tone, opts.seed ?? 11, opts.planks ?? 0);
  if (opts.repeat) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(...opts.repeat);
  }
  return standard(0xffffff, { map, roughness: opts.roughness ?? 0.62, metalness: 0.02 });
}

export function pegboardTexture(cols = 16, rows = 10, base = "#b58f5e"): THREE.CanvasTexture {
  return canvasTexture(1024, 640, (ctx, w, h) => {
    const grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, "#c39b68");
    grd.addColorStop(0.5, base);
    grd.addColorStop(1, "#9b764a");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    // subtle vertical grain
    const rnd = mulberry32(42);
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = rnd() > 0.5 ? "#6d502f" : "#e0bd8a";
      ctx.globalAlpha = 0.05 + rnd() * 0.07;
      ctx.lineWidth = 1 + rnd() * 2;
      const x = rnd() * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rnd() - 0.5) * 20, h * 0.33, x + (rnd() - 0.5) * 20, h * 0.66, x + (rnd() - 0.5) * 16, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const holeW = w / cols;
    const holeH = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5) * holeW;
        const cy = (r + 0.5) * holeH;
        ctx.fillStyle = "#3a2a1b";
        ctx.beginPath();
        ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,230,190,0.22)";
        ctx.beginPath();
        ctx.arc(cx - 0.8, cy - 0.9, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // frame edge shading
    ctx.strokeStyle = "rgba(37,25,15,0.55)";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  });
}

export function pegboardMaterial(): THREE.MeshStandardMaterial {
  return standard(0xffffff, { map: pegboardTexture(), roughness: 0.85, metalness: 0 });
}

export function paperTexture(base = "#f1e7d5", seed = 21): THREE.CanvasTexture {
  return canvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const rnd = mulberry32(seed);
      for (let i = 0; i < 40; i++) {
        ctx.strokeStyle = "rgba(90,70,45,0.05)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        const x = rnd() * w;
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (rnd() - 0.5) * 40, h);
        ctx.stroke();
      }
      grain(ctx, w, h, 0.055, seed + 1);
    },
    { repeat: [1, 1] }
  );
}

export function rugTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 768, (ctx, w, h) => {
    ctx.fillStyle = "#6b3a2d";
    ctx.fillRect(0, 0, w, h);
    // kilim-like bands
    const bands = [
      { y: 0, h: 80, c: "#7e4635" },
      { y: 80, h: 60, c: "#c79a5b" },
      { y: 140, h: 20, c: "#2c5652" },
      { y: 160, h: 210, c: "#8d4c36" },
      { y: 370, h: 22, c: "#d2ad70" },
      { y: 392, h: 180, c: "#5d3730" },
      { y: 572, h: 20, c: "#2c5652" },
      { y: 592, h: 70, c: "#c79a5b" },
      { y: 662, h: 106, c: "#7e4635" },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.c;
      ctx.fillRect(0, b.y, w, b.h);
    }
    // lozenges
    ctx.save();
    ctx.translate(w / 2, 265);
    for (let i = -4; i <= 4; i++) {
      ctx.save();
      ctx.translate(i * 104, 0);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = "#e0ba7c";
      ctx.lineWidth = 8;
      ctx.strokeRect(-34, -34, 68, 68);
      ctx.strokeStyle = "#2c5652";
      ctx.lineWidth = 5;
      ctx.strokeRect(-20, -20, 40, 40);
      ctx.restore();
    }
    ctx.restore();
    // little crosses on lower dark band
    ctx.strokeStyle = "#cfa76a";
    ctx.lineWidth = 4;
    for (let x = 30; x < w; x += 62) {
      ctx.beginPath();
      ctx.moveTo(x - 9, 482);
      ctx.lineTo(x + 9, 482);
      ctx.moveTo(x, 473);
      ctx.lineTo(x, 491);
      ctx.stroke();
    }
    // texture + wear
    const rnd = mulberry32(77);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(255,230,190,0.05)" : "rgba(20,12,8,0.07)";
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    grain(ctx, w, h, 0.07, 5);
  });
}

export interface LabelOpts {
  width?: number;
  height?: number;
  bg?: string;
  fg?: string;
  font?: "sans" | "serif" | "mono" | "hand";
  fontSize?: number;
  weight?: number;
  align?: CanvasTextAlign;
  border?: boolean;
  rule?: string;
  transparent?: boolean;
  padding?: number;
}

const LABEL_FONTS: Record<NonNullable<LabelOpts["font"]>, string> = {
  sans: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
  serif: '"Noto Serif SC", "Songti SC", "STSong", serif',
  mono: '"IBM Plex Mono", "Cascadia Mono", Consolas, monospace',
  hand: '"LXGW WenKai", "KaiTi", "STKaiti", cursive',
};

/** A crisp paper label / small sign texture. */
export function labelTexture(text: string, opts: LabelOpts = {}): THREE.CanvasTexture {
  const w = opts.width ?? 512;
  const h = opts.height ?? 128;
  return canvasTexture(
    w,
    h,
    (ctx) => {
      if (!opts.transparent) {
        ctx.fillStyle = opts.bg ?? "#efe3cf";
        ctx.fillRect(0, 0, w, h);
        // paper flecks
        const rnd = mulberry32(text.length * 31 + 9);
        for (let i = 0; i < 50; i++) {
          ctx.fillStyle = `rgba(60,40,20,${0.02 + rnd() * 0.04})`;
          ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
        }
      }
      if (opts.border) {
        ctx.strokeStyle = opts.rule ?? "rgba(39,31,23,0.35)";
        ctx.lineWidth = Math.max(2, h * 0.025);
        ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
      }
      const weight = opts.weight ?? 700;
      const size = opts.fontSize ?? Math.round(h * 0.44);
      ctx.font = `${weight} ${size}px ${LABEL_FONTS[opts.font ?? "sans"]}`;
      ctx.fillStyle = opts.fg ?? "#2a2118";
      ctx.textAlign = opts.align ?? "center";
      ctx.textBaseline = "middle";
      const pad = opts.padding ?? h * 0.16;
      const x = ctx.textAlign === "left" ? pad : ctx.textAlign === "right" ? w - pad : w / 2;
      ctx.fillText(text, x, h * 0.52, w - pad * 2);
    },
    { srgb: true }
  );
}

/** Text plane (MeshBasicMaterial) that stays readable in the dark workshop. */
export function labelMesh(
  text: string,
  width: number,
  height: number,
  opts: LabelOpts & MeshOpts & { opacity?: number; side?: THREE.Side } = {}
): THREE.Mesh {
  const { opacity, side, ...meshOpts } = opts;
  const tex = labelTexture(text, opts);
  const materialParams: THREE.MeshBasicMaterialParameters = {
    map: tex,
    opacity: opacity ?? 1,
    side: side ?? THREE.FrontSide,
    toneMapped: true,
  };
  if (opts.transparent) materialParams.transparent = true;
  const material = new THREE.MeshBasicMaterial(materialParams);
  const m = plane(width, height, material, meshOpts);
  return m;
}

/** Traverse a group and set shadow flags. */
export function shadows(root: THREE.Object3D, cast = true, receive = true): void {
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
}

/** Add a simple soft contact shadow plane under a prop. */
export function contactShadow(width: number, depth: number, opacity = 0.32): THREE.Mesh {
  const tex = canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(0,0,0,0.8)");
    g.addColorStop(0.55, "rgba(0,0,0,0.35)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  m.renderOrder = 1;
  return m;
}

/** Create a tiny glowing bulb + optional halo sprite. */
export function bulb(radius: number, color: THREE.ColorRepresentation = PALETTE.amberHot, intensity = 2.2): THREE.Group {
  const g = new THREE.Group();
  const b = sphere(radius, glow(color, intensity), { cast: false, receive: false }, 16);
  g.add(b);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: canvasTexture(128, 128, (ctx, w, h) => {
        const grd = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        grd.addColorStop(0, "rgba(255,210,140,0.95)");
        grd.addColorStop(0.3, "rgba(255,180,90,0.45)");
        grd.addColorStop(1, "rgba(255,160,60,0)");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, h);
      }),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.55
    })
  );
  halo.scale.setScalar(radius * 11);
  g.add(halo);
  return g;
}
