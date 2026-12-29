/**
 * Canvas textures / tiny material helpers for the right-hand props
 * (launcher control screen, printer status screen, multimeter, kraft board).
 * Kept separate from rightBench.ts so the geometry code stays readable.
 */
import * as THREE from "three";
import { canvasTexture, mulberry32 } from "../kit";
import type { LaunchMode } from "../types";
import { sc } from "../locale";

const CJK = '"Microsoft YaHei", "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", sans-serif';
const MONO = '"Cascadia Mono", "Consolas", "SFMono-Regular", monospace';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/** Common dark-teal glass panel background with scanlines + amber hairline. */
function panelBase(ctx: CanvasRenderingContext2D, w: number, h: number, glowX: number, glowY: number): void {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#123c38");
  bg.addColorStop(0.5, "#0b2927");
  bg.addColorStop(1, "#061817");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, Math.max(w, h) * 0.72);
  glow.addColorStop(0, "rgba(112,214,196,0.26)");
  glow.addColorStop(1, "rgba(112,214,196,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(0,0,0,0.10)";
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.4);

  roundRect(ctx, 8, 8, w - 16, h - 16, 14);
  ctx.strokeStyle = "rgba(242,177,95,0.55)";
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, dir: "up" | "down" | "right", color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (dir === "up") {
    ctx.moveTo(cx, cy + 10);
    ctx.lineTo(cx, cy - 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 2);
    ctx.lineTo(cx, cy - 11);
    ctx.lineTo(cx + 8, cy - 2);
    ctx.stroke();
  } else if (dir === "down") {
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx, cy + 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 2);
    ctx.lineTo(cx, cy + 11);
    ctx.lineTo(cx + 8, cy + 2);
    ctx.stroke();
  } else {
    ctx.moveTo(cx - 10, cy);
    ctx.lineTo(cx + 10, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 8);
    ctx.lineTo(cx + 11, cy);
    ctx.lineTo(cx + 2, cy + 8);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Launcher control panel: "发球机 / 上旋 / 下旋 / 直球" + speed meter.
 * Mapped onto a plane facing +z (camera-friendly), tilted back on the console.
 */
export function launcherScreenTexture(mode: LaunchMode = "flat"): THREE.CanvasTexture {
  return canvasTexture(512, 288, (ctx, w, h) => {
    panelBase(ctx, w, h, 120, 30);

    // Header: orange ball badge
    roundRect(ctx, 26, 24, 46, 46, 12);
    ctx.fillStyle = "#d8612a";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(49, 46, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#f7f0e2";
    ctx.fill();
    ctx.strokeStyle = "rgba(247,240,226,0.85)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(32, 62);
    ctx.lineTo(48, 62);
    ctx.moveTo(27, 55);
    ctx.lineTo(41, 55);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f3ead9";
    ctx.font = `800 58px ${CJK}`;
    ctx.fillText(sc("发球机", "LAUNCHER"), 86, 49);

    ctx.textAlign = "right";
    ctx.fillStyle = "#f2b15f";
    ctx.font = `700 30px ${MONO}`;
    ctx.fillText("001", w - 30, 40);
    ctx.fillStyle = "rgba(243,234,217,0.6)";
    ctx.font = `600 12px ${MONO}`;
    ctx.fillText("LAUNCHER", w - 30, 68);

    ctx.strokeStyle = "rgba(243,234,217,0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(28, 84);
    ctx.lineTo(w - 28, 84);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(242,177,95,0.92)";
    ctx.font = `600 12px ${MONO}`;
    ctx.fillText(sc("模式", "MODE"), 32, 99);

    // User-requested order: 直球 sits in the middle (上旋 / 直球 / 下旋).
    const rows: Array<{ zh: string; en: string; dir: "up" | "down" | "right"; active: boolean }> = [
      { zh: sc("上旋", "Topspin"), en: sc("TOPSPIN", ""), dir: "up", active: mode === "topspin" },
      { zh: sc("直球", "Flat"), en: sc("FLAT", ""), dir: "right", active: mode === "flat" },
      { zh: sc("下旋", "Backspin"), en: sc("BACKSPIN", ""), dir: "down", active: mode === "backspin" },
    ];

    rows.forEach((row, i) => {
      const y = 110 + i * 48;
      roundRect(ctx, 22, y, w - 44, 43, 11);
      if (row.active) {
        ctx.fillStyle = "#d8612a";
        ctx.fill();
      } else {
        ctx.strokeStyle = "rgba(243,234,217,0.14)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      const ink = row.active ? "#1c130d" : "#f3ead9";
      const soft = row.active ? "rgba(28,19,13,0.72)" : "rgba(243,234,217,0.48)";

      // index dot
      ctx.beginPath();
      ctx.arc(50, y + 22, 7, 0, Math.PI * 2);
      if (row.active) {
        ctx.fillStyle = "#1c130d";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(50, y + 22, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#f2b15f";
        ctx.fill();
      } else {
        ctx.strokeStyle = "rgba(243,234,217,0.5)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.textAlign = "left";
      ctx.fillStyle = ink;
      ctx.font = `700 37px ${CJK}`;
      ctx.fillText(row.zh, 72, y + 23);

      drawArrow(ctx, 174, y + 22, row.dir, ink);

      ctx.textAlign = "right";
      ctx.fillStyle = soft;
      ctx.font = `600 15px ${MONO}`;
      ctx.fillText(row.en, w - 38, y + 23);
    });

    ctx.textAlign = "left";
    ctx.fillStyle = "#7fd0c2";
    ctx.font = `600 13px ${MONO}`;
    const modeMeta = { topspin: [sc("上旋", "Topspin"), "7"], backspin: [sc("下旋", "Backspin"), "8"], flat: [sc("直球", "Flat"), "6"] } as const;
    ctx.fillText(sc(`● READY · ${modeMeta[mode][0]} · 速度 ${modeMeta[mode][1]}/9 · 40mm`, `● READY · ${modeMeta[mode][0]} · speed ${modeMeta[mode][1]}/9 · 40mm`), 32, 268);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(243,234,217,0.42)";
    ctx.font = `600 13px ${MONO}`;
    ctx.fillText("v0.3", w - 32, 268);
  });
}

/** Printer status screen: "打印中 62%" + progress + temps. */
export function printerScreenTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 256, (ctx, w, h) => {
    panelBase(ctx, w, h, 420, 24);

    // header
    ctx.beginPath();
    ctx.arc(40, 44, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#f2b15f";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(40, 44, 13, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(242,177,95,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f2b15f";
    ctx.font = `700 31px ${CJK}`;
    ctx.fillText(sc("打印中", "Printing"), 62, 45);
    ctx.fillStyle = "rgba(242,177,95,0.68)";
    ctx.font = `600 13px ${MONO}`;
    ctx.fillText(sc("PRINTING", ""), 164, 48);

    ctx.textAlign = "right";
    ctx.fillStyle = "#f3ead9";
    ctx.font = `800 54px ${MONO}`;
    ctx.fillText("62%", w - 30, 48);

    ctx.strokeStyle = "rgba(243,234,217,0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(30, 82);
    ctx.lineTo(w - 30, 82);
    ctx.stroke();

    // job
    ctx.textAlign = "left";
    ctx.fillStyle = "#f3ead9";
    ctx.font = `700 27px ${CJK}`;
    ctx.fillText(sc("漏斗 v2", "Hopper v2"), 32, 108);
    ctx.fillStyle = "rgba(243,234,217,0.6)";
    ctx.font = `500 17px ${CJK}`;
    ctx.fillText(sc("· PLA 白", "· PLA white"), 128, 111);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(243,234,217,0.58)";
    ctx.font = `500 14px ${MONO}`;
    ctx.fillText("148 / 240 LAYER", w - 32, 110);

    // progress
    roundRect(ctx, 30, 130, w - 60, 17, 8.5);
    ctx.fillStyle = "rgba(243,234,217,0.13)";
    ctx.fill();
    const fillW = (w - 60) * 0.62;
    const grd = ctx.createLinearGradient(30, 0, 30 + fillW, 0);
    grd.addColorStop(0, "#d8612a");
    grd.addColorStop(1, "#ffcf8a");
    roundRect(ctx, 30, 130, fillW, 17, 8.5);
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    roundRect(ctx, 30 + fillW - 12, 132, 5, 13, 2.5);
    ctx.fill();

    // metrics
    const metrics: Array<[string, string, number]> = [
      [sc("喷头", "Nozzle"), "210°C", 34],
      [sc("热床", "Bed"), "60°C", 190],
      [sc("风扇", "Fan"), "80%", 330],
    ];
    for (const [label, value, x] of metrics) {
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(243,234,217,0.58)";
      ctx.font = `500 14px ${CJK}`;
      ctx.fillText(label, x, 176);
      ctx.fillStyle = "#f3ead9";
      ctx.font = `600 23px ${MONO}`;
      ctx.fillText(value, x, 201);
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(127,208,194,0.9)";
    ctx.font = `500 13px ${MONO}`;
    ctx.fillText("Z 48.2mm", w - 32, 199);

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(242,177,95,0.88)";
    ctx.font = `600 12px ${MONO}`;
    ctx.fillText("PRINTER 02", 32, 234);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(243,234,217,0.46)";
    ctx.font = `500 13px ${CJK}`;
    ctx.fillText(sc("工房 001 · 打印中请勿断电", "Workshop 001 · printing — keep power on"), w - 32, 234);
  });
}

/** Tiny multimeter LCD: 12.6 V on a dim green-teal glass. */
export function meterScreenTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = "#0e2c29";
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(127,208,194,0.16)");
    g.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(243,234,217,0.55)";
    ctx.font = `600 10px ${MONO}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("DC", 8, 12);
    ctx.fillStyle = "#f3ead9";
    ctx.font = `700 32px ${MONO}`;
    ctx.fillText("12.6", 8, 37);
    ctx.fillStyle = "#f2b15f";
    ctx.font = `700 16px ${MONO}`;
    ctx.fillText("V", 98, 38);
  });
}

/** Kraft cardboard texture (warmer and rougher than plain matte colour). */
export function kraftMaterial(seed = 5, base = "#b08a5c"): THREE.MeshStandardMaterial {
  const map = canvasTexture(512, 512, (ctx, w, h) => {
    const rnd = mulberry32(seed);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, base);
    bg.addColorStop(0.5, "#c19a6a");
    bg.addColorStop(1, "#937044");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // paper fibres
    for (let i = 0; i < 240; i++) {
      ctx.strokeStyle = rnd() > 0.5 ? "rgba(60,40,22,0.12)" : "rgba(255,235,205,0.12)";
      ctx.lineWidth = 0.6 + rnd() * 1.2;
      const y = rnd() * h;
      ctx.beginPath();
      ctx.moveTo(rnd() * w, y);
      ctx.lineTo(rnd() * w, y + (rnd() - 0.5) * 8);
      ctx.stroke();
    }
    // flecks
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(70,48,26,0.16)" : "rgba(255,236,208,0.13)";
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.4, 1 + rnd() * 2.4);
    }
    // soft edge wear
    const edge = ctx.createLinearGradient(0, 0, 0, h);
    edge.addColorStop(0, "rgba(50,32,16,0.22)");
    edge.addColorStop(0.12, "rgba(50,32,16,0)");
    edge.addColorStop(0.88, "rgba(50,32,16,0)");
    edge.addColorStop(1, "rgba(50,32,16,0.25)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0.0 });
}

/** Emissive screen material: texture drives both base colour and glow. */
export function screenMaterial(tex: THREE.Texture, intensity = 0.85): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: intensity,
    roughness: 0.28,
    metalness: 0.0,
  });
}
