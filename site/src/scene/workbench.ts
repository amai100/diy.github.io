/**
 * The hero workbench: oak desk, monitor showing the archive, animated
 * oscilloscope, soldering iron with a wisp of smoke, PCB, lamp and clutter.
 */
import * as THREE from "three";
import { DESK } from "./layout";
import { sc } from "./locale";
import { PALETTE } from "./palette";
import {
  type Vec3,
  box,
  rbox,
  cyl,
  sphere,
  torus,
  plane,
  cable,
  group,
  standard,
  matte,
  metal,
  plastic,
  rubber,
  glow,
  woodMaterial,
  canvasTexture,
  labelMesh,
  contactShadow,
  mulberry32,
} from "./kit";
import { screenTexture } from "./textures";

export interface WorkbenchBuild {
  group: THREE.Group;
  update: (time: number, dt: number) => void;
  screenLightPos: THREE.Vector3;
  oscLightPos: THREE.Vector3;
  lampPos: THREE.Vector3;
  lampTarget: THREE.Vector3;
  smokeTip: THREE.Vector3;
}

export const LAMP_POSITION = new THREE.Vector3(-2.72, 2.5, -2.76);
export const LAMP_TARGET = new THREE.Vector3(-2.28, 1.42, -2.7);
export const SCREEN_LIGHT_POS = new THREE.Vector3(0.02, 1.95, -2.86);
export const OSC_LIGHT_POS = new THREE.Vector3(-1.86, 1.74, -2.86);

function strut(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material, name = "strut"): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.86, len, 16), material);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = name;
  return m;
}

