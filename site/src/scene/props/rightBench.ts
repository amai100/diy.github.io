/**
 * Right-hand side of the workshop diorama:
 *
 *   A) rolling test bench  (RIGHT_BENCH)  + DIY ping-pong launcher prototype
 *   B) 3D printer station  (PRINTER_STATION, under the window)
 *   C) small floor extras  (round stool, catch-zone tape square, cardboard
 *      carton, power strip, cables)
 *
 * Everything is authored in WORLD coordinates. `createRightSide()` returns
 * three groups whose own transform is identity, so they can be added directly
 * to the scene (or to any other identity-transform group):
 *
 *   const { bench, launcher, printer } = createRightSide();
 *   scene.add(bench, printer);                 // launcher is already a child of bench
 *   // or: scene.add(bench, launcher, printer); // adding launcher reparents it safely
 *
 * `launcher` is also parented under `bench` (both at the origin), so adding
 * only `bench` still shows the launcher.
 *
 * Names for the lead / launch animation:
 *   - bench          group 'right-bench',   userData.zone = 'launcher'
 *   - launcher       group 'launcher',      userData.zone = 'launcher',
 *                    userData.launchDir = HORIZONTAL unit vector aimed at the
 *                    catch zone: Vector3(-0.46, 0, 1.43).normalize(),
 *                    userData.ballRadius = 0.028
 *   - 'launcher-base'        Group at the base centre (world ~4.28, 0.96, 0.82)
 *   - 'launcher-yoke'        Group: turntable + pitch yoke
 *   - 'launcher-head'        Group: pitching launch head (local +Z = launchDir)
 *   - 'launcher-wheel-top' / 'launcher-wheel-bottom'
 *       Two rubber friction wheels above and below the horizontal ball line
 *       (both at local z = 0.20). They pinch the ball from above/below; spin
 *       around local X in opposite directions to drive it toward +z
 *       (top: -angle, bottom: +angle; userData.spinAxis = 'x').
 *   - 'launcher-motor-top' / 'launcher-motor-bottom'
 *       The two HORIZONTAL motor cans (axes along local X, lying flat on the
 *       +X side, stacked); they drive the wheels through short brass shafts.
 *   - feed: the hopper sits above the rear of the head; balls drop through a
 *       short throat into an open channel on the centreline BEHIND the wheels
 *       and are pushed straight into the nip. No tube arches over the top.
 *   - 'launcher-muzzle'      Object3D at the barrel exit (world ~4.145, 1.36, 1.289),
 *                            userData.zone = 'launcher'. Use getWorldPosition() +
 *                            launcher.userData.launchDir (or muzzle.userData.launchDir).
 *   - 'launcher-hopper'      Group: funnel + 5 visible ping-pong balls (child of head,
 *                            so it tilts with the head).
 *   - 'launcher-console'     Group: control screen (发球机 / 上旋 / 下旋 / 直球) + knobs.
 *   - 'printer'              group 'printer' (NO userData.zone on purpose).
 *       'printer-head'  Group at the hotend (world ~3.43, 1.08, -3.15)
 *       'printer-bed'   Group at the build plate top (world ~3.41, 0.90, -3.12)
 *   - floor extras live in a child group 'right-floor-extras' under `printer`
 *     (no zone, so clicking the stool/carton does not trigger a zone).
 *     The stool sits at (2.55, 0, 2.72), clear of launch.ts's landing mark at
 *     (3.82, 2.30); a low tape square + "接球区" floor label marks the catch
 *     area around that mark (sub-group 'right-catch-zone').
 *
 * Ball radius used for visual ping-pong balls matches userData.ballRadius (0.028m).
 */
import * as THREE from "three";
import { ANCHORS, PRINTER_STATION, RIGHT_BENCH } from "../layout";
import { sc } from "../locale";
import { PALETTE } from "../palette";
import {
  box,
  cable,
  contactShadow,
  cyl,
  glow,
  group,
  labelMesh,
  matte,
  metal,
  plane,
  plastic,
  rbox,
  rubber,
  sphere,
  standard,
  torus,
  woodMaterial,
  type LabelOpts,
  type Vec3,
} from "../kit";
import {
  kraftMaterial,
  launcherScreenTexture,
  meterScreenTexture,
  printerScreenTexture,
  screenMaterial,
} from "./rightBench-aux";

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

// The barrel points HORIZONTALLY at the catch zone on the floor: the ball leaves
// the round muzzle with zero vertical velocity and only gravity bends its path.
// Target: catch-zone centre (3.82, 1.36, 2.30) — see launch.ts.
const LAUNCH_DIR = new THREE.Vector3(-0.46, 0, 1.43).normalize();
const BALL_RADIUS = 0.028;
const HEAD_PIVOT = new THREE.Vector3(4.28, 1.36, 0.87);
const MUZZLE_LOCAL_Z = 0.44;
const LAUNCHER_BASE_POS: Vec3 = [4.28, 0.96, 0.82];
const TABLE_Y = RIGHT_BENCH.topY; // 0.96
const PRINTER_TOP = PRINTER_STATION.topY; // 0.78

// ---------------------------------------------------------------------------
// Small local helpers (kept here so rightBench stays self-contained)
// ---------------------------------------------------------------------------

function addRod(
  parent: THREE.Object3D,
  material: THREE.Material,
  a: Vec3,
  b: Vec3,
  radius: number,
  opts: { name?: string; cast?: boolean; radialSegments?: number } = {}
): THREE.Mesh {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, opts.radialSegments ?? 10), material);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = true;
  if (opts.name) m.name = opts.name;
  parent.add(m);
  return m;
}

function addBall(parent: THREE.Object3D, material: THREE.Material, position: Vec3, name = "pingpong-ball"): THREE.Mesh {
  const m = sphere(BALL_RADIUS, material, { name, position, cast: true, receive: true }, 18);
  parent.add(m);
  return m;
}

function addContactShadow(parent: THREE.Object3D, x: number, z: number, w: number, d: number, opacity: number): void {
  const s = contactShadow(w, d, opacity);
  s.position.x = x;
  s.position.z = z;
  // room.ts puts the oak floor top at y = 0.012 (rug at 0.028); lift the soft
  // contact shadow just above it so it is actually visible in the diorama.
  s.position.y = 0.0138;
  parent.add(s);
}

