/**
 * Procedural canvas textures for the workshop: plaster walls, night window,
 * the monitor UI, technical blueprint, hand-written notes and small signs.
 */
import * as THREE from "three";
import { canvasTexture, mulberry32 } from "./kit";
import { sc } from "./locale";
import { siteContent } from "../data/site";
import { isEn } from "../i18n";

function noise(ctx: CanvasRenderingContext2D, w: number, h: number, amount = 0.05, seed = 1): void {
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

export function plasterTexture(base = "#4d4538", seed = 5): THREE.CanvasTexture {
  const rnd = mulberry32(seed);
  return canvasTexture(
    1024,
    1024,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      // big soft trowel patches
      for (let i = 0; i < 26; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 90 + rnd() * 230;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const light = rnd() > 0.5;
        g.addColorStop(0, light ? "rgba(255,235,205,0.07)" : "rgba(10,8,6,0.11)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // trowel arcs
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        ctx.strokeStyle = rnd() > 0.5 ? "rgba(255,236,206,0.045)" : "rgba(12,9,7,0.07)";
        ctx.beginPath();
        const cx = rnd() * w;
        const cy = rnd() * h;
        const r = 40 + rnd() * 170;
        ctx.arc(cx, cy, r, rnd() * Math.PI, rnd() * Math.PI + 1 + rnd() * 1.4);
        ctx.stroke();
      }
      noise(ctx, w, h, 0.045, seed + 2);
    },
    { repeat: [2, 2] }
  );
}

export function nightWindowTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 768, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#071521");
    sky.addColorStop(0.45, "#102b3b");
    sky.addColorStop(0.72, "#254b58");
    sky.addColorStop(1, "#3f5e5e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // faint clouds
    const rnd = mulberry32(19);
    for (let i = 0; i < 18; i++) {
      const x = rnd() * w;
      const y = 80 + rnd() * 330;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 170 + rnd() * 140);
      g.addColorStop(0, "rgba(170,200,205,0.08)");
      g.addColorStop(1, "rgba(170,200,205,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 300, y - 140, 600, 280);
    }

    // stars
    for (let i = 0; i < 130; i++) {
      const x = rnd() * w;
      const y = rnd() * h * 0.62;
      const a = 0.15 + rnd() * 0.65;
      ctx.fillStyle = `rgba(230,240,235,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, rnd() > 0.88 ? 1.8 : 0.9 + rnd() * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // moon + halo
    const mx = 760;
    const my = 168;
    const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 190);
    halo.addColorStop(0, "rgba(245,238,210,0.75)");
    halo.addColorStop(0.18, "rgba(220,225,200,0.28)");
    halo.addColorStop(1, "rgba(180,200,190,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 210, my - 210, 420, 420);
    ctx.fillStyle = "#f2e9c8";
    ctx.beginPath();
    ctx.arc(mx, my, 46, 0, Math.PI * 2);
    ctx.fill();
    // moon craters
    ctx.fillStyle = "rgba(170,160,125,0.35)";
    ctx.beginPath();
    ctx.arc(mx - 14, my - 8, 10, 0, Math.PI * 2);
    ctx.arc(mx + 16, my + 14, 7, 0, Math.PI * 2);
    ctx.arc(mx + 4, my - 20, 5, 0, Math.PI * 2);
    ctx.fill();

    // distant rooftops
    ctx.fillStyle = "#0b1a22";
    ctx.beginPath();
    ctx.moveTo(0, 610);
    for (let x = 0; x <= w; x += 40) {
      const y = 590 + Math.sin(x * 0.01) * 18 + rnd() * 26;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // foreground rooftop silhouettes + warm windows
    const roofs = [
      [0, 640, 220, 140],
      [210, 670, 150, 110],
      [370, 625, 190, 155],
      [560, 665, 130, 120],
      [700, 610, 200, 170],
      [890, 655, 160, 130],
    ] as const;
    for (const [x, y, rw, rh] of roofs) {
      ctx.fillStyle = "#08151c";
      ctx.fillRect(x, y, rw, rh);
      for (let i = 0; i < 7; i++) {
        if (rnd() > 0.45) {
          ctx.fillStyle = rnd() > 0.45 ? "rgba(244,190,105,0.8)" : "rgba(120,180,175,0.65)";
          ctx.fillRect(x + 16 + rnd() * (rw - 28), y + 18 + rnd() * (rh - 36), 8 + rnd() * 6, 10 + rnd() * 6);
        }
      }
    }
    // antenna + red beacon
    ctx.strokeStyle = "#0a151c";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(505, 625);
    ctx.lineTo(505, 515);
    ctx.moveTo(487, 540);
    ctx.lineTo(523, 540);
    ctx.stroke();
    ctx.fillStyle = "#c24d35";
    ctx.beginPath();
    ctx.arc(505, 510, 5, 0, Math.PI * 2);
    ctx.fill();

    noise(ctx, w, h, 0.035, 32);
  });
}

export function blueprintFallbackTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 1400, (ctx, w, h) => {
    ctx.fillStyle = "#e8dcc2";
    ctx.fillRect(0, 0, w, h);
    // paper flecks / age
    const rnd = mulberry32(23);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = `rgba(110,80,40,${0.02 + rnd() * 0.04})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    // grid
    ctx.strokeStyle = "rgba(40,70,80,0.14)";
    ctx.lineWidth = 1.5;
    for (let x = 40; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 40; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(40,70,80,0.28)";
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // title
    ctx.fillStyle = "#233b3f";
    ctx.font = '700 58px "Noto Serif SC", "STSong", serif';
    ctx.fillText(sc("工房机械臂", "Workshop Robot Arm"), 70, 122);
    ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
    ctx.fillStyle = "#31575a";
    ctx.fillText("ARM-01 / DESKTOP ASSIST / REV. C", 72, 162);

    // schematic arm
    ctx.save();
    ctx.translate(512, 780);
    ctx.strokeStyle = "#1f3c40";
    ctx.fillStyle = "rgba(64,120,112,0.08)";
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    // base
    ctx.beginPath();
    ctx.roundRect(-170, 130, 340, 85, 16);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-100, 80, 200, 55, 12);
    ctx.stroke();
    // shoulder
    ctx.beginPath();
    ctx.arc(0, 78, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // upper arm
    ctx.beginPath();
    ctx.roundRect(-32, -245, 64, 335, 26);
    ctx.fill();
    ctx.stroke();
    // elbow
    ctx.beginPath();
    ctx.arc(0, -250, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // forearm angled
    ctx.save();
    ctx.translate(0, -250);
    ctx.rotate(-0.88);
    ctx.beginPath();
    ctx.roundRect(-24, -300, 48, 320, 22);
    ctx.fill();
    ctx.stroke();
    // wrist + gripper
    ctx.beginPath();
    ctx.arc(0, -300, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-28, -330);
    ctx.lineTo(-42, -392);
    ctx.lineTo(-20, -408);
    ctx.moveTo(28, -330);
    ctx.lineTo(42, -392);
    ctx.lineTo(20, -408);
    ctx.stroke();
    ctx.restore();
    // dimension arrows
    ctx.strokeStyle = "#b85a2a";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(-250, 215);
    ctx.lineTo(-250, -300);
    ctx.moveTo(-260, 215);
    ctx.lineTo(-240, 215);
    ctx.moveTo(-260, -300);
    ctx.lineTo(-240, -300);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#b85a2a";
    ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
    ctx.save();
    ctx.translate(-272, -50);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("520 mm", 0, 0);
    ctx.restore();
    // callouts
    ctx.fillStyle = "#31575a";
    ctx.font = '500 21px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("SERVO × 4", 210, 120);
    ctx.fillText("R = 0.34 m", 210, 155);
    ctx.beginPath();
    ctx.moveTo(160, 80);
    ctx.lineTo(250, 104);
    ctx.strokeStyle = "#31575a";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // title block
    ctx.strokeStyle = "#233b3f";
    ctx.lineWidth = 3;
    ctx.strokeRect(70, 1200, w - 140, 135);
    ctx.beginPath();
    ctx.moveTo(70, 1258);
    ctx.lineTo(w - 70, 1258);
    ctx.moveTo(520, 1200);
    ctx.lineTo(520, 1335);
    ctx.stroke();
    ctx.fillStyle = "#233b3f";
    ctx.font = '600 24px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(sc("PROJECT: DIY 机器人工房", "PROJECT: DIY Robot Workshop"), 90, 1242);
    ctx.fillText(sc("DRAWN BY: 工房里的晚上", "DRAWN BY: A night in the workshop"), 90, 1292);
    ctx.fillText("DATE: 2026.12", 90, 1324);
    ctx.fillText("SCALE 1:2", 545, 1242);
    ctx.fillText("SHEET 01 / 01", 545, 1292);
    ctx.fillText(sc("MATERIAL: PLA + 铝 + 黄铜", "MATERIAL: PLA + aluminium + brass"), 545, 1324);

    noise(ctx, w, h, 0.03, 8);
  });
}

export function blueprintMaterial(onReady?: (tex: THREE.Texture) => void): THREE.MeshBasicMaterial {
  const fallback = blueprintFallbackTexture();
  // Unlit so the technical drawing stays legible under the warm lamp instead of
  // blowing out to a white sheet. Tinted down to aged paper.
  const material = new THREE.MeshBasicMaterial({
    map: fallback,
    color: 0xc8bca6,
    toneMapped: true,
  });
  // Swap in the Sculta-generated SVG blueprint when available.
  const loader = new THREE.TextureLoader();
  const url = new URL("assets/img/blueprint-arm.svg", document.baseURI).href;
  loader.load(
    url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      material.map = tex;
      material.needsUpdate = true;
      onReady?.(tex);
    },
    undefined,
    () => {
      /* keep the fallback drawing */
    }
  );
  return material;
}

export function stickyNoteTexture(text: string, bg = "#f0e2a8", seed = 1): THREE.CanvasTexture {
  return canvasTexture(
    512,
    384,
    (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const rnd = mulberry32(seed);
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = `rgba(80,55,25,${0.02 + rnd() * 0.035})`;
        ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
      }
      // torn top strip shadow
      const g = ctx.createLinearGradient(0, 0, 0, 34);
      g.addColorStop(0, "rgba(60,40,15,0.18)");
      g.addColorStop(1, "rgba(60,40,15,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = "#2c241b";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = '500 46px "LXGW WenKai", "KaiTi", "STKaiti", cursive';
      const lines = text.split("\n");
      let y = 68;
      for (const line of lines) {
        ctx.fillText(line, 44, y, w - 88);
        y += 68;
      }
      // underline squiggle
      ctx.strokeStyle = "rgba(179,58,42,0.6)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(46, y + 2);
      ctx.bezierCurveTo(160, y - 10, 280, y + 14, w - 70, y - 2);
      ctx.stroke();
    },
    { srgb: true }
  );
}

/** Monitor screen: the workshop's own project archive UI. */
export function screenTexture(): THREE.CanvasTexture {
  return canvasTexture(1280, 760, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#1b1611");
    bg.addColorStop(1, "#0e0c0a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // warm ambient wash top right
    const wash = ctx.createRadialGradient(w * 0.86, h * 0.08, 10, w * 0.86, h * 0.08, 500);
    wash.addColorStop(0, "rgba(216,97,42,0.25)");
    wash.addColorStop(1, "rgba(216,97,42,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);

    // top bar
    ctx.fillStyle = "rgba(241,231,213,0.1)";
    ctx.fillRect(48, 54, w - 96, 2);
    ctx.fillStyle = "#f1e7d5";
    ctx.font = '700 28px "Noto Serif SC", "STSong", serif';
    ctx.fillText(sc("DIY 机器人工房", "DIY Robot Workshop"), 58, 44);
    ctx.fillStyle = "#9c8c75";
    ctx.font = '500 17px "IBM Plex Mono", Consolas, monospace';
    ctx.textAlign = "right";
    ctx.fillText("WORKSHOP ARCHIVE / 2026", w - 58, 42);
    ctx.textAlign = "left";

    // primary header
    ctx.fillStyle = "#f1e7d5";
    ctx.font = '700 84px "Noto Serif SC", "STSong", serif';
    ctx.fillText(sc("工房档案", "Workshop Archive"), 58, 172);
    ctx.fillStyle = "#d8612a";
    ctx.font = '600 21px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("PROJECT ARCHIVE", 62, 210);
    ctx.fillStyle = "#8f806b";
    ctx.font = '400 22px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(sc("做完的、正在折腾的，都记在这里。", "Finished builds and works in progress, all filed here."), 58, 262);

    // left list — follows the projects editable in the admin (first four fit the screen).
    const projects = siteContent.projects ?? [];
    const rows = projects.slice(0, 4).map((project) => ({
      no: project.index,
      title: project.title,
      tag: project.category,
      status: project.status,
    }));
    const selected = projects.find((project) => project.featured) ?? projects[0] ?? null;
    const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);
    rows.forEach((r, i) => {
      const y = 330 + i * 94;
      const active = i === 0;
      if (active) {
        ctx.fillStyle = "rgba(241,231,213,0.09)";
        ctx.fillRect(48, y - 46, 560, 80);
        ctx.fillStyle = "#d8612a";
        ctx.fillRect(48, y - 46, 5, 80);
      }
      ctx.fillStyle = active ? "#f2b15f" : "#8e7f69";
      ctx.font = '600 19px "IBM Plex Mono", Consolas, monospace';
      ctx.fillText(r.no, 72, y - 4);
      ctx.fillStyle = active ? "#f1e7d5" : "#b8a88f";
      ctx.font = `${active ? 700 : 500} 34px "Noto Serif SC", "STSong", serif`;
      ctx.fillText(clip(r.title, 13), 128, y);
      ctx.fillStyle = "#8f806b";
      ctx.font = '400 21px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(clip(r.tag + " · " + r.status, 26), 130, y + 27);
    });

    // right detail card
    ctx.strokeStyle = "rgba(241,231,213,0.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(680, 300, 540, 350);
    ctx.fillStyle = "rgba(241,231,213,0.03)";
    ctx.fillRect(680, 300, 540, 350);

    ctx.fillStyle = "#8f806b";
    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(`SELECTED / ${selected?.index || "001"}`, 708, 340);
    ctx.fillStyle = "#f1e7d5";
    ctx.font = '700 46px "Noto Serif SC", "STSong", serif';
    ctx.fillText(clip(selected?.title || sc("乒乓球发球机", "Ping-pong Launcher"), 10), 708, 398);
    ctx.fillStyle = "#b8a88f";
    ctx.font = '400 24px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    const summary = selected?.summary || sc("支持上旋、下旋、直球三种球路。", "Topspin, backspin and flat serves.");
    ctx.fillText(clip(summary, 19), 708, 440);
    const tags = (selected?.tags ?? []).join(" · ");
    ctx.font = '400 22px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    if (tags) ctx.fillText(clip(tags, 26), 708, 474);

    // small line-art launcher (new drawing, not the old image)
    ctx.save();
    ctx.translate(1060, 552);
    ctx.strokeStyle = "#f2b15f";
    ctx.lineWidth = 3;
    ctx.fillStyle = "rgba(242,177,95,0.1)";
    ctx.beginPath();
    ctx.roundRect(-80, 8, 160, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-42, 8, 28, 0, Math.PI * 2);
    ctx.arc(42, 8, 28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(242,177,95,0.14)";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-20, -25);
    ctx.lineTo(-40, -92);
    ctx.lineTo(40, -92);
    ctx.lineTo(20, -25);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-68, 46, 136, 20, 6);
    ctx.stroke();
    ctx.fillStyle = "#3f8b82";
    ctx.beginPath();
    ctx.arc(86, 74, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // tags
    ctx.fillStyle = "#d8612a";
    ctx.font = '500 17px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(sc("STM32 / 舵机云台 / 3D 打印", "STM32 / servo gimbal / 3D printed"), 708, 596);

    // footer hint
    ctx.fillStyle = "rgba(241,231,213,0.12)";
    ctx.fillRect(48, 690, w - 96, 2);
    ctx.fillStyle = "#8f806b";
    ctx.font = '400 19px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(sc("工房 001 · 灯还亮着", "Workshop 001 · lights still on"), 58, 724);
    ctx.textAlign = "right";
    ctx.fillText(sc("点击工房里的物件，随便看看 →", "Click anything in the room →"), w - 58, 724);
    ctx.textAlign = "left";

    // scanlines
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  });
}

export function signTexture(): THREE.CanvasTexture {
  return canvasTexture(
    1024,
    200,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#f1e7d5";
      ctx.font = '700 68px "Noto Serif SC", "STSong", serif';
      ctx.textBaseline = "middle";
      ctx.fillText("BUILD", 26, h / 2 - 2);
      ctx.fillStyle = "#d8612a";
      ctx.fillText("·", 236, h / 2 - 10);
      ctx.fillStyle = "#f1e7d5";
      ctx.fillText("CODE", 264, h / 2 - 2);
      ctx.fillStyle = "#d8612a";
      ctx.fillText("·", 466, h / 2 - 10);
      ctx.fillStyle = "#f1e7d5";
      ctx.fillText("SHARE", 494, h / 2 - 2);
      // seal — Chinese workshop mark in zh, English DIY mark in en
      ctx.fillStyle = "#b33a2a";
      ctx.fillRect(898, 44, 100, 100);
      ctx.fillStyle = "#f1e7d5";
      ctx.font = '700 36px "Noto Serif SC", "STSong", serif';
      ctx.textAlign = "center";
      // NOTE: textBaseline is still "middle" from the wordmark above; centre the
      // glyphs around the seal's middle (seal spans y 44..144, centre 94).
      ctx.textBaseline = "middle";
      if (isEn) {
        ctx.font = '700 38px "Noto Serif SC", "STSong", serif';
        ctx.fillText("DIY", 948, 95);
      } else {
        ctx.fillText("工", 948, 75);
        ctx.fillText("房", 948, 113);
      }
      ctx.textAlign = "left";
    },
    { srgb: true }
  );
}

export function clockFaceTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#e8dcc3";
    ctx.beginPath();
    ctx.arc(cx, cy, 238, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2c241b";
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.fillStyle = "#3a2f24";
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const r0 = i % 5 === 0 ? 180 : 202;
      const r1 = 214;
      ctx.strokeStyle = i % 5 === 0 ? "#2c241b" : "#7f6f59";
      ctx.lineWidth = i % 5 === 0 ? 9 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.fillStyle = "#2c241b";
    ctx.font = '700 44px "Noto Serif SC", "STSong", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("12", cx, cy - 138);
    ctx.fillText("3", cx + 142, cy + 2);
    ctx.fillText("6", cx, cy + 144);
    ctx.fillText("9", cx - 142, cy + 2);
    // Hands are real 3D meshes in room.ts and follow the visitor's local clock.
    ctx.fillStyle = "#7f6f59";
    ctx.font = '500 19px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("WORKSHOP TIME", cx, cy + 186);
  });
}

export function wallNoteTexture(text: string, bg = "#efe3cd", seed = 1, fg = "#2c241b"): THREE.CanvasTexture {
  return canvasTexture(
    512,
    340,
    (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const rnd = mulberry32(seed);
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = `rgba(90,60,30,${0.02 + rnd() * 0.035})`;
        ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
      }
      ctx.fillStyle = fg;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = '600 34px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(text.split("\n")[0], 36, 42);
      ctx.fillStyle = fg;
      ctx.font = '400 30px "LXGW WenKai", "KaiTi", "STKaiti", cursive';
      let y = 108;
      for (const line of text.split("\n").slice(1)) {
        ctx.fillText(line, 36, y, w - 72);
        y += 50;
      }
      // tape strip at top
      ctx.fillStyle = "rgba(222,205,166,0.85)";
      ctx.save();
      ctx.translate(w / 2, 2);
      ctx.rotate(-0.02);
      ctx.fillRect(-82, -16, 164, 42);
      ctx.restore();
    },
    { srgb: true }
  );
}
