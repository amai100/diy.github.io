/**
 * The cutaway workshop shell: plinth, floor, plaster walls, night window,
 * string lights, wall notes and the blueprint poster.
 */
import * as THREE from "three";
import { ROOM, WINDOW, ANCHORS } from "./layout";
import { sc } from "./locale";
import { PALETTE } from "./palette";
import {
  box,
  rbox,
  cyl,
  plane,
  cable,
  group,
  standard,
  matte,
  metal,
  glow,
  woodMaterial,
  woodTexture,
  canvasTexture,
  labelTexture,
  labelMesh,
  bulb,
  contactShadow,
  mulberry32,
  torus,
} from "./kit";
import {
  plasterTexture,
  nightWindowTexture,
  blueprintMaterial,
  signTexture,
  clockFaceTexture,
  stickyNoteTexture,
} from "./textures";

export interface RoomBuild {
  group: THREE.Group;
  update: (time: number) => void;
}

export function createRoom(): RoomBuild {
  const root = new THREE.Group();
  root.name = "room";

  // --- Studio backdrop + ground ------------------------------------------------
  const backdropTex = canvasTexture(1024, 768, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.56, h * 0.5, 20, w * 0.56, h * 0.5, w * 0.72);
    g.addColorStop(0, "#33271d");
    g.addColorStop(0.42, "#1c1611");
    g.addColorStop(1, "#090807");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rnd = mulberry32(3);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = `rgba(255,225,190,${rnd() * 0.02})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  });
  const backdrop = plane(46, 34, new THREE.MeshBasicMaterial({ map: backdropTex, fog: false }), {
    position: [0, 7, -13],
    name: "backdrop",
  });
  backdrop.castShadow = false;
  backdrop.receiveShadow = false;
  root.add(backdrop);

  const groundMat = standard(0x100d0a, { roughness: 0.86, metalness: 0.02 });
  const ground = plane(60, 60, groundMat, { position: [0, -0.4, 0], rotation: [-Math.PI / 2, 0, 0], name: "studio-ground" });
  ground.receiveShadow = true;
  root.add(ground);

  // --- Plinth / diorama base ---------------------------------------------------
  const plinthMat = woodMaterial("walnut", { repeat: [2.2, 1], seed: 4, roughness: 0.58 });
  const plinth = rbox(12.15, 0.36, 8.5, 0.035, plinthMat, { position: [0, -0.18, 0], name: "plinth" });
  root.add(plinth);

  // brass inlay
  const inlayMat = metal(PALETTE.brass, 0.3, 0.9);
  root.add(box(12.18, 0.018, 8.53, inlayMat, { position: [0, -0.045, 0], name: "plinth-inlay" }));
  root.add(box(12.1, 0.024, 8.45, metal(PALETTE.brassDark, 0.42, 0.85), { position: [0, -0.355, 0] }));

  // plaque
  const plaqueTex = labelTexture(sc("DIY 机器人工房   /   ROBOT WORKSHOP   ·   WORKSHOP 001", "DIY ROBOT WORKSHOP   ·   WORKSHOP 001"), {
    width: 1024,
    height: 96,
    bg: "#b58b4f",
    fg: "#1b1510",
    font: "serif",
    fontSize: 36,
    weight: 700,
    border: true,
    rule: "rgba(27,21,16,0.45)",
  });
  const plaque = plane(
    2.9,
    0.27,
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.42, metalness: 0.55 }),
    { position: [0, -0.205, 4.262], name: "plinth-plaque" }
  );
  root.add(plaque);
  // plaque pins
  for (const px of [-1.37, 1.37]) {
    root.add(cyl(0.018, 0.018, 0.012, inlayMat, { position: [px, -0.205, 4.268], rotation: [Math.PI / 2, 0, 0] }));
  }

  // --- Floor -------------------------------------------------------------------
  const floorMat = woodMaterial("oak", { planks: 9, repeat: [2.5, 2], seed: 31, roughness: 0.7 });
  const floor = plane(ROOM.right - ROOM.left, ROOM.front - ROOM.back, floorMat, {
    position: [0, 0.012, 0],
    rotation: [-Math.PI / 2, 0, 0],
    name: "floor",
  });
  floor.receiveShadow = true;
  root.add(floor);

  // floor edge trim (so the floor reads as a model base)
  const trimMat = woodMaterial("walnut", { seed: 9, roughness: 0.5 });
  root.add(box(11.26, 0.055, 0.09, trimMat, { position: [0, 0.025, 3.77] }));
  root.add(box(0.09, 0.055, 7.62, trimMat, { position: [5.57, 0.025, 0] }));

  // rug
  const rugTex = canvasTexture(
    1024,
    768,
    (ctx, w, h) => {
      // imported helper inline would cycle; draw using rugCanvas from kit? Keep simple woven rug.
      ctx.fillStyle = "#6d3c2f";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#7f4837";
      ctx.fillRect(0, 0, w, 70);
      ctx.fillRect(0, h - 70, w, 70);
      ctx.fillStyle = "#c69b60";
      ctx.fillRect(0, 70, w, 26);
      ctx.fillRect(0, h - 96, w, 26);
      ctx.fillStyle = "#254f4b";
      ctx.fillRect(0, 96, w, 10);
      ctx.fillRect(0, h - 106, w, 10);
      ctx.fillStyle = "#57332c";
      ctx.fillRect(0, 106, w, h - 212);
      // kilim diamonds
      for (let i = 0; i < 9; i++) {
        const cx = 64 + i * 112;
        const cy = h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = "#d9b178";
        ctx.lineWidth = 8;
        ctx.strokeRect(-36, -36, 72, 72);
        ctx.strokeStyle = "#2c5d57";
        ctx.lineWidth = 5;
        ctx.strokeRect(-21, -21, 42, 42);
        ctx.restore();
      }
      // weave + wear
      const rnd = mulberry32(17);
      for (let i = 0; i < 14000; i++) {
        ctx.fillStyle = rnd() > 0.5 ? "rgba(255,230,190,0.055)" : "rgba(16,10,7,0.075)";
        ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
      }
      for (let x = 0; x < w; x += 6) {
        ctx.fillStyle = "rgba(0,0,0,0.07)";
        ctx.fillRect(x, 0, 1, h);
      }
    },
    { srgb: true }
  );
  const rug = plane(
    5.2,
    3.4,
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.98, metalness: 0 }),
    { position: [-0.35, 0.028, 0.85], rotation: [-Math.PI / 2, 0, 0.015], name: "rug" }
  );
  rug.receiveShadow = true;
  root.add(rug);
  // rug fringe (thin paper strips at the short ends)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const f = box(0.035, 0.012, 0.14, matte(0xd8c7a9, 0.95), {
        position: [-0.35 + side * 2.62, 0.026, 0.85 - 1.55 + i * 0.145],
        rotation: [0, (Math.random() - 0.5) * 0.15, 0],
        cast: false,
      });
      root.add(f);
    }
  }

  // --- Walls -------------------------------------------------------------------
  const wallMat = standard(0xffffff, { map: plasterTexture("#4d4538", 5), roughness: 0.94, metalness: 0 });
  const wallMatL = standard(0xffffff, { map: plasterTexture("#484135", 8), roughness: 0.95, metalness: 0 });
  // Fully matte: the thin rail top was catching grazing point-light speculars
  // and breaking into bright dashes (bloom made them look like light leaks).
  const wainscotMat = woodMaterial("walnut", { seed: 15, roughness: 1.0, repeat: [2, 1] });
  const capMat = woodMaterial("walnut", { seed: 22, roughness: 1.0 });
  const steelTrim = metal(0x262321, 0.42, 0.82);

  const wallH = ROOM.wallTop;
  const wallT = ROOM.wallThickness;
  const backZ = ROOM.back - wallT / 2; // -3.94
  const leftX = ROOM.left - wallT / 2; // -5.74

  // Back wall segments around the window opening
  const wx0 = WINDOW.x0;
  const wx1 = WINDOW.x1;
  const wy0 = WINDOW.y0;
  const wy1 = WINDOW.y1;
  // Segments overlap at every seam (and the under/above pieces sit 5 mm back)
  // so no light can slip through hairline cracks between the four panels.
  const backSegs: Array<[number, number, number, number, number]> = [
    [ROOM.left - wallT, wx0 + 0.02, 0, wallH, 0], // left of window (overlaps left wall corner)
    [wx1 - 0.02, ROOM.right + wallT, 0, wallH, 0], // right of window (runs under the end cap)
    [wx0 - 0.02, wx1 + 0.02, 0, wy0, -0.005], // under window
    [wx0 - 0.02, wx1 + 0.02, wy1, wallH, -0.005], // above window
  ];
  for (const [x0, x1, y0, y1, dz] of backSegs) {
    const w = x1 - x0;
    const hh = y1 - y0;
    const m = box(w, hh, wallT, wallMat, {
      position: [(x0 + x1) / 2, (y0 + y1) / 2, backZ + dz],
      name: "back-wall",
    });
    m.receiveShadow = true;
    m.castShadow = true;
    root.add(m);
  }
  // Left wall
  // Extend the left wall back to the outer face of the back wall so the
  // interior corner is fully closed instead of relying on two zero-gap edges.
  const leftWall = box(wallT, wallH, 7.6 + wallT, wallMatL, {
    position: [leftX, wallH / 2, -wallT / 2],
    name: "left-wall",
  });
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  root.add(leftWall);

  // Wainscot + rails (back and left)
  const wainH = 1.04;
  // Wainscot + rails are embedded 1.5–3.5 cm INTO the plaster (not just
  // floating millimetres in front of it): the old gap between rail back and
  // wall let light/sparkle show as a broken bright line along the rail top.
  const backWains = box(ROOM.right - ROOM.left, wainH, 0.05, wainscotMat, {
    position: [0, wainH / 2, ROOM.back + 0.01],
    name: "wainscot-back",
  });
  backWains.receiveShadow = true;
  root.add(backWains);
  root.add(box(ROOM.right - ROOM.left, 0.055, 0.11, capMat, { position: [0, wainH + 0.02, ROOM.back + 0.02] }));
  root.add(box(ROOM.right - ROOM.left, 0.13, 0.11, capMat, { position: [0, 0.065, ROOM.back + 0.02] }));
  // dark shadow-gap reveal hiding the wall / cap-rail intersection line
  root.add(box(ROOM.right - ROOM.left, 0.02, 0.03, matte(0x1c1610, 0.98), { position: [0, wainH + 0.048, ROOM.back + 0.012], cast: false }));

  const leftWains = box(0.05, wainH, 7.6, wainscotMat, {
    position: [ROOM.left + 0.01, wainH / 2, 0],
    name: "wainscot-left",
  });
  leftWains.receiveShadow = true;
  root.add(leftWains);
  root.add(box(0.11, 0.055, 7.6, capMat, { position: [ROOM.left + 0.02, wainH + 0.02, 0] }));
  root.add(box(0.11, 0.13, 7.6, capMat, { position: [ROOM.left + 0.02, 0.065, 0] }));
  root.add(box(0.03, 0.02, 7.6, matte(0x1c1610, 0.98), { position: [ROOM.left + 0.012, wainH + 0.048, 0], cast: false }));

  // Cutaway caps: walnut tops + front/right edges
  // Caps overlap the plaster by ~10 mm at the top and ~45 mm at the open edges
  // (previously they only touched, leaving a bright hairline when rotating).
  root.add(box(11.6, 0.11, 0.36, capMat, { position: [0, wallH + 0.045, backZ], name: "back-wall-cap" }));
  root.add(box(0.36, 0.11, 7.95, capMat, { position: [leftX, wallH + 0.045, 0], name: "left-wall-cap" }));
  root.add(box(0.36, wallH, 0.09, capMat, { position: [leftX, wallH / 2, 3.8], name: "left-wall-front-cap" }));
  root.add(box(0.09, wallH, 0.36, capMat, { position: [5.6, wallH / 2, backZ], name: "back-wall-end-cap" }));
  // Thin reveal under the cutaway caps. It used to be polished brass and
  // caught grazing light as a bright white sliver along the top seam; now it
  // is a matte dark bronze strip recessed behind the cap face (shadow line).
  const revealMat = standard(0x4a3a28, { roughness: 0.94, metalness: 0.08 });
  root.add(box(11.62, 0.014, 0.34, revealMat, { position: [0, wallH - 0.02, backZ], cast: false }));
  root.add(box(0.34, 0.014, 7.97, revealMat, { position: [leftX, wallH - 0.02, 0], cast: false }));
  // One tall, single-plane crown board covers the wall / cap / reveal junction
  // (bottom 3.95 → top 4.32, above the cap). The old extra frieze + short
  // crown created near-coplanar stepped faces that z-fought/flickered on
  // rotation; one continuous front face has no seam and no step.
  root.add(box(11.5, 0.37, 0.065, capMat, { position: [0, 4.135, ROOM.back + 0.0175], name: "back-wall-crown" }));
  root.add(box(0.065, 0.37, 7.9, capMat, { position: [ROOM.left + 0.0325, 4.135, 0], name: "left-wall-crown" }));
  // Unlit dark cap over the crown's top face: from the high orbit view the lit
  // wood top edge read as a glowing/flickering "light leak" seam.
  const crownTopMat = standard(0x120f0c, { roughness: 1, metalness: 0 });
  root.add(box(11.52, 0.022, 0.085, crownTopMat, { position: [0, 4.33, ROOM.back + 0.0125], cast: false, receive: false, name: "back-wall-crown-top" }));
  root.add(box(0.085, 0.022, 7.92, crownTopMat, { position: [ROOM.left + 0.0425, 4.33, 0], cast: false, receive: false, name: "left-wall-crown-top" }));

  // --- Window ------------------------------------------------------------------
  const winGroup = new THREE.Group();
  winGroup.name = "window";
  root.add(winGroup);

  // Night view: outside face, slightly behind the wall opening
  const night = plane(2.9, 2.45, new THREE.MeshBasicMaterial({ map: nightWindowTexture(), fog: false, toneMapped: false }), {
    position: [(wx0 + wx1) / 2, (wy0 + wy1) / 2, ROOM.back - wallT - 0.02],
    name: "night-view",
  });
  winGroup.add(night);

  // window frame
  const frameMat = woodMaterial("walnut", { seed: 41, roughness: 0.5 });
  // Frame pieces straddle the wall opening instead of sharing a face with the
  // wall cut: the old layout had the frame's inner face exactly on the wall's
  // cut plane (x = wx0 / wx1, y = wy0 / wy1), which z-fought and shimmered as a
  // vertical strip beside the curtain.
  const fT = 0.12;
  const frameDepth = 0.16;
  const frameZ = ROOM.back + 0.04;
  const midX = (wx0 + wx1) / 2;
  const midY = (wy0 + wy1) / 2;
  winGroup.add(box(fT, wy1 - wy0 + 0.24, frameDepth, frameMat, { position: [wx0, midY, frameZ], name: "window-frame-left" }));
  winGroup.add(box(fT, wy1 - wy0 + 0.24, frameDepth, frameMat, { position: [wx1, midY, frameZ], name: "window-frame-right" }));
  winGroup.add(box(wx1 - wx0 - fT, fT, frameDepth, frameMat, { position: [midX, wy1 + fT / 2, frameZ], name: "window-frame-top" }));
  winGroup.add(box(wx1 - wx0 - fT, fT, frameDepth, frameMat, { position: [midX, wy0 - fT / 2, frameZ], name: "window-frame-bottom" }));

  // mullions
  const mullMat = metal(0x23211f, 0.8, 0.45); // matte: avoids bright specular streaks on rotation
  // Vertical mullions run 4 cm INTO the top/bottom frames (hidden inside their
  // volume): previously their top/bottom faces were exactly coplanar with the
  // frame's inner faces at y=wy1/wy0 and shimmered as z-fighting on movement.
  const mullH = wy1 - wy0 + 0.08;
  winGroup.add(box(0.05, mullH, 0.07, mullMat, { position: [(wx0 + wx1) / 2, (wy0 + wy1) / 2, ROOM.back + 0.02] }));
  winGroup.add(box(wx1 - wx0, 0.05, 0.07, mullMat, { position: [(wx0 + wx1) / 2, wy0 + (wy1 - wy0) * 0.56, ROOM.back + 0.02] }));
  const mull2x = wx0 + (wx1 - wx0) * 0.28;
  const mull2x2 = wx0 + (wx1 - wx0) * 0.74;
  winGroup.add(box(0.035, mullH, 0.06, mullMat, { position: [mull2x, (wy0 + wy1) / 2, ROOM.back + 0.02] }));
  winGroup.add(box(0.035, mullH, 0.06, mullMat, { position: [mull2x2, (wy0 + wy1) / 2, ROOM.back + 0.02] }));

  // (No glass sheet: the old clearcoat plane caught the window fill light as
  // bright shimmering bands along the bottom pane when rotating the view.)

  // sill
  winGroup.add(
    rbox(wx1 - wx0 + 0.36, 0.075, 0.34, 0.015, frameMat, {
      position: [(wx0 + wx1) / 2, wy0 - 0.08, ROOM.back + 0.15],
      name: "window-sill",
    })
  );
  // brackets
  for (const bx of [wx0 + 0.1, wx1 - 0.1]) {
    winGroup.add(box(0.06, 0.14, 0.26, steelTrim, { position: [bx, wy0 - 0.18, ROOM.back + 0.12] }));
  }

  // linen curtain bunched on the left
  const curtainMat = standard(0xb89b70, { roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const curtainGeo = new THREE.PlaneGeometry(0.62, 1.84, 18, 6);
  {
    const pos = curtainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x + 0.31) / 0.62;
      const v = (y + 0.92) / 1.84;
      pos.setZ(i, Math.sin(u * Math.PI * 5.5) * 0.032 + Math.sin(v * 6) * 0.01);
    }
    curtainGeo.computeVertexNormals();
  }
  const curtain = new THREE.Mesh(curtainGeo, curtainMat);
  curtain.name = "curtain";
  curtain.position.set(wx0 - 0.16, (wy0 + wy1) / 2 + 0.02, ROOM.back + 0.205);
  curtain.castShadow = true;
  curtain.receiveShadow = true;
  winGroup.add(curtain);
  // curtain rod
  winGroup.add(cyl(0.018, 0.018, 2.7, metal(PALETTE.brass, 0.35, 0.85), { position: [(wx0 + wx1) / 2, wy1 + 0.17, ROOM.back + 0.2], rotation: [0, 0, Math.PI / 2] }));

  // sill plant + tiny robot + jar
  const potMat = matte(0xa65a3b, 0.8);
  // Sill top is at wy0 - 0.08 + 0.0375 = wy0 - 0.0425; everything below sits on it.
  winGroup.add(cyl(0.085, 0.065, 0.14, potMat, { position: [wx0 + 0.28, wy0 + 0.0275, ROOM.back + 0.2] }));
  winGroup.add(cyl(0.075, 0.085, 0.03, standard(0x3a2a1f, { roughness: 0.8 }), { position: [wx0 + 0.28, wy0 + 0.0925, ROOM.back + 0.2] }));
  const leafMat = standard(PALETTE.leaf, { roughness: 0.7 });
  const leafMat2 = standard(0x657f44, { roughness: 0.72 });
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), i % 2 ? leafMat : leafMat2);
    leaf.scale.set(0.32, 1.25, 0.28);
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(wx0 + 0.28 + Math.cos(a) * 0.055, wy0 + 0.1675 + (i % 3) * 0.025, ROOM.back + 0.2 + Math.sin(a) * 0.05);
    leaf.rotation.z = Math.cos(a) * 0.6;
    leaf.castShadow = true;
    winGroup.add(leaf);
  }
  // jar with pens
  winGroup.add(cyl(0.055, 0.055, 0.14, standard(0x3d5a56, { roughness: 0.25, metalness: 0.1 }), { position: [wx1 - 0.32, wy0 + 0.0325, ROOM.back + 0.2] }));
  for (let i = 0; i < 4; i++) {
    winGroup.add(cyl(0.007, 0.007, 0.22, matte(i % 2 ? 0xd8612a : 0xe6d6b8, 0.7), { position: [wx1 - 0.34 + i * 0.015, wy0 + 0.1175, ROOM.back + 0.2 + (i % 2) * 0.02], rotation: [0.08 * i, 0, 0.1 * (i - 1.5)] }));
  }
  // tiny robot toy on sill
  const toy = new THREE.Group();
  toy.position.set(wx1 - 0.55, wy0 - 0.0975, ROOM.back + 0.22);
  const toyBody = rbox(0.13, 0.11, 0.1, 0.02, standard(0xd8612a, { roughness: 0.5 }), { position: [0, 0.11, 0] });
  const toyHead = rbox(0.12, 0.08, 0.09, 0.02, standard(0xe9dcc4, { roughness: 0.5 }), { position: [0, 0.22, 0] });
  const toyEyeMat = glow(0x7be0d2, 1.4);
  const eyeL = cyl(0.014, 0.014, 0.01, toyEyeMat, { position: [-0.028, 0.23, 0.047], rotation: [Math.PI / 2, 0, 0], cast: false });
  const eyeR = cyl(0.014, 0.014, 0.01, toyEyeMat, { position: [0.028, 0.23, 0.047], rotation: [Math.PI / 2, 0, 0], cast: false });
  const antenna = cyl(0.006, 0.006, 0.08, metal(PALETTE.brass, 0.3, 0.9), { position: [0.03, 0.3, 0] });
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 10), glow(0xd8612a, 1.6));
  antTip.position.set(0.03, 0.345, 0);
  toy.add(toyBody, toyHead, eyeL, eyeR, antenna, antTip);
  winGroup.add(toy);

  // --- String lights along the top of the back wall ----------------------------
  const lightGroup = new THREE.Group();
  lightGroup.name = "string-lights";
  root.add(lightGroup);
  const wireMat = matte(0x1c1815, 0.9);
  const swagPoints: [number, number, number][] = [
    [-5.35, 3.98, -3.69],
    [-4.55, 3.83, -3.65],
    [-3.6, 3.9, -3.64],
    [-2.6, 3.76, -3.65],
    [-1.65, 3.9, -3.64],
    [-0.65, 3.77, -3.65],
    [0.35, 3.92, -3.64],
    [1.3, 3.79, -3.65],
    [2.2, 3.9, -3.66],
    [2.72, 3.86, -3.7],
  ];
  const wire = cable(swagPoints, 0.0075, wireMat, { name: "string-wire" });
  wire.castShadow = false;
  lightGroup.add(wire);
  const flicker: Array<{ mat: THREE.SpriteMaterial; base: number; phase: number }> = [];
  const bulbPositions: Array<[number, number, number]> = [
    [-4.55, 3.79, -3.6],
    [-3.6, 3.86, -3.59],
    [-2.6, 3.72, -3.6],
    [-1.65, 3.86, -3.59],
    [-0.65, 3.73, -3.6],
    [0.35, 3.88, -3.59],
    [1.3, 3.75, -3.6],
    [2.2, 3.86, -3.61],
  ];
  bulbPositions.forEach(([x, y, z], i) => {
    const b = bulb(0.034, i === 3 ? 0xffd18e : 0xffc477, i === 3 ? 2.9 : 1.9);
    b.position.set(x, y - 0.07, z);
    (b.children[0] as THREE.Mesh).castShadow = false;
    const sprite = b.children[1] as THREE.Sprite;
    const sm = sprite.material as THREE.SpriteMaterial;
    flicker.push({ mat: sm, base: sm.opacity, phase: i * 1.7 });
    lightGroup.add(b);
    // little socket
    lightGroup.add(cyl(0.015, 0.022, 0.045, matte(0x2a231d, 0.8), { position: [x, y - 0.02, z], cast: false }));
  });

  // --- Signs / notes / clock / blueprint ---------------------------------------
  // wooden sign board "BUILD · CODE · SHARE"
  const signBoardMat = woodMaterial("walnut", { seed: 52, roughness: 0.55 });
  const signGroup = new THREE.Group();
  signGroup.position.set(-0.12, 3.56, ROOM.back + 0.07);
  const signBoard = rbox(2.65, 0.43, 0.055, 0.012, signBoardMat, { position: [0, 0, 0] });
  signBoard.castShadow = true;
  signGroup.add(signBoard);
  const signTex = signTexture();
  const signFace = plane(2.5, 0.49, new THREE.MeshBasicMaterial({ map: signTex, transparent: true, toneMapped: true }), {
    position: [0, 0.005, 0.032],
  });
  signGroup.add(signFace);
  // nails
  for (const nx of [-1.24, 1.24]) signGroup.add(sphereNail(nx, 0.17));
  root.add(signGroup);

  // blueprint poster (left of the desk, above the lamp arm)
  const bpMat = blueprintMaterial();
  const bp = plane(0.86, 1.16, bpMat, {
    position: [-4.52, 3.0, ROOM.back + 0.045],
    rotation: [0, 0, -0.018],
    name: "blueprint-poster",
  });
  bp.receiveShadow = true;
  root.add(bp);
  // poster pins / tape
  for (const [px, py] of [
    [-4.93, 3.55],
    [-4.11, 3.55],
    [-4.93, 2.45],
    [-4.11, 2.45],
  ] as const) {
    root.add(cyl(0.024, 0.024, 0.02, metal(PALETTE.brass, 0.32, 0.9), { position: [px, py, ROOM.back + 0.062], rotation: [Math.PI / 2, 0, 0] }));
  }
  // small task light over the blueprint? a thin brass picture light
  const picLight = new THREE.Group();
  picLight.position.set(-4.52, 3.68, ROOM.back + 0.13);
  picLight.add(cyl(0.018, 0.018, 1.0, metal(PALETTE.brass, 0.35, 0.9), { rotation: [0, 0, Math.PI / 2] }));
  picLight.add(box(0.86, 0.035, 0.1, metal(0x22201d, 0.4, 0.8), { position: [0, -0.075, 0.05], rotation: [0.35, 0, 0] }));
  picLight.add(box(0.74, 0.012, 0.025, glow(PALETTE.amberHot, 1.8), { position: [0, -0.1, 0.085], cast: false }));
  root.add(picLight);

  // sticky notes near the desk / blueprint
  const notes: Array<{ text: string; bg: string; pos: [number, number, number]; rot: number; seed: number }> = [
    { text: sc("发球机 v2\n摩擦轮间距\n再调 0.5mm", "Launcher v2\nfriction gap\ntrim 0.5 mm"), bg: "#f1e2a4", pos: [-3.82, 2.78, ROOM.back + 0.05], rot: -0.045, seed: 5 },
    { text: sc("UWB\n先测三边\n再谈定位", "UWB\nrange three sides\nfirst"), bg: "#efd6b2", pos: [-3.14, 2.93, ROOM.back + 0.05], rot: 0.035, seed: 8 },
    { text: sc("记得买焊锡\n0.8mm 的", "Buy solder\n0.8 mm"), bg: "#e9ddc6", pos: [-2.58, 2.72, ROOM.back + 0.05], rot: -0.02, seed: 12 },
  ];
  for (const n of notes) {
    const tex = stickyNoteTexture(n.text, n.bg, n.seed);
    const note = plane(
      0.35,
      0.2625,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, emissive: new THREE.Color(0xffffff), emissiveMap: tex, emissiveIntensity: 0.08 }),
      { position: n.pos, rotation: [0, 0, n.rot], name: "sticky-note" }
    );
    note.receiveShadow = true;
    root.add(note);
    // tape
    root.add(box(0.11, 0.035, 0.006, matte(0xd9c7a2, 0.85), { position: [n.pos[0], n.pos[1] + 0.125, n.pos[2] + 0.012], rotation: [0, 0, n.rot], cast: false }));
  }

  // wall clock — hands are separate meshes and follow the visitor's local time
  const clock = new THREE.Group();
  clock.name = "wall-clock";
  clock.position.set(2.18, 3.35, ROOM.back + 0.07);
  const clockBody = cyl(0.25, 0.25, 0.07, metal(0x2b2723, 0.5, 0.66), { rotation: [Math.PI / 2, 0, 0] });
  clock.add(clockBody);
  clock.add(plane(0.45, 0.45, new THREE.MeshBasicMaterial({ map: clockFaceTexture(), transparent: true }), { position: [0, 0, 0.04], rotation: [0, 0, 0] }));
  const rim = torus(0.245, 0.018, metal(PALETTE.brass, 0.32, 0.88), { position: [0, 0, 0.045] });
  clock.add(rim);
  const clockHandMat = new THREE.MeshBasicMaterial({ color: 0x2c241b });
  const clockSecondMat = new THREE.MeshBasicMaterial({ color: 0xd8612a });
  const clockHubMat = new THREE.MeshBasicMaterial({ color: 0x2c241b });
  const makeClockHand = (length: number, width: number, thick: number, mat: THREE.Material, z: number, tail = 0.022) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, z);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(width, length, thick), mat);
    hand.position.y = length / 2 - tail;
    pivot.add(hand);
    clock.add(pivot);
    return pivot;
  };
  const hourHand = makeClockHand(0.118, 0.017, 0.005, clockHandMat, 0.052, 0.026);
  const minuteHand = makeClockHand(0.172, 0.012, 0.005, clockHandMat, 0.057, 0.024);
  const secondHand = makeClockHand(0.188, 0.005, 0.004, clockSecondMat, 0.062, 0.03);
  clock.add(cyl(0.015, 0.015, 0.012, clockHubMat, { position: [0, 0, 0.066], rotation: [Math.PI / 2, 0, 0], cast: false }));
  root.add(clock);

  // little wall shelf above the monitor
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(-0.12, 2.93, ROOM.back + 0.15);
  shelfGroup.add(rbox(2.1, 0.055, 0.26, 0.01, woodMaterial("oak", { seed: 61, roughness: 0.55 }), { position: [0, 0, 0] }));
  for (const sx of [-0.82, 0.82]) {
    shelfGroup.add(box(0.04, 0.22, 0.2, metal(0x252220, 0.45, 0.8), { position: [sx, -0.14, -0.02] }));
  }
  // items: jar, tiny robot, book stack, spool
  shelfGroup.add(cyl(0.075, 0.075, 0.19, standard(0x3d5a56, { roughness: 0.25, metalness: 0.15 }), { position: [-0.78, 0.125, 0] }));
  shelfGroup.add(cyl(0.08, 0.08, 0.035, metal(PALETTE.brass, 0.35, 0.86), { position: [-0.78, 0.235, 0] }));
  for (let i = 0; i < 3; i++) {
    shelfGroup.add(rbox(0.22, 0.035, 0.15, 0.008, matte([0xe7dcc7, 0xc56b3a, 0x4f7066][i], 0.8), { position: [-0.44, 0.05 + i * 0.04, 0.01], rotation: [0, 0.08 * (i - 1), 0] }));
  }
  // tiny potted plant
  shelfGroup.add(cyl(0.06, 0.05, 0.1, matte(0xe0d1b8, 0.8), { position: [0.05, 0.08, 0] }));
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), standard(i % 2 ? PALETTE.leaf : PALETTE.leafDark, { roughness: 0.75 }));
    leaf.scale.set(0.36, 1.4, 0.32);
    leaf.position.set(0.05 + Math.cos(i * 1.25) * 0.04, 0.18 + (i % 2) * 0.025, Math.sin(i * 1.25) * 0.03);
    leaf.rotation.z = Math.cos(i * 1.25) * 0.5;
    shelfGroup.add(leaf);
  }
  // old small framed photo
  const frame = rbox(0.24, 0.3, 0.03, 0.008, metal(PALETTE.brass, 0.4, 0.8), { position: [0.48, 0.18, 0], rotation: [0, -0.1, 0] });
  shelfGroup.add(frame);
  shelfGroup.add(plane(0.18, 0.24, new THREE.MeshBasicMaterial({ map: photoTexture(), toneMapped: true }), { position: [0.48, 0.18, 0.018], rotation: [0, -0.1, 0] }));
  // brown spool
  shelfGroup.add(cyl(0.09, 0.09, 0.055, matte(0x3c3731, 0.7), { position: [0.82, 0.035, 0.02] }));
  shelfGroup.add(cyl(0.075, 0.075, 0.065, standard(0xd8612a, { roughness: 0.55 }), { position: [0.82, 0.035, 0.02] }));
  root.add(shelfGroup);

  // conduit pipe along the top of the back wall
  const pipeMat = metal(0x2a2724, 0.48, 0.7);
  root.add(cyl(0.028, 0.028, 10.7, pipeMat, { position: [0.15, 4.04, ROOM.back + 0.07], rotation: [0, 0, Math.PI / 2], name: "conduit" }));
  for (const jx of [-4.4, -1.9, 0.75, 2.6]) {
    root.add(box(0.14, 0.14, 0.09, metal(0x36322d, 0.45, 0.7), { position: [jx, 4.04, ROOM.back + 0.09] }));
    root.add(cyl(0.018, 0.018, 0.12, metal(PALETTE.brass, 0.4, 0.8), { position: [jx, 3.97, ROOM.back + 0.09] }));
  }

  // --- Cables and small floor life ---------------------------------------------
  const rubberMat = matte(0x1a1817, 0.94);
  // extension cable from the back wall to under the desk and across to the bench
  const extCable1 = cable(
    [
      [1.28, 0.34, ROOM.back + 0.05],
      [1.32, 0.04, -3.2],
      [1.4, 0.035, -2.2],
      [1.7, 0.035, -1.1],
      [2.3, 0.035, 0.15],
      [3.2, 0.04, 0.55],
    ],
    0.02,
    rubberMat,
    { name: "cable-bench" }
  );
  root.add(extCable1);
  root.add(box(0.14, 0.18, 0.06, matte(0xe6dcc8, 0.7), { position: [1.28, 0.38, ROOM.back + 0.08] }));
  // power strip near desk right leg
  const strip = new THREE.Group();
  strip.position.set(1.42, 0.055, -2.22);
  strip.rotation.y = 0.24;
  strip.add(rbox(0.58, 0.055, 0.16, 0.02, standard(0x2c2a27, { roughness: 0.6 }), { position: [0, 0, 0] }));
  for (let i = 0; i < 4; i++) strip.add(box(0.055, 0.01, 0.055, matte(0x161514, 0.6), { position: [-0.2 + i * 0.13, 0.032, 0] }));
  strip.add(cyl(0.015, 0.015, 0.02, glow(PALETTE.red, 1.6), { position: [0.25, 0.035, 0], cast: false }));
  root.add(strip);

  // little cable coil under desk
  const coilPoints: [number, number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 25) * Math.PI * 5;
    const r = 0.16 + (i / 25) * 0.08;
    coilPoints.push([0.42 + Math.cos(a) * r, 0.045, -2.75 + Math.sin(a) * r * 0.8]);
  }
  root.add(cable(coilPoints, 0.018, matte(0xd8612a, 0.75), { name: "cable-coil" }));

  // small cardboard box near left shelf / back-left floor
  const boxGroup = new THREE.Group();
  boxGroup.position.set(-4.05, 0.0, 2.92);
  boxGroup.rotation.y = 0.28;
  const cardboardMat = standard(0xa98458, { roughness: 0.88 });
  boxGroup.add(rbox(0.62, 0.42, 0.48, 0.012, cardboardMat, { position: [0, 0.21, 0] }));
  boxGroup.add(box(0.63, 0.02, 0.49, standard(0x8c6a43, { roughness: 0.9 }), { position: [0, 0.42, 0] }));
  // tape: proud of the box/lid faces; the label below sits 7.5 mm in front of
  // the tape so the vertical tape strip and the paper label never z-fight
  boxGroup.add(box(0.09, 0.424, 0.5, standard(0xd6c191, { roughness: 0.55 }), { position: [0, 0.212, 0] }));
  const cbLabel = labelMesh(sc("3D 打印件 / 待装", "3D prints / to fit"), 0.36, 0.2, {
    bg: "#f1e7d5",
    fg: "#2c241b",
    font: "sans",
    fontSize: 44,
    border: true,
  });
  cbLabel.position.set(0.02, 0.25, 0.2575);
  boxGroup.add(cbLabel);
  root.add(boxGroup);
  const boxShadow = contactShadow(0.95, 0.75, 0.3);
  boxShadow.position.set(-4.05, 0.006, 2.92);
  root.add(boxShadow);

  // --- Update ------------------------------------------------------------------
  const update = (t: number) => {
    for (const f of flicker) {
      const n = Math.sin(t * 1.7 + f.phase) * 0.5 + Math.sin(t * 4.3 + f.phase * 2.1) * 0.25;
      f.mat.opacity = f.base * (0.86 + n * 0.14);
    }
    // Real local time, sweeping smoothly (visitor's own clock / timezone).
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;
    hourHand.rotation.z = -(hr / 12) * Math.PI * 2;
    minuteHand.rotation.z = -(min / 60) * Math.PI * 2;
    secondHand.rotation.z = -(sec / 60) * Math.PI * 2;
  };

  return { group: root, update };
}

function sphereNail(x: number, y: number): THREE.Mesh {
  return cyl(0.02, 0.02, 0.016, metal(PALETTE.brass, 0.35, 0.9), {
    position: [x, y, 0.04],
    rotation: [Math.PI / 2, 0, 0],
  });
}

/** A small faded workshop photo for the wall shelf. */
function photoTexture(): THREE.CanvasTexture {
  return canvasTexture(360, 480, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#ccb68f");
    g.addColorStop(1, "#8a7452");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // silhouette of a little robot / bench scene
    ctx.fillStyle = "rgba(43,35,27,0.75)";
    ctx.fillRect(0, 360, w, 120);
    ctx.fillRect(60, 260, 240, 110);
    ctx.beginPath();
    ctx.arc(180, 210, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(152, 240, 56, 60);
    ctx.fillStyle = "#d8612a";
    ctx.beginPath();
    ctx.arc(158, 200, 12, 0, Math.PI * 2);
    ctx.arc(202, 200, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(43,35,27,0.8)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(60, 310);
    ctx.lineTo(24, 250);
    ctx.moveTo(300, 310);
    ctx.lineTo(340, 270);
    ctx.stroke();
    ctx.fillStyle = "rgba(241,231,213,0.92)";
    ctx.font = '600 28px "LXGW WenKai", "KaiTi", cursive';
    ctx.fillText(sc("第一台会动的", "The first machine"), 54, 82);
    ctx.fillText(sc("机器 · 2026", "that moves · 2026"), 54, 122);
    ctx.fillStyle = "rgba(241,231,213,0.35)";
    ctx.fillRect(24, 24, w - 48, h - 48);
  });
}