export function createWorkbench(): WorkbenchBuild {
  const root = new THREE.Group();
  root.name = "workbench";
  root.userData.zone = "workbench";

  const oak = woodMaterial("oak", { seed: 77, roughness: 0.58, repeat: [2, 1] });
  const oakLight = woodMaterial("pine", { seed: 41, roughness: 0.62 });
  const walnut = woodMaterial("walnut", { seed: 33, roughness: 0.52 });
  const darkSteel = metal(0x2a2825, 0.48, 0.76);
  const midSteel = metal(0x64676a, 0.38, 0.8);
  const brass = metal(PALETTE.brass, 0.32, 0.9);
  const cream = matte(0xe8dcc6, 0.62);
  const creamDark = matte(0xcdbfa6, 0.7);
  const orange = plastic(PALETTE.orange, 0.58);
  const orangeDark = plastic(PALETTE.orangeDark, 0.62);
  const teal = plastic(0x3b7d75, 0.62);
  const blackPlastic = plastic(0x1c1a18, 0.62);
  const rubberMat = rubber(PALETTE.rubber, 0.95);

  // --- Desk --------------------------------------------------------------------
  const topY = DESK.topY;
  const width = DESK.x1 - DESK.x0;
  const depth = DESK.z1 - DESK.z0;
  const cx = (DESK.x0 + DESK.x1) / 2;
  const cz = (DESK.z0 + DESK.z1) / 2;

  const top = rbox(width, 0.09, depth, 0.028, oak, {
    position: [cx, topY - 0.045, cz],
    name: "desk-top",
  });
  root.add(top);
  // rounded front lip
  root.add(rbox(width + 0.04, 0.055, 0.06, 0.02, walnut, { position: [cx, topY - 0.075, DESK.z1 - 0.01] }));
  // apron
  root.add(box(width - 0.22, 0.12, 0.05, walnut, { position: [cx, topY - 0.14, DESK.z0 + 0.16] }));
  root.add(box(0.05, 0.12, depth - 0.2, walnut, { position: [DESK.x0 + 0.12, topY - 0.14, cz] }));
  root.add(box(0.05, 0.12, depth - 0.2, walnut, { position: [DESK.x1 - 0.12, topY - 0.14, cz] }));

  // legs
  const legXs = [DESK.x0 + 0.16, DESK.x1 - 0.16];
  const legZs = [DESK.z0 + 0.12, DESK.z1 - 0.12];
  for (const lx of legXs) {
    for (const lz of legZs) {
      root.add(box(0.075, topY - 0.1, 0.075, darkSteel, { position: [lx, (topY - 0.1) / 2, lz] }));
      root.add(cyl(0.06, 0.07, 0.03, blackPlastic, { position: [lx, 0.02, lz] }));
    }
  }
  // cross bars
  root.add(box(width - 0.35, 0.045, 0.045, darkSteel, { position: [cx, 0.32, legZs[0]] }));
  root.add(box(width - 0.35, 0.045, 0.045, darkSteel, { position: [cx, 0.32, legZs[1]] }));
  root.add(box(0.045, 0.045, depth - 0.25, darkSteel, { position: [legXs[0], 0.32, cz] }));
  root.add(box(0.045, 0.045, depth - 0.25, darkSteel, { position: [legXs[1], 0.32, cz] }));

  // under-desk drawer pedestal (left)
  const ped = new THREE.Group();
  ped.position.set(-4.22, 0, -3.02);
  ped.add(rbox(0.82, 1.12, 0.68, 0.02, walnut, { position: [0, 0.66, 0] }));
  const drawerLabels = [sc("工具", "Tools"), sc("元件", "Parts"), sc("线材", "Cables")];
  for (let i = 0; i < 3; i++) {
    const dy = 0.98 - i * 0.32;
    ped.add(rbox(0.72, 0.27, 0.035, 0.012, matte(i === 1 ? 0x5b6a5f : 0xded0b8, 0.72), { position: [0, dy, 0.35] }));
    ped.add(rbox(0.2, 0.028, 0.035, 0.012, brass, { position: [0, dy + 0.045, 0.38] }));
    const lbl = labelMesh(drawerLabels[i], 0.24, 0.082, { bg: "#efe2cb", fg: "#2c241b", font: "sans", fontSize: 58, border: true });
    lbl.position.set(0, dy - 0.04, 0.37);
    ped.add(lbl);
  }
  root.add(ped);
  const pedShadow = contactShadow(1.2, 0.95, 0.28);
  pedShadow.position.set(-4.22, 0.008, -3.0);
  root.add(pedShadow);

  // cutting mat
  const matTex = canvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = "#2c4b44";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(226,215,190,0.22)";
    ctx.lineWidth = 2;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(226,215,190,0.5)";
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = "rgba(226,215,190,0.55)";
    ctx.font = '600 25px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("SOLDER · CUT · REPEAT", 40, h - 24);
  });
  const cuttingMat = plane(2.3, 0.92, new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.82 }), {
    position: [-2.78, topY + 0.006, -2.92],
    rotation: [-Math.PI / 2, 0, 0],
    name: "cutting-mat",
  });
  cuttingMat.receiveShadow = true;
  root.add(cuttingMat);

  // keyboard mat
  root.add(
    rbox(1.2, 0.012, 0.48, 0.008, rubber(0x2b2925, 0.92), {
      position: [0.1, topY + 0.008, -2.86],
      name: "desk-mat",
      cast: false,
    })
  );

  // --- Monitor (archive zone) --------------------------------------------------
  const monitor = new THREE.Group();
  monitor.name = "monitor";
  monitor.userData.zone = "archive";
  monitor.position.set(0.02, 2.02, -3.27);
  monitor.rotation.x = -0.045;

  const monW = 1.62;
  const monH = 1.0;
  const monBody = rbox(monW, monH, 0.075, 0.035, standard(0x1d1b19, { roughness: 0.42, metalness: 0.35 }), {
    position: [0, 0, 0],
    name: "monitor-body",
  });
  monBody.userData.zone = "archive";
  monitor.add(monBody);
  // inner bezel
  monitor.add(rbox(monW - 0.08, monH - 0.08, 0.02, 0.018, blackPlastic, { position: [0, 0, 0.043], cast: false }));
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture(), toneMapped: false });
  const screen = plane(monW - 0.16, monH - 0.16, screenMat, { position: [0, 0, 0.057], name: "monitor-screen" });
  screen.userData.zone = "archive";
  monitor.add(screen);
  // screen reflection / sheen
  monitor.add(
    plane(
      monW - 0.16,
      monH - 0.16,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.035,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      { position: [0, 0, 0.06], cast: false }
    )
  );
  // little webcam + LED + wordmark
  monitor.add(rbox(0.08, 0.035, 0.03, 0.015, blackPlastic, { position: [0, monH / 2 - 0.015, 0.02] }));
  monitor.add(sphere(0.007, glow(0x7be0d2, 1.4), { position: [0, monH / 2 - 0.015, 0.04], cast: false }, 8));
  monitor.add(
    labelMesh(sc("DIY · 工房档案", "DIY · WORKSHOP FILES"), 0.36, 0.026, { transparent: true, fg: "#b8a88f", font: "mono", fontSize: 72, weight: 500, align: "left", padding: 0 }).translateX(-0.59).translateY(-0.477).translateZ(0.045)
  );
  // stand: a short neck + foot that actually rests on the desk (y = 1.36),
  // instead of the old long neck whose foot sank through the tabletop.
  monitor.add(rbox(0.14, 0.14, 0.07, 0.02, darkSteel, { position: [0, -0.56, -0.1], name: "monitor-neck" }));
  monitor.add(rbox(0.56, 0.032, 0.28, 0.02, darkSteel, { position: [0, -0.635, -0.04], name: "monitor-foot" }));
  root.add(monitor);

  // monitor back ambient light bar? (subtle practical)
  root.add(box(0.9, 0.035, 0.03, glow(0xffc27a, 1.2), { position: [0.02, 2.5, -3.44], cast: false }));

  // --- Keyboard & mouse ---------------------------------------------------------
  const kb = new THREE.Group();
  kb.position.set(0.08, topY + 0.03, -2.86);
  kb.rotation.y = 0.012;
  kb.add(rbox(0.94, 0.036, 0.36, 0.012, standard(0x22201d, { roughness: 0.56 }), { position: [0, 0, 0] }));
  const keyMat = matte(0xe6dac4, 0.6);
  const keyMat2 = matte(0xd6c8ae, 0.66);
  const keyGeo = new THREE.BoxGeometry(0.047, 0.018, 0.047);
  const rowN = 5;
  const colN = 14;
  for (let r = 0; r < rowN; r++) {
    for (let c = 0; c < colN; c++) {
      if (r === 4 && c > 3 && c < 10) continue;
      if (r === 0 && c === 0) continue;
      const key = new THREE.Mesh(keyGeo, (r + c) % 5 === 0 ? keyMat2 : keyMat);
      key.position.set(-0.385 + c * 0.059, 0.028, -0.125 + r * 0.058);
      key.castShadow = false;
      kb.add(key);
    }
  }
  // space bar
  kb.add(rbox(0.38, 0.018, 0.047, 0.008, keyMat2, { position: [-0.014, 0.028, 0.107], cast: false }));
  // Esc (orange)
  kb.add(rbox(0.047, 0.02, 0.047, 0.006, orange, { position: [-0.385, 0.03, -0.125], cast: false }));
  // enter accent
  kb.add(rbox(0.047, 0.02, 0.11, 0.006, teal, { position: [0.42, 0.03, 0.02], cast: false }));
  // cable
  kb.add(cable([[0.25, 0.01, -0.15], [0.3, 0.02, -0.32], [0.18, -0.12, -0.48], [0.02, -0.3, -0.55]], 0.009, rubberMat));
  root.add(kb);

  const mouse = new THREE.Group();
  mouse.position.set(0.68, topY + 0.032, -2.82);
  mouse.rotation.y = -0.12;
  const mouseBody = rbox(0.075, 0.036, 0.12, 0.032, matte(0xded1ba, 0.62));
  mouse.add(mouseBody);
  mouse.add(box(0.006, 0.006, 0.045, blackPlastic, { position: [0, 0.02, 0.012], cast: false }));
  mouse.add(cyl(0.012, 0.012, 0.008, darkSteel, { position: [0, 0.022, -0.012], rotation: [Math.PI / 2, 0, 0], cast: false }));
  mouse.add(cable([[0, 0.01, -0.06], [0.06, 0.005, -0.18], [0.1, -0.02, -0.35], [0.03, -0.05, -0.5]], 0.007, rubberMat));
  root.add(mouse);

  // --- Oscilloscope -------------------------------------------------------------
  const osc = new THREE.Group();
  osc.name = "oscilloscope";
  osc.position.set(-1.86, topY + 0.008, -3.1);
  osc.rotation.y = 0.17;

  const oscCanvas = document.createElement("canvas");
  oscCanvas.width = 512;
  oscCanvas.height = 384;
  const oscCtx = oscCanvas.getContext("2d")!;
  const oscTex = new THREE.CanvasTexture(oscCanvas);
  oscTex.colorSpace = THREE.SRGBColorSpace;
  oscTex.anisotropy = 8;
  const drawOsc = (t: number) => {
    const w = 512;
    const h = 384;
    const ctx = oscCtx;
    ctx.fillStyle = "#0b1f1e";
    ctx.fillRect(0, 0, w, h);
    const wash = ctx.createRadialGradient(w * 0.45, h * 0.45, 10, w * 0.45, h * 0.45, w * 0.7);
    wash.addColorStop(0, "rgba(74,171,155,0.14)");
    wash.addColorStop(1, "rgba(74,171,155,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    // grid
    ctx.strokeStyle = "rgba(122,200,184,0.2)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= w; x += w / 10) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += h / 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(122,200,184,0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    // waveform
    ctx.strokeStyle = "#7cf0c8";
    ctx.shadowColor = "rgba(124,240,200,0.85)";
    ctx.shadowBlur = 12;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const u = x / w;
      const y =
        h / 2 +
        Math.sin(u * Math.PI * 7 + t * 1.6) * 56 +
        Math.sin(u * Math.PI * 19 - t * 3.1) * 12 * Math.sin(t * 1.2 + u * 3) +
        (u > 0.63 && u < 0.72 ? Math.sin((u - 0.63) * 160) * 30 : 0);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    // readouts
    ctx.fillStyle = "#b7f4dc";
    ctx.font = '600 25px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("CH1  2.00V", 16, 34);
    ctx.fillText("TRIG'D", 390, 34);
    ctx.fillStyle = "#f2b15f";
    ctx.font = '600 21px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("f = 1.24 kHz", 16, h - 18);
    ctx.fillStyle = "#7cf0c8";
    ctx.fillText("M 250us", 386, h - 18);
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    oscTex.needsUpdate = true;
  };
  drawOsc(0);

  const oscBody = rbox(0.78, 0.47, 0.36, 0.03, standard(0xd9ceb9, { roughness: 0.54, metalness: 0.04 }), {
    position: [0, 0.235, 0],
    name: "osc-body",
  });
  osc.add(oscBody);
  // dark front bezel
  osc.add(rbox(0.74, 0.42, 0.035, 0.02, standard(0x1d1c1a, { roughness: 0.55 }), { position: [0, 0.24, 0.17] }));
  // screen
  osc.add(
    rbox(0.425, 0.33, 0.012, 0.012, blackPlastic, { position: [-0.14, 0.26, 0.193], cast: false })
  );
  osc.add(plane(0.395, 0.3, new THREE.MeshBasicMaterial({ map: oscTex, toneMapped: false }), { position: [-0.14, 0.26, 0.202], name: "osc-screen" }));
  // brand label
  osc.add(labelMesh("OSC-01", 0.17, 0.045, { transparent: true, fg: "#7f6f59", font: "mono", fontSize: 76, weight: 600, align: "left", padding: 0 }).translateX(0.225).translateY(0.425).translateZ(0.192));
  osc.add(labelMesh(sc("工房示波器", "WORKSHOP SCOPE"), 0.2, 0.034, { transparent: true, fg: "#a89880", font: "sans", fontSize: 68, weight: 500, align: "left", padding: 0 }).translateX(0.055).translateY(0.425).translateZ(0.192));
  // knobs
  const knobMat = standard(0x2b2926, { roughness: 0.5 });
  const knobPositions: Array<[number, number, number]> = [
    [0.23, 0.28, 0.06],
    [0.32, 0.28, 0.05],
    [0.23, 0.16, 0.055],
    [0.32, 0.16, 0.04],
    [0.19, 0.06, 0.038],
    [0.29, 0.06, 0.038],
  ];
  knobPositions.forEach(([x, y, r], i) => {
    osc.add(cyl(r, r * 1.08, 0.035, knobMat, { position: [x, y, 0.205], rotation: [Math.PI / 2, 0, 0], radialSegments: 20 }));
    osc.add(box(0.008, r * 0.9, 0.012, i % 2 ? orange : cream, { position: [x, y + r * 0.45, 0.225], cast: false }));
    osc.add(cyl(r * 0.35, r * 0.35, 0.04, i === 0 ? orange : brass, { position: [x, y, 0.228], rotation: [Math.PI / 2, 0, 0], radialSegments: 14 }));
  });
  // buttons
  for (let i = 0; i < 4; i++) {
    osc.add(rbox(0.045, 0.022, 0.025, 0.006, i === 0 ? orange : teal, { position: [0.35, 0.34 - i * 0.055, 0.204], cast: false }));
  }
  // BNC connectors
  for (let i = 0; i < 2; i++) {
    osc.add(cyl(0.028, 0.028, 0.055, midSteel, { position: [0.35 + i * 0.08, 0.09, 0.215], rotation: [Math.PI / 2, 0, 0], radialSegments: 18 }));
    osc.add(cyl(0.014, 0.014, 0.06, brass, { position: [0.35 + i * 0.08, 0.09, 0.24], rotation: [Math.PI / 2, 0, 0], radialSegments: 12 }));
  }
  // handle + feet
  const handle = torus(0.2, 0.016, darkSteel, { position: [0, 0.47, 0.02], rotation: [0, 0, 0], arc: Math.PI });
  osc.add(handle);
  for (const fx of [-0.3, 0.3]) {
    for (const fz of [-0.13, 0.13]) osc.add(cyl(0.026, 0.03, 0.025, rubberMat, { position: [fx, 0.012, fz] }));
  }
  // probe leads
  osc.add(cable([[0.33, 0.12, 0.25], [0.38, 0.04, 0.38], [0.3, 0.01, 0.42], [0.18, 0.015, 0.35], [0.1, 0.03, 0.24]], 0.011, matte(0xd8612a, 0.7), { name: "probe-orange" }));
  osc.add(cable([[0.41, 0.1, 0.25], [0.48, 0.045, 0.38], [0.6, 0.012, 0.36], [0.68, 0.01, 0.2]], 0.011, matte(0x2c2a27, 0.75), { name: "probe-black" }));
  root.add(osc);

  // --- PCB + soldering iron + smoke --------------------------------------------
  const pcbTex = canvasTexture(768, 512, (ctx, w, h) => {
    ctx.fillStyle = "#1f5a49";
    ctx.fillRect(0, 0, w, h);
    const rnd = mulberry32(9);
    // traces
    ctx.strokeStyle = "rgba(206,182,102,0.58)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      let x = rnd() * w;
      let y = rnd() * h;
      ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (rnd() - 0.5) * 140;
        y += (rnd() - 0.5) * 100;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // pads
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = "rgba(221,196,122,0.85)";
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 3 + rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // silkscreen
    ctx.fillStyle = "rgba(240,232,212,0.9)";
    ctx.font = '700 32px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("DIY-STM32 / CTRL-BOARD", 34, 46);
    ctx.font = '500 22px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText("REV 0.3", 34, 78);
    ctx.fillText("UWB", 580, 92);
    ctx.fillText("4G/GPS", 540, 446);
    ctx.fillText(sc("发球机主控", "LAUNCHER CTRL"), 34, 466);
    ctx.strokeStyle = "rgba(240,232,212,0.6)";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 18, w - 40, h - 36);
    ctx.beginPath();
    ctx.arc(40, 40, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - 40, h - 40, 10, 0, Math.PI * 2);
    ctx.stroke();
  });
  const pcb = new THREE.Group();
  pcb.position.set(-2.52, topY + 0.014, -2.84);
  pcb.rotation.y = 0.13;
  pcb.add(rbox(0.52, 0.016, 0.35, 0.006, standard(0x1f5a49, { roughness: 0.55, metalness: 0.1 }), { name: "pcb-board" }));
  pcb.add(plane(0.5, 0.33, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.54, metalness: 0.12 }), { position: [0, 0.0095, 0], rotation: [-Math.PI / 2, 0, 0], name: "pcb-top" }));
  // STM32 chip
  pcb.add(rbox(0.09, 0.018, 0.09, 0.004, blackPlastic, { position: [-0.08, 0.018, -0.04] }));
  for (let i = 0; i < 8; i++) {
    pcb.add(box(0.008, 0.003, 0.018, midSteel, { position: [-0.125 + i * 0.013, 0.014, -0.09], cast: false }));
    pcb.add(box(0.008, 0.003, 0.018, midSteel, { position: [-0.125 + i * 0.013, 0.014, 0.01], cast: false }));
  }
  pcb.add(labelMesh("STM32", 0.07, 0.02, { transparent: true, fg: "#e8dcc6", font: "mono", fontSize: 68, weight: 600, padding: 0 }).rotateX(-Math.PI / 2).translateY(0.028).translateZ(-0.04).translateX(-0.08));
  // headers
  for (const [hx, hz, n] of [
    [0.13, 0.11, 8],
    [-0.13, 0.11, 6],
    [0.13, -0.1, 6],
  ] as const) {
    pcb.add(box(0.035 * n, 0.02, 0.03, blackPlastic, { position: [hx, 0.018, hz] }));
    for (let i = 0; i < n; i++) pcb.add(box(0.008, 0.03, 0.008, brass, { position: [hx - (n - 1) * 0.0175 + i * 0.035, 0.03, hz], cast: false }));
  }
  // capacitors, LEDs, connectors
  for (const [cxp, czp, hh] of [
    [0.02, 0.06, 0.05],
    [0.06, 0.06, 0.04],
    [0.02, -0.09, 0.045],
  ] as const) {
    pcb.add(cyl(0.012, 0.012, hh, standard(0x2a3340, { roughness: 0.5 }), { position: [cxp, 0.015 + hh / 2, czp] }));
    pcb.add(cyl(0.013, 0.013, 0.006, midSteel, { position: [cxp, 0.018 + hh, czp] }));
  }
  pcb.add(rbox(0.07, 0.035, 0.05, 0.008, midSteel, { position: [0.22, 0.028, -0.08] }));
  pcb.add(rbox(0.12, 0.03, 0.05, 0.008, blackPlastic, { position: [0.2, 0.026, 0.1] }));
  pcb.add(sphere(0.012, glow(0xffa24d, 2.4), { position: [0.09, 0.04, 0.08], cast: false }, 10));
  pcb.add(sphere(0.009, glow(0x7be0d2, 2.0), { position: [0.12, 0.036, -0.03], cast: false }, 10));
  // jumper wires to scope/header
  pcb.add(cable([[-0.1, 0.025, 0.12], [-0.24, 0.045, 0.2], [-0.32, 0.055, 0.12], [-0.36, 0.025, 0.02]], 0.007, matte(0xd8612a, 0.7), { name: "jumper-orange" }));
  pcb.add(cable([[0.02, 0.025, 0.12], [-0.06, 0.05, 0.24], [-0.18, 0.045, 0.2], [-0.26, 0.025, 0.06]], 0.007, matte(0xe1c46b, 0.7), { name: "jumper-yellow" }));
  pcb.add(cable([[0.14, 0.025, 0.13], [0.2, 0.04, 0.24], [0.27, 0.035, 0.2], [0.24, 0.025, 0.12]], 0.007, matte(0x2d2b28, 0.7), { name: "jumper-black" }));
  root.add(pcb);

  // soldering station base
  const solderBase = new THREE.Group();
  solderBase.position.set(-3.5, topY, -3.15);
  solderBase.rotation.y = 0.12;
  solderBase.add(rbox(0.34, 0.115, 0.27, 0.025, standard(0x2d2b28, { roughness: 0.55 }), { position: [0, 0.065, 0] }));
  solderBase.add(rbox(0.29, 0.06, 0.012, 0.008, standard(0x41413d, { roughness: 0.45 }), { position: [0, 0.085, 0.137] }));
  solderBase.add(box(0.075, 0.035, 0.01, glow(0xf2a04a, 1.8), { position: [-0.06, 0.09, 0.145], cast: false }));
  solderBase.add(cyl(0.035, 0.038, 0.03, orange, { position: [0.09, 0.1, 0.145], rotation: [Math.PI / 2, 0, 0] }));
  solderBase.add(cyl(0.016, 0.016, 0.012, brass, { position: [0.09, 0.1, 0.166], rotation: [Math.PI / 2, 0, 0] }));
  solderBase.add(sphere(0.008, glow(0x7be0d2, 1.8), { position: [0.12, 0.045, 0.14], cast: false }, 8));
  solderBase.add(labelMesh("SOLDER", 0.14, 0.035, { transparent: true, fg: "#bcad93", font: "mono", fontSize: 70, weight: 600, align: "left", padding: 0 }).translateX(-0.125).translateY(0.03).translateZ(0.146));
  solderBase.add(labelMesh("350°C", 0.08, 0.028, { transparent: true, fg: "#f2b15f", font: "mono", fontSize: 78, weight: 600, padding: 0 }).translateX(0.005).translateY(0.112).translateZ(0.148));
  root.add(solderBase);

  // --- Soldering iron stand: base + spring-coil cradle + sponge / brass wool ---
  // A common Taobao-style "电烙铁架": a weighted tray with a spring coil that
  // cradles the iron at an angle, so the hot tip hangs above the base rather
  // than drifting over the PCB.
  const ironDir = new THREE.Vector3(0.72, -0.42, 0.55).normalize();
  const ironOrigin = new THREE.Vector3(-3.03, topY + 0.2, -2.91);
  const coilCenter = ironOrigin.clone().addScaledVector(ironDir, -0.035);

  const stand = new THREE.Group();
  stand.name = "soldering-stand";
  stand.position.set(-3.05, topY + 0.006, -2.86);
  stand.add(rbox(0.26, 0.03, 0.19, 0.02, standard(0x3a3d3b, { roughness: 0.5, metalness: 0.45 }), { position: [0, 0.015, 0], name: "stand-base" }));
  stand.add(rbox(0.24, 0.008, 0.17, 0.006, matte(0x23211f, 0.7), { position: [0, 0.0335, 0] }));
  stand.add(box(0.24, 0.008, 0.016, orange, { position: [0, 0.013, 0.094], cast: false }));
  // sponge tray (front-left) + yellow sponge
  stand.add(rbox(0.09, 0.019, 0.075, 0.008, midSteel, { position: [-0.07, 0.046, 0.045] }));
  stand.add(rbox(0.075, 0.014, 0.058, 0.006, standard(0xe6c569, { roughness: 0.92 }), { position: [-0.07, 0.06, 0.045] }));
  // brass-wool cup (front-right)
  stand.add(cyl(0.04, 0.044, 0.03, midSteel, { position: [0.075, 0.05, 0.045] }));
  for (let i = 0; i < 7; i++) {
    const a = i * 1.9;
    stand.add(sphere(0.011, metal(0xb99a60, 0.45, 0.75), { position: [0.075 + Math.cos(a) * 0.018, 0.066 + (i % 3) * 0.004, 0.045 + Math.sin(a) * 0.018], cast: false }, 8));
  }
  root.add(stand);

  // post + saddle holding the spring coil above the base
  const postBase = new THREE.Vector3(-3.055, topY + 0.035, -2.935);
  const postTop = coilCenter.clone().addScaledVector(ironDir, -0.045);
  root.add(strut(postBase, new THREE.Vector3(postTop.x, postTop.y - 0.052, postTop.z), 0.011, darkSteel, "iron-stand-post"));
  root.add(rbox(0.065, 0.026, 0.06, 0.01, orange, { position: [postTop.x, postTop.y - 0.064, postTop.z], rotation: [0.35, 0, 0] }));

  // spring coil around the handle / heat-shield region of the iron
  {
    const u = new THREE.Vector3().crossVectors(ironDir, new THREE.Vector3(0, 1, 0)).normalize();
    const v = new THREE.Vector3().crossVectors(ironDir, u).normalize();
    const pts: Vec3[] = [];
    const turns = 5.6;
    const steps = 76;
    const len = 0.16;
    const rad = 0.046;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 * turns;
      const p = coilCenter
        .clone()
        .addScaledVector(ironDir, (t - 0.5) * len)
        .addScaledVector(u, Math.cos(a) * rad)
        .addScaledVector(v, Math.sin(a) * rad);
      pts.push([p.x, p.y, p.z]);
    }
    root.add(cable(pts, 0.0055, metal(0x7b7f80, 0.34, 0.86), { name: "iron-spring-holder" }));
  }

  // the iron, resting IN the coil: handle up-left, tip down-right, clear of the PCB
  const iron = new THREE.Group();
  iron.name = "soldering-iron";
  iron.position.copy(ironOrigin);
  iron.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), ironDir);
  iron.add(cyl(0.026, 0.023, 0.25, orangeDark, { position: [-0.12, 0, 0], rotation: [0, 0, Math.PI / 2], radialSegments: 20 }));
  iron.add(cyl(0.028, 0.028, 0.05, blackPlastic, { position: [-0.22, 0, 0], rotation: [0, 0, Math.PI / 2] }));
  iron.add(cyl(0.0285, 0.0285, 0.018, brass, { position: [-0.012, 0, 0], rotation: [0, 0, Math.PI / 2] }));
  iron.add(cyl(0.011, 0.011, 0.07, midSteel, { position: [0.04, 0, 0], rotation: [0, 0, Math.PI / 2] }));
  iron.add(cyl(0.007, 0.013, 0.09, brass, { position: [0.11, 0, 0], rotation: [0, 0, Math.PI / 2] }));
  const tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.06, 16), glow(0xff8a3d, 1.7));
  tipMesh.position.set(0.17, 0, 0);
  tipMesh.rotation.z = -Math.PI / 2;
  tipMesh.castShadow = false;
  iron.add(tipMesh);
  root.add(iron);

  // smoke from the resting tip (hot tip hangs above the stand / mat, not on the PCB)
  const smokeTip = ironOrigin.clone().addScaledVector(ironDir, 0.185);
  const smokeTex = canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(235,225,210,0.55)");
    g.addColorStop(0.5, "rgba(210,200,185,0.22)");
    g.addColorStop(1, "rgba(200,190,175,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const smokeSprites: Array<{ sprite: THREE.Sprite; seed: number }> = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending });
    const sp = new THREE.Sprite(mat);
    sp.position.copy(smokeTip);
    sp.scale.setScalar(0.06 + Math.random() * 0.04);
    smokeSprites.push({ sprite: sp, seed: i * 0.37 });
    root.add(sp);
  }

  // solder spool — lying flat on the mat (it used to be stood on edge and sank
  // halfway into the tabletop).
  const spool = new THREE.Group();
  spool.position.set(-3.3, topY + 0.008, -2.72);
  spool.add(cyl(0.07, 0.07, 0.036, standard(0x2c2b29, { roughness: 0.5 }), { position: [0, 0.018, 0], radialSegments: 24 }));
  spool.add(cyl(0.052, 0.052, 0.045, standard(0xd2cabd, { roughness: 0.4, metalness: 0.5 }), { position: [0, 0.022, 0], radialSegments: 24 }));
  spool.add(cyl(0.02, 0.02, 0.052, darkSteel, { position: [0, 0.026, 0], radialSegments: 16 }));
  const spoolLbl = labelMesh(sc("焊锡 0.8", "Solder 0.8"), 0.13, 0.03, { bg: "#efe2cb", fg: "#2c241b", font: "sans", fontSize: 64 });
  spoolLbl.position.set(0, 0.0505, 0.008);
  spoolLbl.rotation.x = -Math.PI / 2;
  spool.add(spoolLbl);
  const wire = cable([[0.03, 0.045, 0.02], [0.075, 0.012, 0.075], [0.03, 0.007, 0.135], [-0.045, 0.007, 0.095], [0.0, 0.005, 0.045]], 0.0045, metal(0xb9b4a8, 0.32, 0.85));
  spool.add(wire);
  root.add(spool);

  // flux tin, brass wool, tweezers
  root.add(cyl(0.045, 0.045, 0.07, standard(0x4a5a55, { roughness: 0.45 }), { position: [-3.74, topY + 0.041, -2.82] }));
  root.add(cyl(0.04, 0.04, 0.012, standard(0xc9b37a, { roughness: 0.8 }), { position: [-3.74, topY + 0.081, -2.82] }));
  root.add(rbox(0.09, 0.035, 0.09, 0.015, metal(0x8a8172, 0.6, 0.7), { position: [-3.64, topY + 0.025, -2.65] }));
  for (let i = 0; i < 2; i++) {
    const tw = box(0.008, 0.008, 0.22, midSteel, { position: [-2.34 + i * 0.018, topY + 0.02, -2.63 + i * 0.01], rotation: [0, 0.3 + i * 0.04, 0], cast: false });
    root.add(tw);
  }

  // --- Desk lamp ----------------------------------------------------------------
  const clamp = new THREE.Group();
  clamp.position.set(-4.48, topY - 0.003, -3.32);
  clamp.add(rbox(0.16, 0.12, 0.14, 0.025, darkSteel, { position: [0, 0.07, 0] }));
  clamp.add(cyl(0.03, 0.03, 0.07, orange, { position: [0.09, 0.08, 0.01], rotation: [0, 0, Math.PI / 2] }));
  const shoulder = new THREE.Vector3(-4.42, 1.62, -3.28);
  const elbow = new THREE.Vector3(-4.02, 2.5, -3.12);
  const wrist = new THREE.Vector3(-2.96, 2.78, -2.87);
  clamp.add(cyl(0.05, 0.05, 0.08, darkSteel, { position: [shoulder.x - clamp.position.x, shoulder.y - clamp.position.y, shoulder.z - clamp.position.z], rotation: [0, 0, Math.PI / 2] }));
  root.add(clamp);
  // vertical post from the weighted base up to the shoulder joint (the lower
  // arm used to start 15 cm above the base, which read as a floating lamp)
  const lampPostBase = new THREE.Vector3(-4.46, topY + 0.115, -3.305);
  root.add(strut(lampPostBase, shoulder, 0.018, darkSteel, "lamp-post"));
  root.add(cyl(0.035, 0.042, 0.035, darkSteel, { position: [lampPostBase.x, lampPostBase.y + 0.02, lampPostBase.z], radialSegments: 20, name: "lamp-post-collar" }));
  root.add(cyl(0.026, 0.026, 0.025, brass, { position: [lampPostBase.x, lampPostBase.y + 0.045, lampPostBase.z], radialSegments: 16 }));
  root.add(strut(shoulder, elbow, 0.02, darkSteel, "lamp-arm-lower"));
  root.add(strut(elbow, wrist, 0.018, darkSteel, "lamp-arm-upper"));
  const jointMat = brass;
  for (const p of [shoulder, elbow, wrist]) {
    root.add(cyl(0.04, 0.04, 0.055, jointMat, { position: [p.x, p.y, p.z], rotation: [Math.PI / 2, 0, 0], name: "lamp-joint" }));
    root.add(cyl(0.018, 0.018, 0.07, darkSteel, { position: [p.x, p.y, p.z], rotation: [Math.PI / 2, 0, 0] }));
  }
  // cable along the arm
  root.add(cable([[shoulder.x, shoulder.y - 0.02, shoulder.z - 0.04], [elbow.x, elbow.y + 0.02, elbow.z - 0.05], [wrist.x, wrist.y - 0.03, wrist.z - 0.04], [LAMP_POSITION.x, LAMP_POSITION.y + 0.15, LAMP_POSITION.z - 0.03]], 0.009, rubberMat, { name: "lamp-cable" }));

  const shade = new THREE.Group();
  shade.name = "lamp-shade";
  shade.position.set(LAMP_POSITION.x, LAMP_POSITION.y + 0.08, LAMP_POSITION.z);
  shade.rotation.set(-0.07, 0, 0.24);
  const enamelMat = standard(0x2f6b62, { roughness: 0.48, metalness: 0.28, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.22, 0.24, 36, 1, true), enamelMat);
  cone.castShadow = true;
  cone.receiveShadow = true;
  shade.add(cone);
  const rim = torus(0.22, 0.012, brass, { position: [0, -0.12, 0], rotation: [Math.PI / 2, 0, 0] });
  shade.add(rim);
  shade.add(cyl(0.045, 0.065, 0.08, darkSteel, { position: [0, 0.15, 0] }));
  shade.add(cyl(0.03, 0.04, 0.12, darkSteel, { position: [0, 0.23, 0] }));
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), glow(0xffd394, 3.2));
  bulbMesh.position.set(0, -0.045, 0);
  bulbMesh.castShadow = false;
  shade.add(bulbMesh);
  // halo
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: canvasTexture(128, 128, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, "rgba(255,220,165,0.8)");
        g.addColorStop(0.35, "rgba(255,190,110,0.32)");
        g.addColorStop(1, "rgba(255,170,80,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.7,
    })
  );
  halo.scale.setScalar(0.8);
  halo.position.set(0, -0.06, 0);
  shade.add(halo);
  root.add(shade);

  // --- Mug, notebook, parts tray, plant ----------------------------------------
  const mug = new THREE.Group();
  mug.position.set(-1.08, topY + 0.006, -2.67);
  mug.add(cyl(0.062, 0.054, 0.115, standard(0xe9dfcc, { roughness: 0.4 }), { position: [0, 0.058, 0] }));
  mug.add(torus(0.037, 0.011, standard(0xe9dfcc, { roughness: 0.4 }), { position: [0.075, 0.06, 0], rotation: [0, 0, 0.1], arc: Math.PI * 1.2 }));
  mug.add(cyl(0.054, 0.054, 0.012, standard(0x3a2a20, { roughness: 0.4 }), { position: [0, 0.108, 0] }));
  const seal = labelMesh("工", 0.05, 0.05, { transparent: true, fg: "#b33a2a", font: "serif", fontSize: 90, weight: 700, padding: 0 });
  seal.position.set(-0.005, 0.062, 0.061);
  mug.add(seal);
  // steam wisps omitted; keep mug still
  root.add(mug);

  const notebook = new THREE.Group();
  notebook.position.set(-4.05, topY + 0.006, -2.76);
  notebook.rotation.y = 0.24;
  notebook.add(rbox(0.36, 0.04, 0.48, 0.01, matte(0x3e6b64, 0.7), { position: [0, 0.02, 0] }));
  notebook.add(rbox(0.34, 0.035, 0.46, 0.008, matte(0xf0e5cf, 0.9), { position: [0.006, 0.03, 0] }));
  notebook.add(box(0.02, 0.045, 0.46, matte(0xb33a2a, 0.7), { position: [-0.17, 0.03, 0] }));
  const pen = box(0.02, 0.02, 0.3, standard(0xd8612a, { roughness: 0.42 }), { position: [0.08, 0.06, 0.02], rotation: [0, 0.32, 0] });
  notebook.add(pen);
  const penTip = cyl(0.006, 0.006, 0.04, brass, { position: [0.125, 0.06, 0.13], rotation: [Math.PI / 2, 0, 0.32] });
  notebook.add(penTip);
  root.add(notebook);

  // parts tray
  const tray = new THREE.Group();
  tray.position.set(-2.06, topY + 0.006, -2.66);
  tray.rotation.y = -0.1;
  tray.add(rbox(0.3, 0.035, 0.18, 0.012, matte(0x3c4a45, 0.7), { position: [0, 0.018, 0] }));
  const rnd = mulberry32(51);
  for (let i = 0; i < 16; i++) {
    const kind = i % 3;
    const px = -0.11 + rnd() * 0.22;
    const pz = -0.055 + rnd() * 0.11;
    if (kind === 0) {
      tray.add(cyl(0.01, 0.01, 0.018, matte([0xd8b06c, 0x7e8e9a, 0x3a3530][i % 3], 0.6), { position: [px, 0.048, pz], rotation: [0, 0, rnd() * 3], cast: false }));
    } else if (kind === 1) {
      tray.add(sphere(0.008, glow([0xffa24d, 0x7be0d2, 0xd8612a][i % 3], 1.4), { position: [px, 0.046, pz], cast: false }, 8));
    } else {
      tray.add(box(0.032, 0.012, 0.014, matte(0x1a1816, 0.6), { position: [px, 0.046, pz], rotation: [0, rnd() * 3, 0], cast: false }));
    }
  }
  root.add(tray);

  // small plant near monitor
  const plant = new THREE.Group();
  plant.position.set(1.02, topY + 0.006, -3.12);
  plant.add(cyl(0.07, 0.055, 0.12, matte(0xe4d6bd, 0.75), { position: [0, 0.06, 0] }));
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), standard(i % 2 ? 0x5e7d46 : 0x415c36, { roughness: 0.72 }));
    leaf.scale.set(0.32, 1.5, 0.3);
    const a = (i / 8) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.035, 0.17 + (i % 3) * 0.03, Math.sin(a) * 0.035);
    leaf.rotation.z = Math.cos(a) * 0.55;
    leaf.castShadow = true;
    plant.add(leaf);
  }
  root.add(plant);

  // --- Stool --------------------------------------------------------------------
  const stool = new THREE.Group();
  stool.position.set(-1.6, 0, -1.82);
  stool.rotation.y = 0.34;
  const seat = cyl(0.23, 0.22, 0.055, walnut, { position: [0, 0.66, 0], radialSegments: 32 });
  stool.add(seat);
  stool.add(cyl(0.18, 0.18, 0.025, darkSteel, { position: [0, 0.62, 0], radialSegments: 24 }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const top = new THREE.Vector3(Math.cos(a) * 0.15, 0.62, Math.sin(a) * 0.15);
    const bot = new THREE.Vector3(Math.cos(a) * 0.27, 0.03, Math.sin(a) * 0.27);
    stool.add(strut(top, bot, 0.021, darkSteel, "stool-leg"));
    stool.add(cyl(0.03, 0.03, 0.02, blackPlastic, { position: [bot.x, 0.02, bot.z] }));
  }
  // footrest ring
  const ring = torus(0.24, 0.014, darkSteel, { position: [0, 0.24, 0], rotation: [Math.PI / 2, 0, 0], tubularSegments: 28 });
  stool.add(ring);
  root.add(stool);
  const stoolShadow = contactShadow(0.9, 0.9, 0.34);
  stoolShadow.position.set(-1.6, 0.012, -1.82);
  root.add(stoolShadow);

  // --- Update ------------------------------------------------------------------
  let oscAccum = 0;
  const update = (time: number, dt: number) => {
    oscAccum += dt;
    if (oscAccum > 0.075) {
      oscAccum = 0;
      drawOsc(time);
    }
    // solder smoke
    for (const s of smokeSprites) {
      const cycle = (time * 0.18 + s.seed) % 1;
      const drift = Math.sin(time * 1.1 + s.seed * 5) * 0.045;
      s.sprite.position.set(smokeTip.x + drift * (0.4 + cycle), smokeTip.y + cycle * 0.42, smokeTip.z + Math.cos(time * 0.8 + s.seed) * 0.03);
      s.sprite.scale.setScalar(0.05 + cycle * 0.14);
      (s.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(cycle * Math.PI) * 0.3 * (1 - cycle * 0.4);
    }
  };

  return {
    group: root,
    update,
    screenLightPos: SCREEN_LIGHT_POS.clone(),
    oscLightPos: OSC_LIGHT_POS.clone(),
    lampPos: LAMP_POSITION.clone(),
    lampTarget: LAMP_TARGET.clone(),
    smokeTip,
  };
}