function addLabel(
  parent: THREE.Object3D,
  text: string,
  width: number,
  height: number,
  position: Vec3,
  opts: LabelOpts & { rotation?: Vec3; name?: string } = {}
): THREE.Mesh {
  const { rotation, name, ...rest } = opts;
  const m = labelMesh(text, width, height, { ...rest, name, position, rotation });
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

interface MatSet {
  woodTop: THREE.MeshStandardMaterial;
  woodWalnut: THREE.MeshStandardMaterial;
  woodPine: THREE.MeshStandardMaterial;
  green: THREE.MeshStandardMaterial;
  greenDark: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  blackMetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  brassDark: THREE.MeshStandardMaterial;
  cream: THREE.MeshStandardMaterial;
  creamDim: THREE.MeshStandardMaterial;
  creamDouble: THREE.MeshStandardMaterial;
  orange: THREE.MeshStandardMaterial;
  orangeDark: THREE.MeshStandardMaterial;
  amber: THREE.MeshStandardMaterial;
  charcoal: THREE.MeshStandardMaterial;
  darkPlastic: THREE.MeshStandardMaterial;
  wheelRubber: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  teal: THREE.MeshStandardMaterial;
  fabric: THREE.MeshStandardMaterial;
  ball: THREE.MeshStandardMaterial;
  pei: THREE.MeshStandardMaterial;
  pcb: THREE.MeshStandardMaterial;
  solder: THREE.MeshStandardMaterial;
  leaf: THREE.MeshStandardMaterial;
  leafDark: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  kraft: THREE.MeshStandardMaterial;
  kraftDark: THREE.MeshStandardMaterial;
  bore: THREE.MeshStandardMaterial;
  glowAmber: THREE.MeshStandardMaterial;
  ledWarm: THREE.MeshStandardMaterial;
  glowTeal: THREE.MeshStandardMaterial;
  glowOrange: THREE.MeshStandardMaterial;
  screenLauncher: THREE.MeshStandardMaterial;
  screenPrinter: THREE.MeshStandardMaterial;
  screenMeter: THREE.MeshStandardMaterial;
}

function makeMaterials(): MatSet {
  const creamDouble = plastic(PALETTE.cream, 0.58);
  creamDouble.side = THREE.DoubleSide;
  return {
    woodTop: woodMaterial("oak", { roughness: 0.6, seed: 17 }),
    woodWalnut: woodMaterial("walnut", { roughness: 0.68, seed: 23 }),
    woodPine: woodMaterial("pine", { roughness: 0.66, seed: 31 }),
    green: standard(0x2c4942, { roughness: 0.5, metalness: 0.45 }),
    greenDark: standard(0x203530, { roughness: 0.55, metalness: 0.42 }),
    steel: metal(0x565c61, 0.36, 0.82),
    steelDark: metal(0x2b3034, 0.42, 0.72),
    blackMetal: metal(0x1f2427, 0.4, 0.68),
    brass: metal(PALETTE.brass, 0.34, 0.88),
    brassDark: metal(PALETTE.brassDark, 0.44, 0.82),
    cream: plastic(PALETTE.cream, 0.58),
    creamDim: plastic(PALETTE.creamDim, 0.66),
    creamDouble,
    orange: plastic(PALETTE.orange, 0.5),
    orangeDark: plastic(PALETTE.orangeDark, 0.56),
    amber: plastic(PALETTE.amber, 0.52),
    charcoal: plastic(0x1f2325, 0.7),
    darkPlastic: plastic(0x2a2f31, 0.66),
    wheelRubber: rubber(0x252423, 0.93),
    rubber: rubber(PALETTE.rubber),
    red: plastic(PALETTE.red, 0.6),
    teal: plastic(PALETTE.teal, 0.6),
    fabric: matte(0x3a5851, 0.96),
    ball: standard(0xf8f3e9, {
      roughness: 0.32,
      metalness: 0.0,
      emissive: 0xfff2dc,
      emissiveIntensity: 0.16,
    }),
    pei: standard(0xc79a52, { roughness: 0.42, metalness: 0.55 }),
    pcb: standard(PALETTE.pcb, { roughness: 0.58, metalness: 0.08 }),
    solder: metal(0xc8c4bb, 0.34, 0.8),
    leaf: matte(PALETTE.leaf, 0.72),
    leafDark: matte(PALETTE.leafDark, 0.76),
    terracotta: matte(0xb86a44, 0.82),
    soil: matte(0x2b2119, 0.96),
    kraft: kraftMaterial(5),
    kraftDark: kraftMaterial(11, "#9a764b"),
    bore: standard(0x0b0d0e, { roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }),
    glowAmber: glow(PALETTE.amberHot, 2.6),
    // warmer, slightly dimmer LED bar: keeps its amber hue instead of clipping to white
    ledWarm: glow(0xffb066, 1.45),
    glowTeal: glow(0x6fe0cf, 1.8),
    glowOrange: glow(PALETTE.orange, 2.1),
    screenLauncher: screenMaterial(launcherScreenTexture(), 0.9),
    screenPrinter: screenMaterial(printerScreenTexture(), 0.9),
    screenMeter: screenMaterial(meterScreenTexture(), 0.8),
  };
}

// ---------------------------------------------------------------------------
// A) Rolling test bench
// ---------------------------------------------------------------------------

function buildBench(M: MatSet): THREE.Group {
  const bench = group("right-bench");
  bench.userData.zone = "launcher";
  bench.userData.role = "rolling-test-bench";

  const {
    woodTop,
    woodWalnut,
    woodPine,
    green,
    greenDark,
    steel,
    steelDark,
    brass,
    brassDark,
    cream,
    creamDim,
    orange,
    orangeDark,
    charcoal,
    darkPlastic,
    wheelRubber,
    leaf,
    leafDark,
    terracotta,
    soil,
    ball: ballMat,
    screenMeter,
    kraft,
    red,
  } = M;

  addContactShadow(bench, 4.215, 0.95, 2.72, 2.16, 0.36);

  // ---- steel-and-oak top -------------------------------------------------
  bench.add(rbox(2.11, 0.07, 1.64, 0.018, woodTop, { name: "bench-top", position: [4.215, 0.925, 0.95] }, 4));
  // dark green steel band under the front lip
  bench.add(rbox(2.02, 0.02, 0.026, 0.006, greenDark, { position: [4.215, 0.887, 1.758] }));

  // ---- legs + foot collars ------------------------------------------------
  const legX = [3.3, 5.13] as const;
  const legZ = [0.27, 1.63] as const;
  for (const lx of legX) {
    for (const lz of legZ) {
      bench.add(rbox(0.062, 0.78, 0.062, 0.01, green, { position: [lx, 0.5, lz] }));
      bench.add(rbox(0.084, 0.032, 0.084, 0.008, steelDark, { position: [lx, 0.132, lz] }));
    }
  }

  // ---- aprons under the top ----------------------------------------------
  bench.add(rbox(1.9, 0.062, 0.046, 0.01, green, { position: [4.215, 0.862, 1.68] }));
  bench.add(rbox(1.9, 0.062, 0.046, 0.01, green, { position: [4.215, 0.862, 0.22] }));
  bench.add(rbox(0.046, 0.062, 1.42, 0.01, green, { position: [3.265, 0.862, 0.95] }));
  bench.add(rbox(0.046, 0.062, 1.42, 0.01, green, { position: [5.165, 0.862, 0.95] }));

  // brass apron bolts
  for (const bx of [3.36, 5.07]) {
    bench.add(cyl(0.008, 0.008, 0.008, brass, { position: [bx, 0.862, 1.705], rotation: [Math.PI / 2, 0, 0], radialSegments: 12, cast: false }));
  }
  for (const bz of [0.31, 1.59]) {
    bench.add(cyl(0.008, 0.008, 0.008, brass, { position: [5.19, 0.862, bz], rotation: [0, 0, Math.PI / 2], radialSegments: 12, cast: false }));
  }

  // ---- lower shelf --------------------------------------------------------
  bench.add(rbox(1.9, 0.032, 1.38, 0.01, woodWalnut, { position: [4.215, 0.378, 0.95] }));
  bench.add(rbox(0.04, 0.04, 1.42, 0.008, greenDark, { position: [3.3, 0.342, 0.95], cast: false }));
  bench.add(rbox(0.04, 0.04, 1.42, 0.008, greenDark, { position: [5.13, 0.342, 0.95], cast: false }));
  bench.add(rbox(1.88, 0.04, 0.04, 0.008, greenDark, { position: [4.215, 0.342, 0.27], cast: false }));
  bench.add(rbox(1.88, 0.04, 0.04, 0.008, greenDark, { position: [4.215, 0.342, 1.63], cast: false }));
  // cross braces on both ends
  for (const bx of [3.262, 5.168]) {
    addRod(bench, steelDark, [bx, 0.43, 0.34], [bx, 0.83, 1.56], 0.008, { cast: false });
    addRod(bench, steelDark, [bx, 0.43, 1.56], [bx, 0.83, 0.34], 0.008, { cast: false });
  }

  // ---- stuff on the lower shelf -------------------------------------------
  {
    // dark parts bin with coiled cable peeking out
    const bin = group("bench-shelf-bin");
    bin.position.set(3.7, 0.394, 0.86);
    bin.rotation.y = 0.06;
    bin.add(rbox(0.44, 0.2, 0.34, 0.02, darkPlastic, { position: [0, 0.1, 0] }));
    bin.add(rbox(0.46, 0.028, 0.36, 0.01, darkPlastic, { position: [0, 0.204, 0] }));
  addLabel(bin, sc("线材", "CABLE"), 0.2, 0.05, [0, 0.11, 0.172], { bg: "#efe3cf", fg: "#271f17", fontSize: 36 });
    bin.add(torus(0.07, 0.013, orange, { position: [0.05, 0.222, 0], rotation: [Math.PI / 2, 0, 0.2], radialSegments: 8, tubularSegments: 26 }));
    bench.add(bin);
  }
  {
    // orange steel toolbox
    const g = group("bench-shelf-toolbox");
    g.position.set(4.72, 0.394, 0.93);
    g.rotation.y = -0.08;
    g.add(rbox(0.38, 0.17, 0.24, 0.015, orangeDark, { position: [0, 0.085, 0] }));
    g.add(rbox(0.4, 0.045, 0.26, 0.012, orange, { position: [0, 0.19, 0] }));
    g.add(rbox(0.02, 0.035, 0.03, 0.005, charcoal, { position: [-0.06, 0.222, 0], cast: false }));
    g.add(rbox(0.02, 0.035, 0.03, 0.005, charcoal, { position: [0.06, 0.222, 0], cast: false }));
    g.add(rbox(0.14, 0.016, 0.032, 0.006, charcoal, { position: [0, 0.243, 0] }));
    g.add(rbox(0.024, 0.042, 0.014, 0.004, brass, { position: [-0.12, 0.148, 0.125], cast: false }));
    g.add(rbox(0.024, 0.042, 0.014, 0.004, brass, { position: [0.12, 0.148, 0.125], cast: false }));
  addLabel(g, sc("工具", "TOOLS"), 0.2, 0.05, [0, 0.075, 0.122], { bg: "#efe3cf", fg: "#271f17", fontSize: 36 });
    bench.add(g);
  }
  {
    // kraft box with spare 3D-printed parts
    const g = group("bench-shelf-box");
    g.position.set(3.44, 0.394, 1.33);
    g.rotation.y = 0.24;
    g.add(rbox(0.26, 0.15, 0.2, 0.01, kraft, { position: [0, 0.075, 0] }));
    g.add(box(0.05, 0.004, 0.202, creamDim, { position: [0, 0.152, 0], cast: false }));
  addLabel(g, sc("3D 打印件", "3D prints"), 0.17, 0.045, [0, 0.08, 0.102], { bg: "#efe3cf", fg: "#271f17", font: "hand", fontSize: 46, weight: 600 });
    bench.add(g);
  }
  // spare cable coils on the right side of the shelf
  bench.add(torus(0.058, 0.012, charcoal, { position: [5.02, 0.41, 1.33], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, tubularSegments: 26 }));
  bench.add(torus(0.055, 0.011, red, { position: [5.015, 0.425, 1.34], rotation: [Math.PI / 2, 0, 0.3], radialSegments: 8, tubularSegments: 26 }));

  // ---- casters (front pair with orange brake tabs) -------------------------
  const casters: Array<readonly [number, number, boolean]> = [
    [3.3, 0.27, false],
    [5.13, 0.27, false],
    [3.3, 1.63, true],
    [5.13, 1.63, true],
  ];
  for (const [lx, lz, locked] of casters) {
    bench.add(rbox(0.078, 0.014, 0.09, 0.006, steelDark, { position: [lx, 0.114, lz], cast: false }));
    bench.add(rbox(0.074, 0.022, 0.066, 0.008, steelDark, { position: [lx, 0.1, lz] }));
    bench.add(rbox(0.012, 0.068, 0.064, 0.005, steelDark, { position: [lx - 0.028, 0.066, lz], cast: false }));
    bench.add(rbox(0.012, 0.068, 0.064, 0.005, steelDark, { position: [lx + 0.028, 0.066, lz], cast: false }));
    bench.add(cyl(0.05, 0.05, 0.038, wheelRubber, { position: [lx, 0.05, lz], rotation: [0, 0, Math.PI / 2], radialSegments: 22 }));
    bench.add(cyl(0.02, 0.02, 0.044, brass, { position: [lx, 0.05, lz], rotation: [0, 0, Math.PI / 2], radialSegments: 12, cast: false }));
    if (locked) {
      bench.add(rbox(0.042, 0.012, 0.05, 0.004, orange, { position: [lx + 0.036, 0.093, lz + 0.03], rotation: [0, 0, -0.12] }));
    }
  }

  // ---- push handle on the right end ---------------------------------------
  addRod(bench, steel, [5.24, 0.862, 0.64], [5.305, 1.045, 0.64], 0.012, {});
  addRod(bench, steel, [5.24, 0.862, 1.26], [5.305, 1.045, 1.26], 0.012, {});
  addRod(bench, brass, [5.305, 1.045, 0.6], [5.305, 1.045, 1.3], 0.015, {});
  bench.add(sphere(0.018, brass, { position: [5.305, 1.045, 0.6], cast: false }, 14));
  bench.add(sphere(0.018, brass, { position: [5.305, 1.045, 1.3], cast: false }, 14));

  // ---- brass nameplate inlaid on the front edge of the top ----------------
  addLabel(bench, sc("试验台 01 · 发球机工位", "Bench 01 · Launcher station"), 0.44, 0.038, [4.215, 0.923, 1.7715], {
    bg: "#c9a468",
    fg: "#241a12",
    border: true,
    rule: "rgba(36,26,18,0.45)",
    fontSize: 36,
  });

  // =========================================================================
  // Things on the bench top (y = 0.96)
  // =========================================================================

  // ---- back-left: small potted plant --------------------------------------
  {
    const px = 3.39;
    const pz = 0.36;
    bench.add(cyl(0.062, 0.048, 0.1, terracotta, { position: [px, 1.01, pz] }));
    bench.add(cyl(0.066, 0.066, 0.016, terracotta, { position: [px, 1.054, pz] }));
    bench.add(cyl(0.056, 0.056, 0.006, soil, { position: [px, 1.062, pz], cast: false }));
    const leaves: Array<{ dx: number; dz: number; y: number; ry: number; tilt: number }> = [
      { dx: -0.075, dz: -0.035, y: 1.115, ry: 0.35, tilt: 0.35 },
      { dx: 0.06, dz: 0.015, y: 1.15, ry: -0.5, tilt: 0.3 },
      { dx: -0.01, dz: 0.07, y: 1.11, ry: 0.95, tilt: 0.42 },
      { dx: 0.075, dz: -0.05, y: 1.185, ry: -1.3, tilt: 0.38 },
      { dx: -0.025, dz: -0.075, y: 1.14, ry: 2.2, tilt: 0.4 },
    ];
    for (const l of leaves) {
      addRod(bench, leafDark, [px + l.dx * 0.3, 1.06, pz + l.dz * 0.3], [px + l.dx, l.y, pz + l.dz], 0.0035, { cast: false });
      bench.add(
        sphere(0.04, leaf, {
          position: [px + l.dx * 1.1, l.y + 0.01, pz + l.dz * 1.1],
          rotation: [l.tilt, l.ry, 0.12],
          scale: [1.4, 0.24, 0.72],
        })
      );
    }
  }

  // ---- left-mid: multimeter + probe leads ----------------------------------
  {
    const g = group("bench-multimeter");
    g.position.set(3.49, 0.96, 0.86);
    g.rotation.y = -0.38;
    g.add(rbox(0.116, 0.02, 0.19, 0.01, wheelRubber, { position: [0, 0.01, 0] }));
    g.add(rbox(0.102, 0.038, 0.176, 0.014, orange, { position: [0, 0.04, 0] }));
    g.add(rbox(0.088, 0.006, 0.152, 0.004, charcoal, { position: [0, 0.061, 0] }));
    g.add(plane(0.062, 0.036, screenMeter, { position: [0, 0.0646, -0.045], rotation: [-Math.PI / 2, 0, 0] }));
    g.add(cyl(0.023, 0.023, 0.012, charcoal, { position: [0, 0.068, 0.03], radialSegments: 20 }));
    g.add(box(0.004, 0.004, 0.018, orange, { position: [0.004, 0.0748, 0.037], rotation: [0, 0.35, 0], cast: false }));
    g.add(cyl(0.008, 0.008, 0.008, orange, { position: [-0.032, 0.066, 0.062], radialSegments: 12, cast: false }));
    g.add(cyl(0.008, 0.008, 0.008, steelDark, { position: [0.032, 0.066, 0.062], radialSegments: 12, cast: false }));
    bench.add(g);

    // red probe
    bench.add(cable([[3.552, 0.976, 0.93], [3.6, 0.968, 1.02], [3.63, 0.968, 1.09]], 0.0035, red, { name: "bench-probe-red-lead" }));
    addRod(bench, red, [3.63, 0.968, 1.09], [3.68, 0.968, 1.16], 0.0055, {});
    addRod(bench, steel, [3.68, 0.968, 1.16], [3.71, 0.968, 1.2], 0.0025, { cast: false });

    // black probe
    bench.add(cable([[3.49, 0.976, 0.94], [3.475, 0.968, 1.02], [3.5, 0.968, 1.07]], 0.0035, charcoal, { name: "bench-probe-black-lead" }));
    addRod(bench, charcoal, [3.5, 0.968, 1.07], [3.53, 0.968, 1.14], 0.0055, {});
    addRod(bench, steel, [3.53, 0.968, 1.14], [3.55, 0.968, 1.18], 0.0025, { cast: false });
  }

  // ---- left: tape rolls -----------------------------------------------------
  bench.add(torus(0.043, 0.017, creamDim, { position: [3.4, 0.977, 1.21], rotation: [Math.PI / 2, 0, 0], radialSegments: 10, tubularSegments: 28 }));
  bench.add(cyl(0.024, 0.024, 0.03, cream, { position: [3.4, 0.977, 1.21], radialSegments: 18, cast: false }));
  bench.add(torus(0.037, 0.014, M.teal, { position: [3.43, 1.007, 1.23], rotation: [Math.PI / 2, 0, 0], radialSegments: 10, tubularSegments: 26 }));

  // ---- front-left: screwdrivers, tweezers, loose screws --------------------
  const addScrewdriver = (x: number, z: number, angle: number, handleMat: THREE.Material): void => {
    const g = group("bench-screwdriver");
    g.position.set(x, 0.971, z);
    g.rotation.y = angle;
    g.add(cyl(0.011, 0.013, 0.078, handleMat, { position: [0, 0, -0.02], rotation: [Math.PI / 2, 0, 0], radialSegments: 12 }));
    g.add(cyl(0.0065, 0.0065, 0.012, brass, { position: [0, 0, 0.024], rotation: [Math.PI / 2, 0, 0], radialSegments: 12, cast: false }));
    g.add(cyl(0.0035, 0.0035, 0.1, steel, { position: [0, 0, 0.078], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, cast: false }));
    g.add(cyl(0.0015, 0.004, 0.016, steel, { position: [0, 0, 0.134], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, cast: false }));
    bench.add(g);
  };
  addScrewdriver(3.36, 1.4, 0.35, orange);
  addScrewdriver(3.49, 1.39, -0.32, M.teal);

  {
    const g = group("bench-tweezers");
    g.position.set(3.62, 0.964, 1.45);
    g.rotation.y = 0.85;
    g.add(box(0.004, 0.004, 0.11, steel, { position: [-0.004, 0, 0], rotation: [0, -0.07, 0], cast: false }));
    g.add(box(0.004, 0.004, 0.11, steel, { position: [0.004, 0, 0], rotation: [0, 0.07, 0], cast: false }));
    g.add(box(0.016, 0.007, 0.014, brass, { position: [0, 0, -0.052], cast: false }));
    bench.add(g);
  }
  for (const [sx, sz, sr] of [[3.6, 1.34, 0.4], [3.65, 1.36, 1.1], [3.62, 1.39, 0.2]] as const) {
    bench.add(cyl(0.0045, 0.0045, 0.007, brass, { position: [sx, 0.9635, sz], rotation: [0, 0, sr], radialSegments: 8, cast: false }));
  }

  // ---- wooden tray with 5 ping-pong balls ---------------------------------
  bench.add(rbox(0.26, 0.022, 0.16, 0.01, woodPine, { position: [3.84, 0.971, 1.32] }));
  bench.add(rbox(0.22, 0.006, 0.12, 0.004, M.teal, { position: [3.84, 0.984, 1.32], cast: false }));
  for (const [bx, bz] of [
    [3.77, 1.3],
    [3.84, 1.3],
    [3.91, 1.3],
    [3.805, 1.355],
    [3.875, 1.355],
  ] as const) {
    addBall(bench, ballMat, [bx, 1.016, bz], "pingpong-ball-tray");
  }
  // one ball rolled away from the tray
  addBall(bench, ballMat, [4.01, 0.988, 1.15], "pingpong-ball-loose");

  // ---- STM32 dev board + USB cable + note ---------------------------------
  {
    const g = group("bench-stm32");
    g.position.set(4.62, 0.96, 1.08);
    g.rotation.y = 0.16;
    g.add(rbox(0.15, 0.008, 0.07, 0.003, M.pcb, { position: [0, 0.004, 0] }));
    g.add(box(0.11, 0.012, 0.009, charcoal, { position: [0, 0.014, 0.026] }));
    g.add(box(0.11, 0.012, 0.009, charcoal, { position: [0, 0.014, -0.026] }));
    g.add(rbox(0.032, 0.006, 0.032, 0.002, charcoal, { position: [-0.02, 0.011, 0] }));
    g.add(rbox(0.022, 0.012, 0.018, 0.003, M.solder, { position: [0.068, 0.008, 0] }));
    g.add(sphere(0.004, M.glowTeal, { position: [0.035, 0.012, 0.018], cast: false, receive: false }, 10));
    g.add(
      labelMesh("STM32", 0.04, 0.013, {
        transparent: true,
        fg: "#f3ead9",
        font: "mono",
        fontSize: 46,
        weight: 700,
        position: [0.02, 0.0094, -0.006],
        rotation: [-Math.PI / 2, 0, 0],
      })
    );
    bench.add(g);
    bench.add(
      cable(
        [[4.695, 0.974, 1.08], [4.755, 0.97, 1.125], [4.745, 0.97, 1.04], [4.66, 0.972, 0.985], [4.56, 0.978, 0.93], [4.49, 0.991, 0.885]],
        0.0035,
        M.teal,
        { name: "bench-stm32-usb", tension: 0.45 }
      )
    );
  }
  addLabel(bench, sc("发球机 v0.3", "Launcher v0.3"), 0.15, 0.036, [4.67, 0.9625, 0.94], {
    bg: "#efe3cf",
    fg: "#271f17",
    font: "hand",
    fontSize: 48,
    weight: 600,
    rotation: [-Math.PI / 2, 0, 0.08],
  });

  // ---- robot arm pad (ANCHORS.robotArmSpot) --------------------------------
  {
    const pad = group("robot-arm-pad");
    pad.position.set(ANCHORS.robotArmSpot[0], TABLE_Y, ANCHORS.robotArmSpot[2]);
    pad.add(rbox(0.28, 0.014, 0.28, 0.01, steelDark, { position: [0, 0.007, 0] }));
    pad.add(torus(0.098, 0.0035, brass, { position: [0, 0.0155, 0], rotation: [Math.PI / 2, 0, 0], radialSegments: 6, tubularSegments: 40 }));
    for (const [cx, cz] of [[-0.118, -0.118], [0.118, -0.118], [-0.118, 0.118], [0.118, 0.118]] as const) {
      pad.add(rbox(0.034, 0.006, 0.034, 0.004, brass, { position: [cx, 0.016, cz], cast: false }));
    }
  addLabel(pad, sc("SCULTA 工位 · ARM", "SCULTA station · ARM"), 0.2, 0.036, [0, 0.0025, 0.236], {
      bg: "#efe3cf",
      fg: "#271f17",
      fontSize: 34,
      rotation: [-Math.PI / 2, 0, 0],
    });
    bench.add(pad);
  }

  // ---- back-right: 2-drawer parts cabinet ---------------------------------
  {
    const g = group("bench-parts-cabinet");
    g.position.set(4.92, TABLE_Y, 0.42);
    g.rotation.y = -0.14;
    g.add(rbox(0.26, 0.21, 0.2, 0.012, greenDark, { position: [0, 0.105, 0] }));
    g.add(rbox(0.27, 0.02, 0.21, 0.008, green, { position: [0, 0.216, 0] }));
    g.add(rbox(0.22, 0.075, 0.02, 0.008, cream, { position: [0, 0.148, 0.105] }));
    g.add(rbox(0.22, 0.075, 0.02, 0.008, cream, { position: [0, 0.064, 0.105] }));
    g.add(rbox(0.06, 0.012, 0.016, 0.005, brass, { position: [0, 0.126, 0.122], cast: false }));
    g.add(rbox(0.06, 0.012, 0.016, 0.005, brass, { position: [0, 0.042, 0.122], cast: false }));
  addLabel(g, sc("STM32 · 模块", "STM32 · module"), 0.13, 0.026, [0, 0.166, 0.1164], { bg: "#efe3cf", fg: "#271f17", fontSize: 36 });
  addLabel(g, sc("螺丝 · 端子", "Screws · terminals"), 0.13, 0.026, [0, 0.082, 0.1164], { bg: "#efe3cf", fg: "#271f17", fontSize: 36 });
    bench.add(g);
  }

  // ---- back-centre-right: small kraft box ---------------------------------
  {
    const g = group("bench-kraft-box");
    g.position.set(4.58, TABLE_Y, 0.39);
    g.rotation.y = 0.22;
    g.add(rbox(0.22, 0.13, 0.17, 0.008, kraft, { position: [0, 0.065, 0] }));
    g.add(box(0.05, 0.004, 0.172, creamDim, { position: [0, 0.132, 0], cast: false }));
  addLabel(g, sc("舵机 · 电机", "Servos · motors"), 0.14, 0.038, [0, 0.072, 0.087], { bg: "#efe3cf", fg: "#271f17", font: "hand", fontSize: 44, weight: 600 });
    bench.add(g);
  }

  // ---- back-right: spare cable coil + spare servo --------------------------
  bench.add(torus(0.052, 0.011, charcoal, { position: [5.08, 0.972, 0.66], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, tubularSegments: 26 }));
  bench.add(torus(0.05, 0.01, M.teal, { position: [5.07, 0.988, 0.67], rotation: [Math.PI / 2, 0, 0.2], radialSegments: 8, tubularSegments: 26 }));
  {
    const g = group("bench-spare-servo");
    g.position.set(5.05, TABLE_Y, 0.9);
    g.rotation.y = -0.3;
    g.add(rbox(0.075, 0.046, 0.075, 0.01, charcoal, { position: [0, 0.023, 0] }));
    g.add(cyl(0.028, 0.028, 0.012, orange, { position: [0, 0.052, 0], radialSegments: 18 }));
    g.add(cyl(0.007, 0.007, 0.008, brass, { position: [0, 0.061, 0], radialSegments: 10, cast: false }));
    bench.add(g);
  }

  return bench;
}

// ---------------------------------------------------------------------------
// A2) DIY ping-pong launcher prototype
// ---------------------------------------------------------------------------

function buildLauncher(M: MatSet): THREE.Group {
  const launcher = group("launcher");
  launcher.userData.zone = "launcher";
  launcher.userData.role = "ping-pong-launcher-prototype";
  launcher.userData.launchDir = LAUNCH_DIR.clone();
  launcher.userData.ballRadius = BALL_RADIUS;
  launcher.userData.headPivot = HEAD_PIVOT.toArray();
  launcher.userData.wheelSpinAxis = "x";

  const {
    cream,
    creamDim,
    creamDouble,
    orange,
    orangeDark,
    amber,
    green,
    greenDark,
    steel,
    steelDark,
    brass,
    brassDark,
    charcoal,
    darkPlastic,
    wheelRubber,
    bore,
    ball: ballMat,
    pcb: pcbMat,
    solder,
    screenLauncher,
  } = M;

  // ---- base plinth ---------------------------------------------------------
  const base = group("launcher-base");
  base.position.set(...LAUNCHER_BASE_POS);
  {
    base.add(cyl(0.198, 0.207, 0.022, greenDark, { position: [0, 0.011, 0], radialSegments: 36 }));
    base.add(cyl(0.19, 0.203, 0.058, cream, { position: [0, 0.051, 0], radialSegments: 36 }));
    base.add(cyl(0.155, 0.168, 0.016, creamDim, { position: [0, 0.088, 0], radialSegments: 32 }));
    base.add(torus(0.194, 0.007, orange, { position: [0, 0.028, 0], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, tubularSegments: 44 }));
    for (const a of [0.7, 2.3, 3.9, 5.5]) {
      base.add(
        rbox(0.06, 0.018, 0.028, 0.006, orange, {
          position: [Math.sin(a) * 0.2, 0.03, Math.cos(a) * 0.2],
          rotation: [0, a, 0],
        })
      );
    }
    for (const a of [0.785, 2.356, 3.927, 5.498]) {
      base.add(cyl(0.009, 0.009, 0.008, brass, { position: [Math.sin(a) * 0.132, 0.099, Math.cos(a) * 0.132], radialSegments: 10, cast: false }));
    }
    const badgeA = 0.95;
    addLabel(base, "001", 0.072, 0.024, [Math.sin(badgeA) * 0.203, 0.05, Math.cos(badgeA) * 0.203], {
      bg: "#d8612a",
      fg: "#f7f0e2",
      font: "mono",
      fontSize: 64,
      weight: 700,
      rotation: [0, badgeA, 0],
    });
    launcher.add(base);
  }

  // ---- turntable + pitch yoke (launcher root, world coords) ----------------
  const yoke = group("launcher-yoke");
  launcher.add(yoke);
  {
    yoke.add(cyl(0.134, 0.14, 0.022, steelDark, { position: [4.28, 1.062, 0.82], radialSegments: 32 }));
    yoke.add(cyl(0.142, 0.142, 0.028, cream, { position: [4.28, 1.086, 0.82], radialSegments: 32 }));
    yoke.add(torus(0.136, 0.004, brass, { position: [4.28, 1.101, 0.82], rotation: [Math.PI / 2, 0, 0], radialSegments: 6, tubularSegments: 40 }));
    yoke.add(box(0.032, 0.006, 0.012, orange, { position: [4.28, 1.102, 0.951], cast: false }));
    // green yoke saddle + orange horn
    yoke.add(rbox(0.3, 0.04, 0.12, 0.012, green, { position: [4.28, 1.118, 0.86] }));
    yoke.add(rbox(0.13, 0.09, 0.11, 0.016, charcoal, { position: [4.28, 1.175, 0.84] }));
    yoke.add(cyl(0.032, 0.032, 0.014, orange, { position: [4.28, 1.228, 0.85], radialSegments: 20 }));
    yoke.add(cyl(0.008, 0.008, 0.008, brass, { position: [4.28, 1.238, 0.85], radialSegments: 10, cast: false }));
    // pitch servo tucked behind the right yoke arm
    yoke.add(rbox(0.045, 0.065, 0.07, 0.008, charcoal, { position: [4.36, 1.235, 0.795] }));
    yoke.add(cyl(0.018, 0.018, 0.012, orange, { position: [4.36, 1.273, 0.795], radialSegments: 16 }));
    // yoke arms
    for (const ax of [4.155, 4.405]) {
      yoke.add(rbox(0.028, 0.245, 0.075, 0.01, green, { position: [ax, 1.2525, 0.87] }));
    }
    yoke.add(rbox(0.008, 0.1, 0.05, 0.004, orange, { position: [4.139, 1.25, 0.87], cast: false }));
    yoke.add(rbox(0.008, 0.1, 0.05, 0.004, orange, { position: [4.421, 1.25, 0.87], cast: false }));
    // brass pivot bolts
    yoke.add(cyl(0.016, 0.016, 0.022, brass, { position: [4.134, 1.36, 0.87], rotation: [0, 0, Math.PI / 2], radialSegments: 16 }));
    yoke.add(cyl(0.016, 0.016, 0.022, brass, { position: [4.426, 1.36, 0.87], rotation: [0, 0, Math.PI / 2], radialSegments: 16 }));
    // servo lead down to the base
    yoke.add(cable([[4.335, 1.165, 0.885], [4.37, 1.12, 0.9], [4.42, 1.08, 0.87], [4.43, 1.045, 0.84]], 0.005, M.teal, { name: "launcher-servo-lead" }));
  }

  // ---- pitching launch head -------------------------------------------------
  const head = group("launcher-head");
  launcher.add(head);
  head.position.copy(HEAD_PIVOT);
  head.lookAt(HEAD_PIVOT.clone().add(LAUNCH_DIR));
  head.userData.launchDir = LAUNCH_DIR.clone();

  {
    // rear housing (motor / gearbox)
    head.add(rbox(0.19, 0.15, 0.19, 0.035, cream, { position: [0, 0, -0.055] }));
    head.add(rbox(0.125, 0.018, 0.11, 0.008, orange, { position: [0, 0.079, -0.065] }));
    head.add(cyl(0.007, 0.007, 0.006, brass, { position: [-0.045, 0.091, -0.065], radialSegments: 10, cast: false }));
    head.add(cyl(0.007, 0.007, 0.006, brass, { position: [0.045, 0.091, -0.065], radialSegments: 10, cast: false }));
    // ---------------------------------------------------------------------
    // Two-wheel friction drive — the honest version.
    //
    // Both motors lie HORIZONTALLY (their axes run along local X, pointing at
    // the viewer side of the head). The two rubber wheels sit ABOVE and BELOW
    // the ball channel, offset slightly in Z so the ball can drop in from the
    // hopper. Their rims squeeze the ball; spinning them in opposite directions
    // throws it forward out of the round barrel. Nothing is standing upright.
    // ---------------------------------------------------------------------
    head.add(rbox(0.18, 0.028, 0.2, 0.01, charcoal, { position: [0, -0.118, 0.2], name: "launcher-under-tray" }));
    head.add(box(0.14, 0.008, 0.026, orange, { position: [0, -0.104, 0.292], cast: false }));

    // Open motor mount: a small rear bracket + two arms. Deliberately NOT a
    // big side plate, so the rubber wheels stay visible around the motor cans.
    head.add(rbox(0.036, 0.16, 0.036, 0.008, charcoal, { position: [0.084, 0, 0.088], name: "launcher-motor-bracket" }));
    // orange marker sits 2 mm proud of the bracket's front face (same depth as
    // the bracket used to make the two front faces coplanar → z-fighting)
    head.add(box(0.03, 0.012, 0.036, orange, { position: [0.086, 0, 0.09], cast: false }));
    for (const [yS, zM] of [
      [1, 0.2],
      [-1, 0.2],
    ] as const) {
      addRod(head, charcoal, [0.086, yS * 0.058, 0.1], [0.112, yS * 0.058, zM - 0.046], 0.013, { name: "launcher-motor-arm" });
      addRod(head, brass, [0.112, yS * 0.058, zM - 0.046], [0.122, yS * 0.058, zM - 0.022], 0.009, { cast: false });
    }

    const buildWheel = (ySign: 1 | -1, z: number, name: string): THREE.Group => {
      const w = group(name);
      w.position.set(0, ySign * 0.058, z);
      w.userData.spinAxis = "x";
      w.userData.place = ySign > 0 ? "top" : "bottom";
      // rubber tyre (axis X): rotation.z = +90deg maps cylinder Y axis onto X
      w.add(cyl(0.052, 0.052, 0.042, wheelRubber, { rotation: [0, 0, Math.PI / 2], radialSegments: 28 }));
      // orange hub + brass shaft cap
      w.add(cyl(0.026, 0.026, 0.046, orange, { rotation: [0, 0, Math.PI / 2], radialSegments: 20 }));
      w.add(cyl(0.011, 0.011, 0.06, brass, { rotation: [0, 0, Math.PI / 2], radialSegments: 14, cast: false }));
      // cream grip lugs on both faces make the spin readable
      for (const face of [1, -1]) {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.35;
          w.add(
            rbox(0.008, 0.02, 0.014, 0.003, cream, {
              position: [face * 0.023, Math.sin(a) * 0.038, Math.cos(a) * 0.038],
              rotation: [Math.PI / 2 - a, 0, 0],
              cast: false,
            })
          );
        }
      }
      return w;
    };
    head.add(buildWheel(1, 0.2, "launcher-wheel-top"));
    head.add(buildWheel(-1, 0.2, "launcher-wheel-bottom"));

    // two horizontal motors on the +X side, coaxial with the wheels
    const buildMotor = (ySign: 1 | -1, z: number, name: string, label: string): THREE.Group => {
      const m = group(name);
      m.position.set(0.172, ySign * 0.058, z);
      m.userData.spinAxis = "x";
      // can body along X
      m.add(cyl(0.028, 0.028, 0.122, steelDark, { rotation: [0, 0, Math.PI / 2], radialSegments: 24 }));
      // cooling bands
      for (const bx of [-0.04, -0.015, 0.01]) {
        m.add(torus(0.029, 0.0026, charcoal, { position: [bx, 0, 0], rotation: [0, Math.PI / 2, 0], radialSegments: 6, tubularSegments: 28, cast: false }));
      }
      // orange end bell + brass terminal
      m.add(cyl(0.029, 0.026, 0.026, orange, { position: [0.062, 0, 0], rotation: [0, 0, Math.PI / 2], radialSegments: 22 }));
      m.add(cyl(0.008, 0.008, 0.018, brass, { position: [0.082, 0, 0], rotation: [0, 0, Math.PI / 2], radialSegments: 12, cast: false }));
      // driveshaft back toward the wheel
      m.add(cyl(0.0065, 0.0065, 0.1, brass, { position: [-0.11, 0, 0], rotation: [0, 0, Math.PI / 2], radialSegments: 12, cast: false }));
      // little motor label on top of the can
      addLabel(m, label, 0.042, 0.02, [0.0, 0.0292, 0], {
        bg: "#d8612a",
        fg: "#f7f0e2",
        font: "mono",
        fontSize: 64,
        weight: 700,
        rotation: [-Math.PI / 2, 0, 0],
      });
      return m;
    };
    head.add(buildMotor(1, 0.2, "launcher-motor-top", "M1"));
    head.add(buildMotor(-1, 0.2, "launcher-motor-bottom", "M2"));

    // motor leads tucked back toward the base
    head.add(cable([[0.235, 0.058, 0.2], [0.25, 0.02, 0.12], [0.21, -0.04, 0.03], [0.1, -0.085, -0.02]], 0.004, M.teal, { name: "launcher-motor-lead-1" }));
    head.add(cable([[0.235, -0.058, 0.2], [0.25, -0.09, 0.14], [0.2, -0.12, 0.06], [0.1, -0.13, -0.01]], 0.004, M.teal, { name: "launcher-motor-lead-2" }));

    // Rear feed channel ON the horizontal centreline: balls drop from the
    // hopper throat behind the wheels and are pushed straight into the nip
    // between the two wheels; the wheels squeeze them forward through the
    // barrel and out of the round muzzle. No tube over the top.
    head.add(box(0.086, 0.018, 0.15, charcoal, { position: [0, -0.037, 0.09], name: "launcher-feed-floor" }));
    for (const sx of [-0.042, 0.042]) {
      head.add(box(0.012, 0.036, 0.15, cream, { position: [sx, -0.014, 0.09], name: "launcher-feed-rail" }));
      head.add(box(0.014, 0.006, 0.11, orange, { position: [sx, 0.005, 0.1], cast: false }));
    }
    // hopper throat hanging down at the rear of the gap
    head.add(cyl(0.033, 0.037, 0.085, cream, { position: [0, 0.03, 0.085], radialSegments: 24, openEnded: true, name: "launcher-feed-throat" }));
    head.add(torus(0.035, 0.005, brass, { position: [0, 0.072, 0.085], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, tubularSegments: 28, cast: false }));
    // two queued balls waiting behind the nip (visual feed line)
    addBall(head, ballMat, [0, 0.002, 0.078], "pingpong-ball-feed");
    addBall(head, ballMat, [0, 0.002, 0.128], "pingpong-ball-feed");
    // low exit rails keep the ball centred on its way from the nip into the barrel
    for (const sx of [-0.042, 0.042]) {
      head.add(box(0.01, 0.024, 0.11, cream, { position: [sx, -0.03, 0.25], cast: false }));
    }

    // front collar + barrel + bore
    head.add(rbox(0.14, 0.1, 0.09, 0.026, cream, { position: [0, 0, 0.3] }));
    head.add(rbox(0.04, 0.012, 0.07, 0.004, orange, { position: [0, 0.055, 0.3] }));
    head.add(cyl(0.008, 0.008, 0.012, brass, { position: [-0.072, 0, 0.3], rotation: [0, 0, Math.PI / 2], radialSegments: 10, cast: false }));
    head.add(cyl(0.008, 0.008, 0.012, brass, { position: [0.072, 0, 0.3], rotation: [0, 0, Math.PI / 2], radialSegments: 10, cast: false }));
    head.add(cyl(0.04, 0.046, 0.14, cream, { position: [0, 0, 0.37], rotation: [Math.PI / 2, 0, 0], radialSegments: 24 }));
    head.add(torus(0.043, 0.007, orange, { position: [0, 0, 0.332], radialSegments: 8, tubularSegments: 32 }));
    head.add(torus(0.04, 0.005, brass, { position: [0, 0, 0.441], radialSegments: 8, tubularSegments: 32 }));
    head.add(cyl(0.03, 0.032, 0.14, bore, { position: [0, 0, 0.37], rotation: [Math.PI / 2, 0, 0], radialSegments: 20, openEnded: true, cast: false }));
    head.add(cyl(0.033, 0.033, 0.008, bore, { position: [0, 0, 0.3], rotation: [Math.PI / 2, 0, 0], radialSegments: 20, cast: false }));

    // hopper feed neck + brass collar + struts (moved forward so the hopper
    // drops balls straight into the rear feed channel behind the wheels)
    head.add(cyl(0.05, 0.056, 0.075, creamDim, { position: [0, 0.103, 0.085], radialSegments: 24 }));
    head.add(torus(0.055, 0.006, brass, { position: [0, 0.137, 0.085], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, tubularSegments: 32 }));
    for (const sx of [-0.086, 0.086]) {
      addRod(head, brass, [sx, 0.062, 0.04], [sx * 0.82, 0.185, 0.085], 0.0055, { cast: false });
    }
  }

  // ---- hopper with balls (child of the head so it pitches with it) ---------
  const hopper = group("launcher-hopper");
  hopper.position.set(0, 0.135, 0.085);
  hopper.userData.zone = "launcher";
  hopper.userData.ballCount = 5;
  head.add(hopper);
  {
    hopper.add(cyl(0.115, 0.055, 0.145, creamDouble, { position: [0, 0.0725, 0], radialSegments: 28, openEnded: true }));
    hopper.add(cyl(0.055, 0.055, 0.012, charcoal, { position: [0, 0.006, 0], radialSegments: 20, cast: false }));
    hopper.add(torus(0.116, 0.009, orange, { position: [0, 0.145, 0], rotation: [Math.PI / 2, 0, 0], radialSegments: 10, tubularSegments: 42 }));
    hopper.add(torus(0.058, 0.007, brass, { position: [0, 0.014, 0], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, tubularSegments: 34 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      addRod(
        hopper,
        orange,
        [Math.sin(a) * 0.117, 0.146, Math.cos(a) * 0.117],
        [Math.sin(a) * 0.06, 0.012, Math.cos(a) * 0.06],
        0.0048,
        { cast: false }
      );
    }
    // 5 white balls piled in the funnel
    const positions: Vec3[] = [
      [0, 0.062, 0.044],
      [-0.038, 0.062, -0.022],
      [0.038, 0.062, -0.022],
      [0.055, 0.112, 0],
      [-0.055, 0.112, 0],
    ];
    for (const p of positions) addBall(hopper, ballMat, p, "pingpong-ball-hopper");
  }

  // ---- muzzle marker (Object3D, at the barrel exit) -------------------------
  const muzzle = new THREE.Object3D();
  muzzle.name = "launcher-muzzle";
  muzzle.position.set(0, 0, MUZZLE_LOCAL_Z);
  muzzle.userData.zone = "launcher";
  muzzle.userData.launchDir = LAUNCH_DIR.clone();
  muzzle.userData.ballRadius = BALL_RADIUS;
  head.add(muzzle);

  // ---- control console on the table in front of the base -------------------
  {
    const g = group("launcher-console");
    // Square to the bench/room (no yaw) and tilted back just enough to read:
    // the old 0.24 rad yaw made the console look crooked, especially in
    // first-person when standing right in front of it.
    g.position.set(4.28, 1.06, 1.12);
    g.rotation.set(-0.46, 0, 0);
    // Widened console: screen + MODE / PITCH / YAW columns + FIRE button.
    g.add(rbox(0.5, 0.165, 0.055, 0.02, cream, {}));
    g.add(rbox(0.48, 0.145, 0.012, 0.01, charcoal, { position: [0, 0, 0.026] }));
    g.add(plane(0.24, 0.135, screenLauncher, { position: [-0.105, 0, 0.0328], name: "launcher-screen" }));
    // Gamepad-style D-pad (aim): ↑ pitch up / ↓ pitch down / ← yaw left / → yaw right.
    for (const [kx, ky, glyph, control, nm] of [
      [0.078, 0.034, "▲", "pitch-up", "aim-up"],
      [0.078, -0.026, "▼", "pitch-down", "aim-down"],
      [0.052, 0.004, "◀", "yaw-left", "aim-left"],
      [0.104, 0.004, "▶", "yaw-right", "aim-right"],
    ] as const) {
      g.add(cyl(0.015, 0.017, 0.022, charcoal, { position: [kx, ky, 0.043], rotation: [Math.PI / 2, 0, 0], radialSegments: 20, cast: true }));
      g.add(cyl(0.011, 0.012, 0.013, orange, { position: [kx, ky, 0.057], rotation: [Math.PI / 2, 0, 0], radialSegments: 20, cast: false }));
      g.add(
        labelMesh(glyph, 0.017, 0.015, {
          transparent: true,
          fg: "#f7f0e2",
          font: "sans",
          fontSize: 78,
          weight: 700,
          padding: 0,
          name: `launcher-key-${nm}`,
        }).translateX(kx).translateY(ky).translateZ(0.065)
      );
    }
    g.add(
      labelMesh("AIM", 0.028, 0.011, {
        transparent: true,
        fg: "rgba(243,234,217,0.62)",
        font: "mono",
        fontSize: 36,
        weight: 600,
        padding: 0,
      }).translateX(0.078).translateY(0.062).translateZ(0.034)
    );
    // Separate MODE column (▲ prev / ▼ next).
    for (const [ky, glyph, dir] of [
      [0.036, "▲", "up"],
      [-0.03, "▼", "down"],
    ] as const) {
      g.add(cyl(0.015, 0.017, 0.022, charcoal, { position: [0.148, ky, 0.043], rotation: [Math.PI / 2, 0, 0], radialSegments: 20, cast: true }));
      g.add(cyl(0.011, 0.012, 0.013, orange, { position: [0.148, ky, 0.057], rotation: [Math.PI / 2, 0, 0], radialSegments: 20, cast: false }));
      g.add(
        labelMesh(glyph, 0.017, 0.015, {
          transparent: true,
          fg: "#f7f0e2",
          font: "sans",
          fontSize: 78,
          weight: 700,
          padding: 0,
          name: `launcher-key-mode-${dir}`,
        }).translateX(0.148).translateY(ky).translateZ(0.065)
      );
    }
    g.add(
      labelMesh("MODE", 0.032, 0.011, {
        transparent: true,
        fg: "rgba(243,234,217,0.62)",
        font: "mono",
        fontSize: 36,
        weight: 600,
        padding: 0,
      }).translateX(0.148).translateY(0.062).translateZ(0.034)
    );
    // Right: raised FIRE button (发射), vertically aligned with the D-pad and
    // MODE columns (all centred on y ≈ 0.004) and centred in its own gap.
    g.add(cyl(0.019, 0.021, 0.01, brass, { position: [0.202, 0.004, 0.041], rotation: [Math.PI / 2, 0, 0], radialSegments: 26, cast: true }));
    g.add(cyl(0.017, 0.019, 0.023, charcoal, { position: [0.202, 0.004, 0.055], rotation: [Math.PI / 2, 0, 0], radialSegments: 24, cast: true }));
    g.add(cyl(0.013, 0.0145, 0.015, orange, { position: [0.202, 0.004, 0.07], rotation: [Math.PI / 2, 0, 0], radialSegments: 24, cast: false }));
    g.add(
  labelMesh(sc("发射", "FIRE"), 0.024, 0.013, {
        transparent: true,
        fg: "#1c130d",
        font: "sans",
        fontSize: 60,
        weight: 700,
        padding: 0,
        name: "launcher-key-fire",
      }).translateX(0.202).translateY(0.004).translateZ(0.0785)
    );
    g.add(
      labelMesh("FIRE ▶", 0.036, 0.011, {
        transparent: true,
        fg: "rgba(243,234,217,0.62)",
        font: "mono",
        fontSize: 38,
        weight: 600,
        padding: 0,
      }).translateX(0.202).translateY(0.062).translateZ(0.034)
    );
    g.add(sphere(0.0045, M.glowTeal, { position: [0.202, -0.044, 0.038], cast: false, receive: false }, 10));
    g.add(sphere(0.004, M.glowAmber, { position: [0.148, -0.056, 0.038], cast: false, receive: false }, 10));
    // Clickable 3D controls: MODE ▲/▼, PITCH ▲/▼, YAW ◀/▶, FIRE. Generous
    // invisible hit boxes so they can be clicked in first-person too.
    const controlHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    const addControlHit = (name: string, control: string, pos: [number, number, number], size: [number, number, number]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), controlHitMat);
      m.name = name;
      m.position.set(pos[0], pos[1], pos[2]);
      m.userData.launchControl = control;
      m.renderOrder = -1;
      m.frustumCulled = false;
      g.add(m);
    };
    addControlHit("launcher-hit-prev", "prev", [0.148, 0.036, 0.06], [0.048, 0.044, 0.06]);
    addControlHit("launcher-hit-next", "next", [0.148, -0.03, 0.06], [0.048, 0.044, 0.06]);
    addControlHit("launcher-hit-pitch-up", "pitch-up", [0.078, 0.034, 0.06], [0.046, 0.042, 0.06]);
    addControlHit("launcher-hit-pitch-down", "pitch-down", [0.078, -0.026, 0.06], [0.046, 0.042, 0.06]);
    addControlHit("launcher-hit-yaw-left", "yaw-left", [0.052, 0.004, 0.06], [0.044, 0.046, 0.06]);
    addControlHit("launcher-hit-yaw-right", "yaw-right", [0.104, 0.004, 0.06], [0.044, 0.046, 0.06]);
    addControlHit("launcher-hit-fire", "fire", [0.202, 0.004, 0.064], [0.066, 0.066, 0.072]);
    launcher.add(g);
    // wedge stand + link cable
    launcher.add(rbox(0.36, 0.05, 0.08, 0.012, charcoal, { position: [4.28, 0.985, 1.1] }));
    launcher.add(cable([[4.11, 1.01, 1.13], [4.055, 0.985, 1.1], [4.04, 0.972, 1.02], [4.08, 0.98, 0.96], [4.12, 0.992, 0.925]], 0.005, M.teal, { name: "launcher-console-cable" }));
  }

  // ---- power cable: base -> over the bench back edge -> floor -> power strip
  benchPowerCable(launcher, charcoal);

  return launcher;
}

/** Power lead from the launcher base, over the back edge of the bench, to the floor strip. */
function benchPowerCable(parent: THREE.Object3D, material: THREE.Material): void {
  const pts: Vec3[] = [
    [4.46, 1.0, 0.92],
    [4.6, 0.976, 0.86],
    [4.82, 0.972, 0.8],
    [4.96, 0.971, 0.78],
    [5.1, 0.972, 0.72],
    [5.16, 0.972, 0.6],
    [5.19, 0.97, 0.4],
    [5.21, 0.968, 0.22],
    [5.22, 0.9, 0.1],
    [5.23, 0.6, 0.08],
    [5.24, 0.2, 0.05],
    [5.25, 0.035, -0.15],
    [5.27, 0.025, -0.55],
    [5.28, 0.025, -1.05],
    [5.22, 0.025, -1.45],
    [5.1, 0.045, -1.68],
    [5.06, 0.055, -1.74],
  ];
  parent.add(cable(pts, 0.008, material, { name: "bench-power-cable", tension: 0.42 }));
}

// ---------------------------------------------------------------------------
// B) 3D printer station under the window
// ---------------------------------------------------------------------------

function buildPrinter(M: MatSet): THREE.Group {
  const root = group("printer");
  // NOTE: intentionally no userData.zone on the printer group.
  root.userData.role = "3d-printer-station";

  const {
    woodTop,
    woodWalnut,
    woodPine,
    green,
    greenDark,
    steel,
    steelDark,
    blackMetal,
    brass,
    cream,
    creamDim,
    orange,
    orangeDark,
    amber,
    charcoal,
    kraft,
    kraftDark,
    pei,
    glowAmber,
    ledWarm,
    glowTeal,
    screenPrinter,
  } = M;

  const cx = 3.41;
  addContactShadow(root, cx, -3.17, 1.95, 1.5, 0.4);

  // =========================================================================
  // Low cabinet (walnut body, oak top, green steel base) + front cubby/door
  // =========================================================================
  root.add(rbox(1.22, 0.1, 0.72, 0.02, greenDark, { position: [cx, 0.05, -3.19] }));
  root.add(rbox(1.26, 0.62, 0.78, 0.024, woodWalnut, { position: [cx, 0.415, -3.19] }));
  root.add(rbox(1.38, 0.058, 0.9, 0.02, woodTop, { position: [cx, 0.751, -3.17] }));
  // green steel corner strips on the front face
  root.add(rbox(0.024, 0.6, 0.018, 0.006, green, { position: [2.795, 0.42, -2.792] }));
  root.add(rbox(0.024, 0.6, 0.018, 0.006, green, { position: [4.015, 0.42, -2.792] }));
  root.add(rbox(1.24, 0.03, 0.02, 0.006, green, { position: [cx, 0.135, -2.792] }));

  // open cubby with a kraft box + a filament spool
  root.add(rbox(0.5, 0.44, 0.014, 0.012, charcoal, { position: [3.12, 0.43, -2.795] }));
  root.add(rbox(0.5, 0.034, 0.1, 0.006, woodWalnut, { position: [3.12, 0.206, -2.755] }));
  root.add(rbox(0.17, 0.19, 0.1, 0.008, kraft, { position: [2.97, 0.318, -2.755] }));
  root.add(box(0.045, 0.004, 0.102, creamDim, { position: [2.97, 0.415, -2.755], cast: false }));
  addLabel(root, sc("耗材", "Filament"), 0.1, 0.038, [2.98, 0.333, -2.703], { bg: "#efe3cf", fg: "#271f17", font: "hand", fontSize: 48, weight: 600 });
  {
    const spool = group("printer-cubby-spool");
    spool.position.set(3.22, 0.44, -2.775);
    spool.add(cyl(0.066, 0.066, 0.008, creamDim, { position: [0, 0, -0.022], rotation: [Math.PI / 2, 0, 0], radialSegments: 26 }));
    spool.add(cyl(0.06, 0.06, 0.044, amber, { rotation: [Math.PI / 2, 0, 0], radialSegments: 26 }));
    spool.add(torus(0.058, 0.011, cream, { position: [0, 0, 0.026], radialSegments: 8, tubularSegments: 28 }));
    spool.add(cyl(0.018, 0.018, 0.06, brass, { rotation: [Math.PI / 2, 0, 0], radialSegments: 14, cast: false }));
    root.add(spool);
  }
  addLabel(root, sc("耗材", "FILAMENT"), 0.34, 0.026, [3.12, 0.206, -2.703], { bg: "#efe3cf", fg: "#271f17", fontSize: 42 });

  // oak door with brass pull + paper label + printer control panel
  root.add(rbox(0.56, 0.56, 0.024, 0.012, woodPine, { position: [3.73, 0.43, -2.786] }));
  root.add(rbox(0.1, 0.016, 0.02, 0.006, brass, { position: [3.73, 0.27, -2.759] }));
  root.add(cyl(0.009, 0.009, 0.024, brass, { position: [3.69, 0.27, -2.771], rotation: [Math.PI / 2, 0, 0], radialSegments: 12, cast: false }));
  root.add(cyl(0.009, 0.009, 0.024, brass, { position: [3.77, 0.27, -2.771], rotation: [Math.PI / 2, 0, 0], radialSegments: 12, cast: false }));
  addLabel(root, sc("耗材", "FILAMENT"), 0.2, 0.038, [3.73, 0.395, -2.772], { bg: "#efe3cf", fg: "#271f17", fontSize: 34 });
  {
    const g = group("printer-control-panel");
    g.position.set(3.73, 0.55, -2.76);
    g.rotation.x = -0.14;
    g.add(rbox(0.3, 0.14, 0.03, 0.012, charcoal, {}));
    g.add(plane(0.2, 0.1, screenPrinter, { position: [-0.035, 0, 0.0165], name: "printer-screen" }));
    g.add(cyl(0.014, 0.014, 0.016, steelDark, { position: [0.105, 0.025, 0.024], rotation: [Math.PI / 2, 0, 0], radialSegments: 16 }));
    g.add(cyl(0.009, 0.009, 0.006, orange, { position: [0.105, 0.025, 0.034], rotation: [Math.PI / 2, 0, 0], radialSegments: 12, cast: false }));
    g.add(cyl(0.011, 0.011, 0.012, orange, { position: [0.105, -0.025, 0.022], rotation: [Math.PI / 2, 0, 0], radialSegments: 14 }));
    g.add(sphere(0.0045, glowTeal, { position: [0.105, -0.053, 0.018], cast: false, receive: false }, 10));
    root.add(g);
  }
  // brass plates: side + top-slab front lip
  addLabel(root, "PRINTER 02", 0.22, 0.048, [4.043, 0.53, -3.18], {
    bg: "#c9a468",
    fg: "#241a12",
    border: true,
    rule: "rgba(36,26,18,0.45)",
    font: "mono",
    fontSize: 36,
    rotation: [0, Math.PI / 2, 0],
  });
  addLabel(root, sc("3D 打印站 · 工房 02", "3D printing station · Bay 02"), 0.34, 0.046, [cx, 0.751, -2.717], {
    bg: "#c9a468",
    fg: "#241a12",
    border: true,
    rule: "rgba(36,26,18,0.45)",
    fontSize: 32,
  });

  // =========================================================================
  // Open-frame FDM printer (dark aluminium extrusions, orange/cream parts)
  // =========================================================================
  const frame = group("printer-frame");
  root.add(frame);

  frame.add(rbox(0.54, 0.028, 0.54, 0.012, greenDark, { position: [cx, 0.794, -3.17] }));
  for (const px of [3.17, 3.65]) {
    for (const pz of [-3.4, -2.94]) {
      frame.add(rbox(0.026, 0.552, 0.026, 0.005, blackMetal, { position: [px, 1.084, pz] }));
      frame.add(rbox(0.042, 0.042, 0.042, 0.008, steel, { position: [px, 1.345, pz], cast: false }));
    }
  }
  frame.add(rbox(0.48, 0.024, 0.026, 0.005, blackMetal, { position: [cx, 1.356, -3.4] }));
  frame.add(rbox(0.48, 0.024, 0.026, 0.005, blackMetal, { position: [cx, 1.356, -2.94] }));
  frame.add(rbox(0.026, 0.024, 0.486, 0.005, blackMetal, { position: [3.17, 1.356, -3.17] }));
  frame.add(rbox(0.026, 0.024, 0.486, 0.005, blackMetal, { position: [3.65, 1.356, -3.17] }));
  frame.add(rbox(0.48, 0.022, 0.026, 0.005, blackMetal, { position: [cx, 0.826, -3.4] }));
  frame.add(rbox(0.48, 0.022, 0.026, 0.005, blackMetal, { position: [cx, 0.826, -2.94] }));

  // Z rods + brass lead screw
  addRod(frame, steel, [3.24, 0.82, -3.375], [3.24, 1.34, -3.375], 0.006, { cast: false });
  addRod(frame, steel, [3.58, 0.82, -3.375], [3.58, 1.34, -3.375], 0.006, { cast: false });
  addRod(frame, brass, [cx, 0.82, -3.405], [cx, 1.33, -3.405], 0.007, { cast: false });
  frame.add(cyl(0.013, 0.013, 0.026, steel, { position: [cx, 1.325, -3.405], radialSegments: 12, cast: false }));

  // X gantry + Y bed rods. The gantry beam is deliberately deep (z -3.345..-3.255)
  // so the head's carriage stays engaged with it through the lead's +/-0.07m
  // micro-motion in z (see workshop.ts printerHead).
  frame.add(rbox(0.46, 0.04, 0.09, 0.01, blackMetal, { position: [cx, 1.13, -3.3] }));
  frame.add(rbox(0.062, 0.082, 0.06, 0.01, steelDark, { position: [3.24, 1.13, -3.35] }));
  frame.add(rbox(0.062, 0.082, 0.06, 0.01, steelDark, { position: [3.58, 1.13, -3.35] }));
  addRod(frame, steel, [3.31, 0.84, -3.36], [3.31, 0.84, -2.94], 0.006, { cast: false });
  addRod(frame, steel, [3.51, 0.84, -3.36], [3.51, 0.84, -2.94], 0.006, { cast: false });

  // filament spool on top of the frame
  addRod(frame, blackMetal, [3.36, 1.36, -3.4], [3.36, 1.47, -3.4], 0.008, { cast: false });
  addRod(frame, blackMetal, [3.46, 1.36, -3.4], [3.46, 1.47, -3.4], 0.008, { cast: false });
  addRod(frame, steel, [3.34, 1.47, -3.4], [3.48, 1.47, -3.4], 0.006, { cast: false });
  {
    const spool = group("printer-top-spool");
    spool.position.set(cx, 1.47, -3.4);
    spool.add(cyl(0.078, 0.078, 0.009, cream, { position: [-0.028, 0, 0], rotation: [0, 0, Math.PI / 2], radialSegments: 28 }));
    spool.add(cyl(0.078, 0.078, 0.009, cream, { position: [0.028, 0, 0], rotation: [0, 0, Math.PI / 2], radialSegments: 28 }));
    spool.add(cyl(0.06, 0.06, 0.048, orange, { rotation: [0, 0, Math.PI / 2], radialSegments: 26 }));
    spool.add(cyl(0.02, 0.02, 0.072, brass, { rotation: [0, 0, Math.PI / 2], radialSegments: 14, cast: false }));
    frame.add(spool);
  }

  // warm LED bar on the front of the top rail + a warm line on the gantry + corner LEDs
  frame.add(rbox(0.42, 0.009, 0.007, 0.003, ledWarm, { position: [cx, 1.356, -2.9245], cast: false, receive: false }));
  frame.add(rbox(0.34, 0.006, 0.006, 0.002, ledWarm, { position: [3.41, 1.142, -3.252], cast: false, receive: false }));
  frame.add(sphere(0.006, ledWarm, { position: [3.23, 1.335, -3.36], cast: false, receive: false }, 12));
  frame.add(sphere(0.006, ledWarm, { position: [3.59, 1.335, -3.36], cast: false, receive: false }, 12));

  // hand-written sticky note dangling from the front top rail
  addLabel(root, sc("打印中 勿断电", "Printing — keep power on"), 0.14, 0.055, [3.3, 1.318, -2.923], {
    width: 512,
    height: 200,
    bg: "#f6e4a8",
    fg: "#3a2c18",
    font: "hand",
    fontSize: 58,
    weight: 600,
    padding: 18,
    rotation: [0, 0, -0.05],
  });

  // ---- print head (named for the lead's subtle motion) ----------------------
  {
    const h = group("printer-head");
    h.position.set(3.43, 1.08, -3.15);
    // carriage bracket reaches back past the gantry beam at the full z travel
    h.add(rbox(0.078, 0.056, 0.16, 0.01, steelDark, { position: [0, 0.05, -0.09] }));
    h.add(rbox(0.088, 0.088, 0.086, 0.016, charcoal, { position: [0, 0.012, 0] }));
    h.add(rbox(0.092, 0.018, 0.062, 0.006, orange, { position: [0, 0.06, 0] }));
    h.add(cyl(0.028, 0.028, 0.012, steelDark, { position: [0, 0.012, 0.046], rotation: [Math.PI / 2, 0, 0], radialSegments: 20 }));
    h.add(cyl(0.008, 0.008, 0.008, brass, { position: [0, 0.012, 0.054], rotation: [Math.PI / 2, 0, 0], radialSegments: 12, cast: false }));
    h.add(rbox(0.056, 0.034, 0.056, 0.006, steel, { position: [0, -0.04, 0] }));
    h.add(cyl(0.014, 0.003, 0.034, brass, { position: [0, -0.072, 0], radialSegments: 14 }));
    h.add(sphere(0.005, glowAmber, { position: [0.036, 0.045, 0.024], cast: false, receive: false }, 10));
    // PTFE / brass filament inlet on top of the carriage: the filament strand
    // is re-routed to this point every frame in workshop.ts so it follows the
    // print head as it moves across the bed.
    h.add(cyl(0.009, 0.009, 0.026, brass, { position: [0, 0.083, -0.012], radialSegments: 14, cast: false, name: "printer-filament-inlet" }));
    root.add(h);
  }

  // ---- heated bed + a little rocket being printed ---------------------------
  {
    const bed = group("printer-bed");
    bed.position.set(3.41, 0.9, -3.12);
    bed.add(rbox(0.34, 0.014, 0.34, 0.006, steelDark, { position: [0, -0.007, 0] }));
    bed.add(rbox(0.31, 0.005, 0.31, 0.002, pei, { position: [0, 0.0025, 0] }));
    bed.add(rbox(0.24, 0.036, 0.28, 0.01, charcoal, { position: [0, -0.038, 0] }));
    for (const sx of [-0.16, 0.16]) {
      for (const sz of [-0.16, 0.16]) {
        bed.add(cyl(0.007, 0.007, 0.004, brass, { position: [sx, 0.002, sz], radialSegments: 10, cast: false }));
      }
    }
    // brim + rocket body + cream nose + 3 fins
    bed.add(torus(0.036, 0.0035, orange, { position: [0, 0.007, 0], rotation: [Math.PI / 2, 0, 0], radialSegments: 6, tubularSegments: 28 }));
    bed.add(cyl(0.024, 0.028, 0.05, orange, { position: [0, 0.032, 0], radialSegments: 22 }));
    bed.add(torus(0.025, 0.0025, cream, { position: [0, 0.045, 0], rotation: [Math.PI / 2, 0, 0], radialSegments: 6, tubularSegments: 24 }));
    bed.add(cyl(0.001, 0.024, 0.03, cream, { position: [0, 0.072, 0], radialSegments: 22 }));
    for (const a of [0.6, 2.694, 4.789]) {
      bed.add(rbox(0.008, 0.028, 0.022, 0.003, orangeDark, { position: [Math.sin(a) * 0.029, 0.022, Math.cos(a) * 0.029], rotation: [0, a, 0] }));
    }
    root.add(bed);
  }

  // filament strand from the spool down to the hotend (its end is re-bound to
  // the moving printer head in workshop.ts; this is the initial/fallback shape)
  root.add(
    cable(
      [[3.41, 1.42, -3.36], [3.42, 1.34, -3.31], [3.44, 1.26, -3.24], [3.44, 1.19, -3.19], [3.43, 1.17, -3.162]],
      0.0028,
      orange,
      { name: "printer-filament", tension: 0.4 }
    )
  );

  // =========================================================================
  // Things on the cabinet top (y = 0.78)
  // =========================================================================
  // left: kraft filament box
  {
    const g = group("printer-kraft-box");
    g.position.set(2.93, PRINTER_TOP, -3.39);
    g.rotation.y = 0.12;
    g.add(rbox(0.28, 0.15, 0.22, 0.01, kraft, { position: [0, 0.075, 0] }));
    g.add(box(0.06, 0.004, 0.222, creamDim, { position: [0, 0.151, 0], cast: false }));
  addLabel(g, sc("PLA 耗材", "PLA filament"), 0.16, 0.05, [0, 0.08, 0.112], { bg: "#efe3cf", fg: "#271f17", font: "hand", fontSize: 48, weight: 600 });
    root.add(g);
  }
  // left-front: cream cup with hex keys / tweezers
  {
    root.add(cyl(0.034, 0.028, 0.075, cream, { position: [2.96, 0.8175, -3.04] }));
    addRod(root, steel, [2.95, 0.845, -3.04], [2.93, 0.92, -3.05], 0.0035, { cast: false });
    addRod(root, brass, [2.97, 0.845, -3.04], [2.99, 0.93, -3.03], 0.0035, { cast: false });
    addRod(root, orange, [2.965, 0.845, -3.03], [2.955, 0.91, -3.07], 0.0045, { cast: false });
  }
  // right: spare filament spool on a little stand
  {
    root.add(rbox(0.16, 0.02, 0.14, 0.008, greenDark, { position: [3.88, 0.79, -3.37] }));
    addRod(root, steelDark, [3.88, 0.8, -3.37], [3.88, 0.975, -3.37], 0.009, { cast: false });
    const spool = group("printer-spare-spool");
    spool.position.set(3.88, 0.97, -3.37);
    spool.add(cyl(0.075, 0.075, 0.008, creamDim, { position: [0, 0, -0.026], rotation: [Math.PI / 2, 0, 0], radialSegments: 26 }));
    spool.add(cyl(0.066, 0.066, 0.044, amber, { rotation: [Math.PI / 2, 0, 0], radialSegments: 26 }));
    spool.add(torus(0.066, 0.012, cream, { position: [0, 0, 0.027], radialSegments: 8, tubularSegments: 28 }));
    spool.add(cyl(0.02, 0.02, 0.06, brass, { rotation: [Math.PI / 2, 0, 0], radialSegments: 14, cast: false }));
    root.add(spool);
  }
  // right-front: finished prints (gear + calibration cube)
  root.add(cyl(0.036, 0.036, 0.018, orange, { position: [3.92, 0.789, -2.88], radialSegments: 10 }));
  root.add(cyl(0.012, 0.012, 0.024, brass, { position: [3.92, 0.79, -2.88], radialSegments: 12, cast: false }));
  root.add(rbox(0.045, 0.045, 0.045, 0.006, cream, { position: [3.99, 0.8025, -2.99], rotation: [0, 0.3, 0] }));

  // power lead: printer base -> down the right side -> floor -> power strip
  const powerPts: Vec3[] = [
    [3.68, 0.8, -2.98],
    [3.8, 0.79, -2.94],
    [3.96, 0.77, -2.9],
    [4.055, 0.67, -2.87],
    [4.075, 0.42, -2.88],
    [4.07, 0.14, -2.93],
    [4.12, 0.035, -3.06],
    [4.32, 0.025, -3.02],
    [4.58, 0.025, -2.78],
    [4.82, 0.025, -2.6],
    [5.02, 0.025, -2.42],
    [5.17, 0.025, -2.18],
    [5.18, 0.03, -1.92],
    [5.16, 0.05, -1.82],
  ];
  root.add(cable(powerPts, 0.007, charcoal, { name: "printer-power-cable", tension: 0.42 }));

  return root;
}

// ---------------------------------------------------------------------------
// C) floor extras: stool, carton, power strip (child group of `printer`)
// ---------------------------------------------------------------------------

function buildFloorExtras(M: MatSet): THREE.Group {
  const root = group("right-floor-extras");

  const { greenDark, steel, steelDark, brass, creamDim, orange, charcoal, kraft, kraftDark, fabric, woodPine, glowAmber } = M;

  // ---- round stool ----------------------------------------------------------
  // Sits on the right-front edge of the rug, well clear of launch.ts's landing
  // mark at (3.82, 2.30) (balls bounce a little around it).
  {
    const stool = group("right-stool");
    stool.position.set(2.55, 0, 2.72);
    root.add(stool);
    addContactShadow(root, 2.55, 2.72, 0.84, 0.84, 0.3);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const sx = Math.sin(a);
      const cz = Math.cos(a);
      addRod(stool, greenDark, [sx * 0.2, 0.012, cz * 0.2], [sx * 0.1, 0.455, cz * 0.1], 0.013, {});
      stool.add(cyl(0.019, 0.019, 0.018, steelDark, { position: [sx * 0.2, 0.012, cz * 0.2], radialSegments: 12, cast: false }));
    }
    stool.add(torus(0.162, 0.007, brass, { position: [0, 0.185, 0], rotation: [Math.PI / 2, 0, 0], radialSegments: 8, tubularSegments: 32 }));
    stool.add(cyl(0.185, 0.172, 0.052, woodPine, { position: [0, 0.478, 0], radialSegments: 32 }));
    stool.add(cyl(0.152, 0.158, 0.036, fabric, { position: [0, 0.518, 0], radialSegments: 28 }));
    stool.add(cyl(0.02, 0.02, 0.008, brass, { position: [0, 0.54, 0], radialSegments: 12, cast: false }));
  }

  // ---- catch-zone tape square + floor label around launch.ts's X at (3.82, 2.30)
  {
    const g = group("right-catch-zone");
    root.add(g);
    // room floor top is y = 0.012; lay the tape just above it (the lead's X mark
    // floats a little higher at ~0.033, so there is no z-fighting).
    const tape = matte(0xe6d6b6, 0.88);
    const cx0 = 3.82;
    const cz0 = 2.30;
    const half = 0.34;
    const w = 0.05;
    const y = 0.0142;
    g.add(box(w, 0.0035, half * 2, tape, { position: [cx0 - half, y, cz0], cast: false }));
    g.add(box(w, 0.0035, half * 2, tape, { position: [cx0 + half, y, cz0], cast: false }));
    g.add(box(half * 2 + w, 0.0035, w, tape, { position: [cx0, y, cz0 - half], cast: false }));
    g.add(box(half * 2 + w, 0.0035, w, tape, { position: [cx0, y, cz0 + half], cast: false }));
  addLabel(g, sc("接球区", "CATCH"), 0.32, 0.07, [cx0, 0.0165, cz0 + half + 0.105], {
      width: 640,
      height: 140,
      bg: "#e9dcc3",
      fg: "#3a2c18",
      font: "hand",
      fontSize: 56,
      weight: 600,
      padding: 18,
      rotation: [-Math.PI / 2, 0, 0],
    });
  }

  // ---- cardboard carton (right-back, beside the printer) --------------------
  {
    const carton = group("right-carton");
    carton.position.set(4.74, 0, -2.24);
    carton.rotation.y = 0.32;
    root.add(carton);
    addContactShadow(root, 4.74, -2.24, 0.9, 0.86, 0.32);
    carton.add(rbox(0.44, 0.32, 0.36, 0.012, kraft, { position: [0, 0.16, 0] }));
    carton.add(box(0.062, 0.004, 0.362, creamDim, { position: [0, 0.322, 0], cast: false }));
  addLabel(carton, sc("耗材 · 3D 打印", "Filament · 3D printing"), 0.2, 0.06, [0.02, 0.16, 0.182], {
      bg: "#efe3cf",
      fg: "#271f17",
      font: "hand",
      fontSize: 46,
      weight: 600,
      rotation: [0, 0, -0.04],
    });
    carton.add(rbox(0.26, 0.15, 0.22, 0.01, kraftDark, { position: [0.06, 0.395, 0.02], rotation: [0, 0.15, 0] }));
    carton.add(box(0.045, 0.004, 0.225, creamDim, { position: [0.06, 0.474, 0.02], rotation: [0, 0.15, 0], cast: false }));
    carton.add(torus(0.06, 0.011, charcoal, { position: [-0.13, 0.335, 0.06], rotation: [Math.PI / 2, 0, 0.25], radialSegments: 8, tubularSegments: 24 }));
  }

  // ---- power strip on the floor (cables from bench + printer end here) ------
  {
    const strip = group("right-power-strip");
    strip.position.set(5.06, 0, -1.72);
    strip.rotation.y = 0.42;
    root.add(strip);
    strip.add(rbox(0.34, 0.036, 0.082, 0.012, creamDim, { position: [0, 0.022, 0] }));
    for (let i = 0; i < 3; i++) {
      strip.add(rbox(0.05, 0.005, 0.042, 0.006, charcoal, { position: [-0.11 + i * 0.08, 0.041, 0], cast: false }));
    }
    strip.add(rbox(0.04, 0.009, 0.026, 0.004, orange, { position: [0.125, 0.042, 0.005] }));
    strip.add(sphere(0.0045, glowAmber, { position: [0.125, 0.043, -0.024], cast: false, receive: false }, 10));
  }

  return root;
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

export function createRightSide(): { bench: THREE.Group; launcher: THREE.Group; printer: THREE.Group } {
  const M = makeMaterials();
  const bench = buildBench(M);
  const launcher = buildLauncher(M);
  const printer = buildPrinter(M);
  const floorExtras = buildFloorExtras(M);

  // The launcher is parented under the bench (both identity transforms) so
  // adding only `bench` shows everything; adding `launcher` separately simply
  // reparents it to the scene at the same world position.
  bench.add(launcher);
  printer.add(floorExtras);

  // Cache the muzzle world position for convenience (muzzle.getWorldPosition()
  // stays authoritative if the hierarchy changes).
  bench.updateMatrixWorld(true);
  const muzzle = launcher.getObjectByName("launcher-muzzle");
  if (muzzle) {
    const p = muzzle.getWorldPosition(new THREE.Vector3());
    launcher.userData.muzzleWorld = p.toArray();
    launcher.userData.muzzleName = "launcher-muzzle";
  }

  return { bench, launcher, printer };
}
