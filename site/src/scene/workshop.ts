/**
 * The living workshop: renderer, lights, camera, post-processing, hotspots,
 * launch interaction and the render loop. UI talks to this through the handle
 * defined in ./types.ts.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { ZoneId } from "../data/types";
import { siteContent } from "../data/site";
import { ANCHORS } from "./layout";
import { getPreset } from "./camera";
import { createRoom } from "./room";
import { createWorkbench } from "./workbench";
import { createLeftWall } from "./props/leftWall";
import { createRightSide } from "./props/rightBench";
import { createHotspots } from "./hotspots";
import { createPost } from "./post";
import { createLaunchRig, LAUNCH_MODES } from "./launch";
import { launcherScreenTexture } from "./props/rightBench-aux";
import { createRoomAudio } from "./audio";
import { canvasTexture, contactShadow } from "./kit";
import type { LaunchMode, PanelInset, WorkshopHandle, WorkshopOptions } from "./types";

const clamp = THREE.MathUtils.clamp;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function assetUrl(path: string): string {
  return new URL(path.replace(/^\.?\//, ""), document.baseURI).href;
}

export async function createWorkshop(options: WorkshopOptions): Promise<WorkshopHandle> {
  const container = options.container;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const forcedQuality = new URLSearchParams(window.location.search).get("quality");
  const isMobile = window.matchMedia("(max-width: 760px)").matches;
  const lowPower = isMobile || (navigator.hardwareConcurrency ?? 8) <= 4 || forcedQuality === "low";
  const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);

  // Give the inline paper loader a frame to paint before the heavy scene build
  // starts; otherwise the first paint is delayed until after the room exists.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

  // Wait for the local/system Chinese fonts so canvas text renders properly.
  try {
    await document.fonts.ready;
  } catch {
    /* fonts API can be unavailable */
  }

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });
  } catch (error) {
    options.onError?.(error);
    throw error;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  // Shader-error introspection makes every program link wait for the driver and
  // was the single largest startup stall (several seconds on Windows/ANGLE).
  // Automated QA covers shader regressions, so skip it for visitors.
  renderer.debug.checkShaderErrors = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Static room: refresh shadow maps on a slow cadence instead of twice a frame.
  renderer.setPixelRatio(pixelRatio);
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.setAttribute("tabindex", "-1");
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  let width = Math.max(320, container.clientWidth || window.innerWidth);
  let height = Math.max(320, container.clientHeight || window.innerHeight);
  renderer.setSize(width, height, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0b09);
  scene.fog = new THREE.FogExp2(0x100d0a, 0.008);

  const camera = new THREE.PerspectiveCamera(31, width / height, 0.08, 90);
  const initialPreset = getPreset("overview", width / height);
  camera.position.copy(initialPreset.position);
  camera.fov = initialPreset.fov;
  camera.updateProjectionMatrix();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(initialPreset.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.062;
  controls.rotateSpeed = 0.52;
  controls.zoomSpeed = 0.58;
  controls.enablePan = false;
  controls.minDistance = 2.0;
  controls.maxDistance = 32;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = 1.53;
  controls.target.set(...initialPreset.target.toArray());
  controls.update();

  // --- Environment --------------------------------------------------------------
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTexture: THREE.Texture | null = null;
  try {
    const envScene = new RoomEnvironment();
    envTexture = pmrem.fromScene(envScene, 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.3;
  } catch {
    /* environment is optional */
  }
  pmrem.dispose();

  // --- World -------------------------------------------------------------------
  const room = createRoom();
  scene.add(room.group);

  const workbench = createWorkbench();
  scene.add(workbench.group);

  const leftWall = createLeftWall();
  scene.add(leftWall);

  const rightSide = createRightSide();
  scene.add(rightSide.bench);
  scene.add(rightSide.launcher);
  scene.add(rightSide.printer);

  // Sculta-built desktop robot arm (GLB generated from the provided forma/ folder).
  const armAnchor = new THREE.Vector3(...ANCHORS.robotArmSpot);
  let robotArm: THREE.Object3D | null = null;
  const armPromise = new Promise<void>((resolve) => {
    const loader = new GLTFLoader();
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    const timer = window.setTimeout(done, 2600);
    loader.load(
      assetUrl("models/desk-robot-arm.glb"),
      (gltf) => {
        window.clearTimeout(timer);
        const arm = gltf.scene;
        arm.name = "sculta-robot-arm";
        arm.position.set(armAnchor.x, armAnchor.y, armAnchor.z);
        arm.rotation.y = 0.42;
        // Fit to the reserved spot without squashing the proportions.
        const box = new THREE.Box3().setFromObject(arm);
        const h = box.max.y - box.min.y;
        const targetH = 0.52;
        if (h > 0.01) arm.scale.setScalar(clamp(targetH / h, 0.75, 1.5));
        arm.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.castShadow = true;
            m.receiveShadow = true;
            const mat = m.material as THREE.MeshStandardMaterial;
            if (mat && "envMapIntensity" in mat) mat.envMapIntensity = 0.7;
          }
        });
        arm.userData.zone = "launcher";
        scene.add(arm);
        robotArm = arm;
        const shadow = contactShadow(0.42, 0.42, 0.38);
        shadow.position.set(armAnchor.x, armAnchor.y + 0.004, armAnchor.z);
        scene.add(shadow);
        done();
      },
      undefined,
      () => {
        window.clearTimeout(timer);
        console.warn("[workshop] Sculta robot arm GLB failed to load; continuing without it.");
        done();
      }
    );
  });

  // --- Lighting -----------------------------------------------------------------
  const { lampPos, lampTarget, screenLightPos, oscLightPos, smokeTip } = workbench;

  scene.add(new THREE.HemisphereLight(0x9a8b76, 0x1b140e, 0.52));

  // warm practical: the articulated desk lamp
  const lampSpot = new THREE.SpotLight(0xffbd78, 82, 9.5, 0.74, 0.86, 2);
  lampSpot.position.set(lampPos.x, lampPos.y - 0.04, lampPos.z);
  lampSpot.target.position.copy(lampTarget);
  lampSpot.castShadow = true;
  lampSpot.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
  lampSpot.shadow.camera.near = 0.25;
  lampSpot.shadow.camera.far = 9;
  lampSpot.shadow.bias = -0.00035;
  lampSpot.shadow.normalBias = 0.018;
  lampSpot.shadow.radius = 3;
  scene.add(lampSpot, lampSpot.target);

  // soft warm bounce around the desk
  const lampFill = new THREE.PointLight(0xffae62, 4.6, 6.2, 2);
  lampFill.position.set(-2.65, 2.35, -2.5);
  scene.add(lampFill);

  // broad warm front fill from over the viewer's shoulder, keeps props readable
  const frontFill = new THREE.SpotLight(0xffc48c, 48, 30, 0.72, 1, 2);
  frontFill.position.set(7.8, 7.2, 8.8);
  frontFill.target.position.set(-0.8, 1.2, -1.0);
  frontFill.castShadow = false;
  scene.add(frontFill, frontFill.target);

  // cool moonlight through the window; the wall around the opening casts the shape
  const moonSpot = new THREE.SpotLight(0x9ac6e4, 190, 19, 0.62, 0.72, 2);
  moonSpot.position.set(4.05, 3.5, -7.6);
  moonSpot.target.position.set(2.5, 0.75, 0.8);
  moonSpot.castShadow = true;
  moonSpot.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
  moonSpot.shadow.camera.near = 1.2;
  moonSpot.shadow.camera.far = 16;
  moonSpot.shadow.bias = -0.00045;
  moonSpot.shadow.normalBias = 0.03;
  moonSpot.shadow.radius = 4;
  scene.add(moonSpot, moonSpot.target);

  // cool fill around the window / printer corner
  const windowFill = new THREE.PointLight(0x8dbfdc, 5.5, 5.2, 2);
  windowFill.position.set(3.75, 2.5, -2.65);
  scene.add(windowFill);

  // practicals: monitor, scope, iron tip, string lights, left wall, right bench
  const screenLight = new THREE.PointLight(0xffcf9e, 2.7, 2.9, 2);
  screenLight.position.copy(screenLightPos);
  scene.add(screenLight);

  const oscLight = new THREE.PointLight(0x72e2c6, 1.25, 1.9, 2);
  oscLight.position.copy(oscLightPos);
  scene.add(oscLight);

  const tipLight = new THREE.PointLight(0xff8a3d, 0.8, 1.1, 2);
  tipLight.position.copy(smokeTip);
  scene.add(tipLight);

  const stringLight = new THREE.PointLight(0xffc27a, 4.4, 6.5, 2);
  stringLight.position.set(-1.5, 3.45, -3.0);
  scene.add(stringLight);

  const leftFill = new THREE.PointLight(0xffc58c, 3.8, 5.6, 2);
  leftFill.position.set(-3.4, 2.55, 0.8);
  scene.add(leftFill);

  const pictureLight = new THREE.PointLight(0xffcf9a, 1.4, 2.2, 2);
  pictureLight.position.set(-4.5, 3.52, -3.28);
  scene.add(pictureLight);

  const benchFill = new THREE.PointLight(0xffb470, 5.0, 5.6, 2);
  benchFill.position.set(5.55, 2.55, 2.4);
  scene.add(benchFill);

  const printerLight = new THREE.PointLight(0x7be0d2, 1.5, 2.4, 2);
  printerLight.position.set(3.35, 1.28, -2.86);
  scene.add(printerLight);

  // --- Dust in the light --------------------------------------------------------
  const dustTex = canvasTexture(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,235,205,0.95)");
    g.addColorStop(0.35, "rgba(255,220,175,0.4)");
    g.addColorStop(1, "rgba(255,210,160,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const DUST_COUNT = lowPower ? 90 : 170;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustBase: Array<{ x: number; y: number; z: number; phase: number; amp: number }> = [];
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < DUST_COUNT; i++) {
    const inWindow = i % 3 === 0;
    const x = inWindow ? 2.6 + rnd() * 2.4 : -4.7 + rnd() * 4.9;
    const y = inWindow ? 0.8 + rnd() * 2.8 : 0.9 + rnd() * 2.6;
    const z = inWindow ? -3.2 + rnd() * 4.0 : -3.4 + rnd() * 3.2;
    dustPositions[i * 3] = x;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = z;
    dustBase.push({ x, y, z, phase: rnd() * Math.PI * 2, amp: 0.5 + rnd() * 0.8 });
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.028,
    map: dustTex,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffd7ac,
    sizeAttenuation: true,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.name = "dust";
  dust.frustumCulled = false;
  scene.add(dust);

  // --- Launch interaction & audio ----------------------------------------------
  const audio = createRoomAudio();
  const launchRig = createLaunchRig({
    scene,
    launcher: rightSide.launcher,
    onCount: (n) => options.onLaunchCount?.(n),
    onLaunch: () => audio.launch(),
  });
  let launchMode: LaunchMode = "flat";
  const launcherScreen = scene.getObjectByName("launcher-screen") as THREE.Mesh | null;
  // Put the yoke + pitching head on a real turntable so the YAW controls swivel
  // the whole upper assembly around the base servo axis (4.28, ·, 0.82).
  const turret = new THREE.Group();
  turret.name = "launcher-turret";
  turret.position.set(4.28, 0, 0.82);
  scene.add(turret);
  for (const name of ["launcher-yoke", "launcher-head"]) {
    const part = scene.getObjectByName(name);
    if (part) turret.attach(part);
  }
  const YAW_STEP = (6 * Math.PI) / 180;
  let yawTarget = 0;
  let yawCurrent = 0;
  let lastYawDeg = 99;
  function adjustYaw(deltaRad: number): void {
    // Full 360°+ continuous turntable: no limit, can spin either way.
    yawTarget += deltaRad;
  }
  function updateYaw(dt: number): void {
    const k = 1 - Math.pow(0.0006, dt);
    yawCurrent += (yawTarget - yawCurrent) * k;
    if (Math.abs(yawTarget - yawCurrent) < 0.0005) yawCurrent = yawTarget;
    turret.rotation.y = yawCurrent;
    turret.updateWorldMatrix(true, true);
    let deg = Math.round(yawCurrent * 180 / Math.PI) % 360;
    if (deg > 180) deg -= 360;
    if (deg <= -180) deg += 360;
    if (deg !== lastYawDeg) {
      lastYawDeg = deg;
      options.onYawChange?.(deg);
    }
  }
  // Manual barrel pitch: independent of the mode; ▲ raises, ▼ lowers, and it
  // stays where the visitor leaves it. Limits keep the hopper/barrel clear of
  // the console and base (25° up / 18° down).
  const launcherHead = scene.getObjectByName("launcher-head");
  const launcherHeadBaseQuat = launcherHead ? launcherHead.quaternion.clone() : null;
  const HEAD_PITCH_MIN = (-25 * Math.PI) / 180;
  const HEAD_PITCH_MAX = (18 * Math.PI) / 180;
  const HEAD_PITCH_STEP = (6 * Math.PI) / 180;
  let headPitchTarget = 0;
  let headPitchCurrent = 0;
  let lastPitchDeg = 99;
  const headPitchAxis = new THREE.Vector3(1, 0, 0);
  function adjustHeadPitch(deltaRad: number): void {
    headPitchTarget = clamp(headPitchTarget + deltaRad, HEAD_PITCH_MIN, HEAD_PITCH_MAX);
  }
  function updateHeadPitch(dt: number): void {
    if (!launcherHead || !launcherHeadBaseQuat) return;
    // smooth ~0.25s follow, no auto-return
    const k = 1 - Math.pow(0.0006, dt);
    headPitchCurrent += (headPitchTarget - headPitchCurrent) * k;
    if (Math.abs(headPitchTarget - headPitchCurrent) < 0.0005) headPitchCurrent = headPitchTarget;
    const q = new THREE.Quaternion().setFromAxisAngle(headPitchAxis, headPitchCurrent);
    launcherHead.quaternion.copy(launcherHeadBaseQuat).multiply(q);
    launcherHead.updateWorldMatrix(true, true);
    const deg = Math.round(-headPitchCurrent * 180 / Math.PI);
    if (deg !== lastPitchDeg) {
      lastPitchDeg = deg;
      options.onHeadPitchChange?.(deg);
    }
  }
  function updateLauncherScreen(mode: LaunchMode): void {
    if (!launcherScreen) return;
    const mat = launcherScreen.material as THREE.MeshStandardMaterial;
    const old = mat.map;
    const tex = launcherScreenTexture(mode);
    // screenMaterial uses the same texture for both map and emissiveMap; update
    // both or the old mode's orange row keeps glowing through the new one.
    mat.map = tex;
    mat.emissiveMap = tex;
    mat.needsUpdate = true;
    old?.dispose();
  }
  function setLaunchMode(mode: LaunchMode, notify = true): void {
    if (!LAUNCH_MODES.includes(mode)) return;
    launchMode = mode;
    launchRig.setMode(mode);
    updateLauncherScreen(mode);
    if (notify) options.onLaunchModeChange?.(mode);
  }
  function cycleLaunchMode(dir: number): void {
    const i = LAUNCH_MODES.indexOf(launchMode);
    setLaunchMode(LAUNCH_MODES[(i + dir + LAUNCH_MODES.length) % LAUNCH_MODES.length]);
  }
  function triggerLaunch(mode?: LaunchMode): void {
    if (mode && mode !== launchMode) setLaunchMode(mode);
    launchRig.trigger(launchMode);
  }

  // --- Hotspots & picking -------------------------------------------------------
  const hotspots = createHotspots(container, siteContent.zones, (zone) => onHotspotSelect(zone));
  for (const m of hotspots.hitMeshes) scene.add(m);

  let currentZone: ZoneId = "overview";
  let userInteracted = false;
  controls.addEventListener("start", () => {
    userInteracted = true;
  });

  // --- First-person walk-in mode ------------------------------------------------
  // The diorama is modelled at human scale, so instead of an avatar we step the
  // camera itself into the room: eye height 1.62 m, WASD / arrows to walk,
  // drag to look, simple AABB colliders against the furniture and walls.
  const FP = {
    eye: 1.62,
    speed: 1.75,
    runSpeed: 2.9,
    jumpSpeed: 5.9,
    gravity: 13.5,
    radius: 0.2,
    fov: 60,
    entry: new THREE.Vector3(0.55, 1.62, 3.05),
    yaw: 0.34,
    pitch: -0.02,
    // Open right/front edges can be walked right up to the plinth lip; only the
    // plaster walls (left/back) keep a small margin.
    bounds: { minX: -5.44, maxX: 5.92, minZ: -3.64, maxZ: 3.9 },
  };
  // [minX, maxX, minZ, maxZ, clearance?] footprints of furniture. `clearance`
  // is the open height under an elevated piece: you can duck under it while
  // crouched (head ≈ 1.18 m), but standing up / walking in upright is blocked.
  const FP_OBSTACLES: Array<[number, number, number, number, number?]> = [
    [-4.75, 1.2, -3.55, -2.5], // long workbench + drawer pedestal
    [-5.6, -5.02, -3.42, -0.56, 1.3], // parts shelf along left wall: open underneath — crouch to enter
    [-5.38, -4.46, 0.05, 2.75], // tall shelving unit
    [2.72, 4.12, -3.62, -2.72], // 3D printer station only
    [3.15, 5.2, 0.12, 1.78], // rolling test bench + robot arm (slightly inset: camera may lean over the low rim)
    // NOTE: small floor props (stool, carton, cables) and the catch-zone tape
    // square are deliberately walkable. Oversized boxes for them used to seal
    // off the right-front catch area and the back-right corner by the printer.
  ];
  const fp = {
    active: false,
    pos: new THREE.Vector3(),
    y: 1.62,
    vy: 0,
    airborne: false,
    yaw: 0,
    pitch: 0,
    keys: new Set<string>(),
    dragging: false,
    lastX: 0,
    lastY: 0,
    bob: 0,
    moveAmt: 0,
    fireHeld: false,
    fireCooldown: 0,
    eye: 1.62,
    crouching: false,
    touchFwd: 0,
    touchStrafe: 0,
    touchCrouch: false,
  };

  // True when the visitor is inside an elevated obstacle's footprint (used to
  // keep them crouched while under it, so they cannot stand through the shelf).
  function underLowCover(x: number, z: number): boolean {
    for (const [x0, x1, z0, z1, clearance] of FP_OBSTACLES) {
      if (clearance === undefined) continue;
      if (x > x0 - FP.radius && x < x1 + FP.radius && z > z0 - FP.radius && z < z1 + FP.radius) return true;
    }
    return false;
  }

  function fpBlocked(x: number, z: number): boolean {
    if (x < FP.bounds.minX || x > FP.bounds.maxX || z < FP.bounds.minZ || z > FP.bounds.maxZ) return true;
    // head height while standing/crouching (eye + skull); crouch fits under 1.3 m
    const head = fp.eye + 0.16;
    for (const [x0, x1, z0, z1, clearance] of FP_OBSTACLES) {
      if (clearance !== undefined && head <= clearance) continue;
      if (x > x0 - FP.radius && x < x1 + FP.radius && z > z0 - FP.radius && z < z1 + FP.radius) return true;
    }
    return false;
  }

  function applyFpCamera(): void {
    const bob = reducedMotion || fp.airborne ? 0 : Math.sin(fp.bob) * 0.018 * fp.moveAmt;
    camera.position.set(fp.pos.x, fp.y + bob, fp.pos.z);
    camera.rotation.set(fp.pitch, fp.yaw, 0, "YXZ");
  }

  function tryJump(): void {
    if (!fp.active || panelOpen || fp.airborne) return;
    if (fp.keys.has("KeyC") || fp.touchCrouch || underLowCover(fp.pos.x, fp.pos.z)) return;
    fp.vy = FP.jumpSpeed;
    fp.airborne = true;
  }

  function enterFirstPerson(): void {
    if (fp.active) return;
    tween = null;
    controls.enabled = false;
    fp.active = true;
    fp.pos.copy(FP.entry);
    fp.y = FP.eye;
    fp.eye = FP.eye;
    fp.crouching = false;
    fp.vy = 0;
    fp.airborne = false;
    fp.yaw = FP.yaw;
    fp.pitch = FP.pitch;
    fp.bob = 0;
    fp.moveAmt = 0;
    fp.keys.clear();
    fp.dragging = false;
    fp.fireHeld = false;
    fp.fireCooldown = 0;
    fp.touchFwd = 0;
    fp.touchStrafe = 0;
    fp.touchCrouch = false;
    camera.fov = FP.fov;
    camera.updateProjectionMatrix();
    camera.rotation.order = "YXZ";
    applyFpCamera();
    camera.updateMatrixWorld();
    currentZone = "overview";
    userInteracted = false;
    hotspots.setVisible(true);
    renderer.domElement.style.cursor = "crosshair";
    audio.click();
    options.onFirstPersonChange?.(true);
  }

  function leaveFirstPerson(): void {
    if (!fp.active) return;
    fp.active = false;
    fp.keys.clear();
    fp.dragging = false;
    fp.fireHeld = false;
    fp.touchFwd = 0;
    fp.touchStrafe = 0;
    fp.touchCrouch = false;
    // OrbitControls should start from where the visitor was looking.
    const fx = -Math.sin(fp.yaw) * Math.cos(fp.pitch);
    const fy = Math.sin(fp.pitch);
    const fz = -Math.cos(fp.yaw) * Math.cos(fp.pitch);
    controls.target.set(camera.position.x + fx * 3, camera.position.y + fy * 3, camera.position.z + fz * 3);
    camera.rotation.order = "XYZ";
    controls.enabled = true;
    renderer.domElement.style.cursor = "";
    options.onFirstPersonChange?.(false);
  }

  function exitFirstPerson(): void {
    if (!fp.active) return;
    leaveFirstPerson();
    applyPreset("overview", reducedMotion);
  }

  function setFirstPersonView(pos: [number, number, number], yaw: number, pitch: number): void {
    if (!fp.active) enterFirstPerson();
    fp.pos.set(pos[0], FP.eye, pos[2]);
    fp.yaw = yaw;
    fp.pitch = pitch;
    fp.bob = 0;
    fp.moveAmt = 0;
    applyFpCamera();
    camera.updateMatrixWorld();
  }

  interface CamTween {
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    fromFov: number;
    toFov: number;
    t: number;
    dur: number;
  }
  let tween: CamTween | null = null;

  function applyPreset(zone: ZoneId, immediate: boolean) {
    const preset = getPreset(zone, width / height);
    if (immediate || reducedMotion) {
      camera.position.copy(preset.position);
      controls.target.copy(preset.target);
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
      tween = null;
      controls.enabled = true;
      controls.update();
    } else {
      tween = {
        fromPos: camera.position.clone(),
        toPos: preset.position,
        fromTarget: controls.target.clone(),
        toTarget: preset.target,
        fromFov: camera.fov,
        toFov: preset.fov,
        t: 0,
        dur: 1.35,
      };
      controls.enabled = false;
    }
    currentZone = zone;
    userInteracted = false;
    hotspots.setVisible(zone === "overview");
  }

  function focusZoneInternal(zone: ZoneId, immediate = false) {
    if (fp.active) leaveFirstPerson();
    applyPreset(zone, immediate);
  }

  function onHotspotSelect(zone: ZoneId) {
    audio.click();
    // In first-person the archive opens OVER the current view; only the orbit
    // diorama flies the camera to the zone.
    if (!fp.active) focusZoneInternal(zone);
    options.onZoneChange?.(zone);
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const interactiveObjects: THREE.Object3D[] = [];
  const launchControlMeshes: THREE.Object3D[] = [];

  function collectInteractive() {
    interactiveObjects.length = 0;
    launchControlMeshes.length = 0;
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (o.userData && o.userData.launchControl) launchControlMeshes.push(o);
      let p: THREE.Object3D | null = o;
      while (p) {
        if (p.userData && p.userData.zone) {
          interactiveObjects.push(o);
          break;
        }
        p = p.parent;
      }
    });
  }
  function zoneFromObject(o: THREE.Object3D): ZoneId | null {
    let p: THREE.Object3D | null = o;
    while (p) {
      if (p.userData && p.userData.zone) return p.userData.zone as ZoneId;
      p = p.parent;
    }
    return null;
  }

  function pickAt(clientX: number, clientY: number, objects: THREE.Object3D[]): ZoneId | null {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(objects, true);
    for (const h of hits) {
      const z = zoneFromObject(h.object);
      if (z && z !== "overview") return z;
    }
    return null;
  }

  function pickLaunchControl(clientX: number, clientY: number): string | null {
    if (launchControlMeshes.length === 0) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(launchControlMeshes, false);
    for (const h of hits) {
      const c = h.object.userData?.launchControl;
      if (typeof c === "string") return c;
    }
    return null;
  }

  function handleLaunchControl(control: string, opts: { silent?: boolean } = {}): void {
    if (!opts.silent) audio.click();
    if (control === "fire") triggerLaunch();
    else if (control === "pitch-up") adjustHeadPitch(-HEAD_PITCH_STEP);
    else if (control === "pitch-down") adjustHeadPitch(HEAD_PITCH_STEP);
    // Per owner feedback: the physical left/right buttons on the 3D console
    // are swapped relative to the direction visitors expect when looking at
    // the turntable. Left now turns right (+), right turns left (−).
    else if (control === "yaw-left") adjustYaw(YAW_STEP);
    else if (control === "yaw-right") adjustYaw(-YAW_STEP);
    else cycleLaunchMode(control === "prev" ? -1 : 1);
  }

  let downX = 0;
  let downY = 0;
  let downAt = 0;
  let pointerIsDown = false;
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    pointerIsDown = true;
    downX = ev.clientX;
    downY = ev.clientY;
    downAt = performance.now();
    if (fp.active) {
      fp.dragging = true;
      fp.lastX = ev.clientX;
      fp.lastY = ev.clientY;
    }
  });
  canvas.addEventListener("pointerup", (ev) => {
    if (!pointerIsDown) return;
    pointerIsDown = false;
    fp.dragging = false;
    const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY);
    const elapsed = performance.now() - downAt;
    if (moved > 7 || elapsed > 600) return;
    const control = pickLaunchControl(ev.clientX, ev.clientY);
    if (control) {
      handleLaunchControl(control);
      return;
    }
    if (interactiveObjects.length === 0) collectInteractive();
    const zone = pickAt(ev.clientX, ev.clientY, interactiveObjects);
    if (zone) {
      audio.click();
      if (!fp.active) focusZoneInternal(zone);
      options.onZoneChange?.(zone);
    }
  });
  canvas.addEventListener("pointercancel", () => {
    pointerIsDown = false;
    fp.dragging = false;
  });
  let hoverRaf = 0;
  canvas.addEventListener("pointermove", (ev) => {
    if (fp.active) {
      if (pointerIsDown && fp.dragging) {
        const dx = ev.clientX - fp.lastX;
        const dy = ev.clientY - fp.lastY;
        fp.lastX = ev.clientX;
        fp.lastY = ev.clientY;
        fp.yaw -= dx * 0.0034;
        fp.pitch = clamp(fp.pitch - dy * 0.0028, -0.95, 0.85);
      }
      return;
    }
    if (pointerIsDown || hoverRaf) return;
    const cx = ev.clientX;
    const cy = ev.clientY;
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(hotspots.hitMeshes, false).length > 0 || pickLaunchControl(cx, cy) !== null;
      canvas.style.cursor = hit ? "pointer" : "";
    });
  });
  canvas.addEventListener("pointerleave", () => {
    canvas.style.cursor = "";
  });

  // Keyboard movement for first-person mode (the UI handles Esc to step out).
  const FP_KEY_CODES = new Set([
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ShiftLeft",
    "ShiftRight",
    "Space",
    "KeyI",
    "KeyK",
    "KeyJ",
    "KeyL",
    "KeyC",
  ]);
  const onFpKeyDown = (ev: KeyboardEvent) => {
    if (!fp.active || panelOpen || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const target = ev.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    if (ev.code === "KeyF") {
      ev.preventDefault();
      if (!ev.repeat) {
        fp.fireHeld = true;
        fp.fireCooldown = 0.55;
        triggerLaunch();
      }
      return;
    }
    if (ev.code === "KeyQ" || ev.code === "KeyE") {
      ev.preventDefault();
      if (!ev.repeat) cycleLaunchMode(ev.code === "KeyQ" ? -1 : 1);
      return;
    }
    if (ev.code === "Digit1" || ev.code === "Digit2" || ev.code === "Digit3") {
      ev.preventDefault();
      if (!ev.repeat) setLaunchMode(ev.code === "Digit1" ? "topspin" : ev.code === "Digit2" ? "flat" : "backspin");
      return;
    }
    if (ev.code === "Space") {
      ev.preventDefault();
      if (!ev.repeat) tryJump();
      return;
    }
    if (!FP_KEY_CODES.has(ev.code)) return;
    fp.keys.add(ev.code);
    if (ev.code !== "ShiftLeft" && ev.code !== "ShiftRight") ev.preventDefault();
  };
  const onFpKeyUp = (ev: KeyboardEvent) => {
    fp.keys.delete(ev.code);
    if (ev.code === "KeyF") fp.fireHeld = false;
  };
  const onFpBlur = () => {
    fp.keys.clear();
    fp.dragging = false;
    fp.fireHeld = false;
  };
  window.addEventListener("keydown", onFpKeyDown, { passive: false });
  window.addEventListener("keyup", onFpKeyUp);
  window.addEventListener("blur", onFpBlur);

  // --- Insets / view offset -----------------------------------------------------
  let panelOpen = false;
  let targetShiftX = 0;
  let targetShiftY = 0;
  let shiftX = 0;
  let shiftY = 0;
  let appliedShiftX = -1;
  let appliedShiftY = -1;

  function setPanelInset(inset: PanelInset) {
    panelOpen = inset.open;
    container.dataset.panelOpen = String(inset.open);
    if (inset.open) {
      if (fp.active) {
        // Freeze the walk-in view behind the drawer: no pan, no movement keys.
        fp.keys.clear();
        fp.fireHeld = false;
        fp.dragging = false;
        fp.touchFwd = 0;
        fp.touchStrafe = 0;
        targetShiftX = 0;
        targetShiftY = 0;
      } else {
        targetShiftX = Math.max(0, (inset.right ?? 0) / 2);
        // On phones, put the subject in the middle of the strip above the sheet
        // (a hair lower than half the sheet, so high arcs stay clear of the top bar).
        targetShiftY = Math.max(0, (inset.bottom ?? 0) * 0.44);
      }
    } else {
      targetShiftX = 0;
      targetShiftY = 0;
    }
  }

  function applyViewOffset(force = false) {
    const nx = Math.abs(shiftX) > 0.05 ? shiftX : 0;
    const ny = Math.abs(shiftY) > 0.05 ? shiftY : 0;
    if (!force && Math.abs(nx - appliedShiftX) < 0.08 && Math.abs(ny - appliedShiftY) < 0.08) return;
    appliedShiftX = nx;
    appliedShiftY = ny;
    camera.aspect = width / height;
    if (nx > 0.05 || ny > 0.05) {
      camera.setViewOffset(width, height, nx, ny, width, height);
    } else {
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }
  }

  // --- Post ---------------------------------------------------------------------
  // Original visual settings: full-resolution composer, 4× MSAA on desktop,
  // 2× on phones, bloom on. `?quality=low` opts into the mobile-strength post.
  const post = createPost(renderer, scene, camera, { mobile: lowPower });
  post.setSize(width, height, pixelRatio);

  // --- Resize -------------------------------------------------------------------
  let resizeRaf = 0;
  function resize() {
    resizeRaf = 0;
    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(320, container.clientHeight || window.innerHeight);
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    post.setSize(width, height, pixelRatio);
    applyViewOffset(true);
    if (!fp.active && !tween && !userInteracted) {
      // Keep the framing sensible across orientation / window changes.
      applyPreset(currentZone, true);
    }
  }
  const ro = new ResizeObserver(() => {
    if (!resizeRaf) resizeRaf = requestAnimationFrame(resize);
  });
  ro.observe(container);
  window.addEventListener("resize", resize);

  // --- Printer head micro-motion -------------------------------------------------
  const printerHead = scene.getObjectByName("printer-head");
  const printerHeadBase = printerHead ? printerHead.position.clone() : null;
  const printerFilament = scene.getObjectByName("printer-filament") as THREE.Mesh | null;
  const printerTopSpool = scene.getObjectByName("printer-top-spool");
  const filamentSpoolOut = new THREE.Vector3(3.41, 1.42, -3.36);
  const filamentA = new THREE.Vector3(3.42, 1.35, -3.32);
  const filamentB = new THREE.Vector3();
  const filamentC = new THREE.Vector3();
  const filamentInlet = new THREE.Vector3();
  const filamentCurve = new THREE.CatmullRomCurve3([filamentSpoolOut, filamentA, filamentB, filamentC, filamentInlet], false, "catmullrom", 0.5);

  /**
   * The spool end is fixed, the hotend end rides on the moving printer head.
   * Rebuild the little tube each frame so the visible filament really feeds
   * into the extruder instead of hanging in mid-air while the head travels.
   */
  function updatePrinterFilament(): void {
    if (!printerFilament || !printerHead) return;
    filamentInlet.set(printerHead.position.x, printerHead.position.y + 0.096, printerHead.position.z - 0.012);
    filamentB.set(3.43 + (filamentInlet.x - 3.43) * 0.25, 1.27, -3.23 + (filamentInlet.z + 3.15) * 0.2);
    filamentC.set(filamentInlet.x, filamentInlet.y + 0.065, filamentInlet.z - 0.02);
    const geo = new THREE.TubeGeometry(filamentCurve, 16, 0.0028, 6, false);
    printerFilament.geometry.dispose();
    printerFilament.geometry = geo;
  }

  // --- Render loop --------------------------------------------------------------
  let raf = 0;
  let last = performance.now();
  let clock = 0;
  let started = false;
  let disposed = false;
  let debugPaused = false;

  function updateFirstPerson(dt: number): void {
    if (panelOpen) return;
    const k = fp.keys;
    const fwd = clamp((k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) + fp.touchFwd, -1, 1);
    const strafe = clamp((k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0) + fp.touchStrafe, -1, 1);
    const turn = (k.has("ArrowLeft") ? 1 : 0) - (k.has("ArrowRight") ? 1 : 0);
    if (turn) fp.yaw += turn * 1.9 * dt;
    if (k.has("KeyI")) adjustHeadPitch(-0.55 * dt);
    if (k.has("KeyK")) adjustHeadPitch(0.55 * dt);
    // Per user feel: J turns right, L turns left.
    if (k.has("KeyJ")) adjustYaw(0.5 * dt);
    if (k.has("KeyL")) adjustYaw(-0.5 * dt);
    // Long-press F = auto fire (~every 0.55 s).
    fp.fireCooldown = Math.max(0, fp.fireCooldown - dt);
    if (fp.fireHeld && fp.fireCooldown <= 0) {
      triggerLaunch();
      fp.fireCooldown = 0.55;
    }
    // Hold C to crouch (eye 1.62 → 1.02 m); stand back up on release. Under the
    // parts shelf the low ceiling keeps you ducked until you step back out.
    const forcedDuck = underLowCover(fp.pos.x, fp.pos.z);
    const crouching = (k.has("KeyC") || fp.touchCrouch || forcedDuck) && !fp.airborne;
    fp.crouching = crouching;
    const targetEye = crouching ? 1.02 : FP.eye;
    fp.eye += (targetEye - fp.eye) * Math.min(1, dt * 9);
    if (!fp.airborne) fp.y = fp.eye;
    const len = Math.hypot(fwd, strafe);
    const speed = (k.has("ShiftLeft") || k.has("ShiftRight") ? FP.runSpeed : FP.speed) * (crouching ? 0.62 : 1);
    if (len > 0) {
      const nf = fwd / len;
      const ns = strafe / len;
      const sin = Math.sin(fp.yaw);
      const cos = Math.cos(fp.yaw);
      const dx = (-sin * nf + cos * ns) * speed * dt;
      const dz = (-cos * nf - sin * ns) * speed * dt;
      const nx = fp.pos.x + dx;
      if (!fpBlocked(nx, fp.pos.z)) fp.pos.x = nx;
      const nz = fp.pos.z + dz;
      if (!fpBlocked(fp.pos.x, nz)) fp.pos.z = nz;
      fp.bob += dt * (speed > 2 ? 11.5 : 8);
      fp.moveAmt += (1 - fp.moveAmt) * Math.min(1, dt * 9);
    } else {
      fp.moveAmt += (0 - fp.moveAmt) * Math.min(1, dt * 7);
    }
    // Jump: a modest game-like hop (peak eye ≈ 2.9 m) so the top shelf,
    // pegboard row and sign are visible from inside the room.
    if (fp.airborne) {
      fp.vy -= FP.gravity * dt;
      fp.y += fp.vy * dt;
      if (fp.y <= FP.eye) {
        fp.y = FP.eye;
        fp.vy = 0;
        fp.airborne = false;
      }
    }
    applyFpCamera();
  }

  function update(dt: number) {
    clock += dt;

    // camera tween
    if (fp.active) {
      updateFirstPerson(dt);
    } else if (tween) {
      tween.t += dt / tween.dur;
      const k = easeInOutCubic(clamp(tween.t, 0, 1));
      camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
      controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
      camera.fov = THREE.MathUtils.lerp(tween.fromFov, tween.toFov, k);
      camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
      if (tween.t >= 1) {
        tween = null;
        controls.enabled = true;
        controls.update();
      }
    } else if (controls.enabled) {
      controls.update();
    }

    // panel-aware framing: ease the subject into the uncovered part of the viewport
    const ease = 1 - Math.pow(0.001, dt);
    shiftX += (targetShiftX - shiftX) * Math.min(1, ease * 0.85);
    shiftY += (targetShiftY - shiftY) * Math.min(1, ease * 0.85);
    applyViewOffset();

    room.update(clock);
    workbench.update(clock, dt);
    launchRig.update(dt);

    if (printerHead && printerHeadBase) {
      printerHead.position.x = printerHeadBase.x + Math.sin(clock * 0.8) * 0.11;
      printerHead.position.z = printerHeadBase.z + Math.sin(clock * 0.57 + 1.2) * 0.07;
      updatePrinterFilament();
    }
    if (printerTopSpool) {
      // unwind the top spool slowly while the head is printing
      printerTopSpool.rotation.x = -clock * 0.55;
    }
    updateHeadPitch(dt);
    updateYaw(dt);

    // dust drift
    const attr = dustGeo.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < DUST_COUNT; i++) {
      const d = dustBase[i];
      arr[i * 3] = d.x + Math.sin(clock * 0.16 + d.phase) * 0.09 * d.amp;
      arr[i * 3 + 1] = d.y + Math.sin(clock * 0.11 + d.phase * 1.7) * 0.12 * d.amp;
      arr[i * 3 + 2] = d.z + Math.cos(clock * 0.13 + d.phase) * 0.08 * d.amp;
    }
    attr.needsUpdate = true;

    // subtle practical light breathing
    screenLight.intensity = 2.55 + Math.sin(clock * 1.3) * 0.12;
    oscLight.intensity = 1.2 + Math.sin(clock * 2.4 + 1) * 0.1;
    tipLight.intensity = 0.72 + Math.sin(clock * 3.1) * 0.12;
    lampFill.intensity = 4.55 + Math.sin(clock * 0.7) * 0.12;

    hotspots.update(camera, width, height);
  }

  function frame(now: number) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    const dt = clamp(raw, 0.0001, 0.05);
    if (debugPaused) {
      last = now;
      return;
    }
    update(dt);
    post.render(dt);
    if (!started) {
      started = true;
      options.onReady?.();
    }
  }

  // Boot: wait (briefly) for the arm, set up the intro glide, paint the first frame.
  await Promise.race([armPromise, new Promise<void>((r) => window.setTimeout(r, 2800))]);
  collectInteractive();

  // Intro: start a little further back and drift into the overview while the
  // loading curtain lifts. The first frame is painted before onReady fires.
  if (!reducedMotion) {
    const preset = getPreset("overview", width / height);
    const offset = preset.position.clone().sub(preset.target).multiplyScalar(1.26);
    camera.position.copy(preset.target).add(offset);
    controls.target.copy(preset.target);
    camera.fov = preset.fov;
    camera.lookAt(controls.target);
    tween = {
      fromPos: camera.position.clone(),
      toPos: preset.position,
      fromTarget: preset.target.clone(),
      toTarget: preset.target.clone(),
      fromFov: preset.fov,
      toFov: preset.fov,
      t: 0,
      dur: 2.6,
    };
    controls.enabled = false;
  }

  update(0.016);
  post.render(0.016);
  options.onReady?.();
  started = true;

  last = performance.now();
  raf = requestAnimationFrame(frame);

  const handle: WorkshopHandle = {
    focusZone(zone, opts = {}) {
      if (opts.notify) options.onZoneChange?.(zone);
      if (fp.active) return; // stay in first-person; the drawer overlays the room
      focusZoneInternal(zone, opts.immediate ?? false);
    },
    setPanelInset,
    triggerLaunch(mode?: LaunchMode) {
      triggerLaunch(mode);
    },
    setLaunchMode(mode: LaunchMode) {
      setLaunchMode(mode);
    },
    enterFirstPerson,
    exitFirstPerson,
    setTouchMove(forward: number, strafe: number) {
      fp.touchFwd = clamp(forward, -1, 1);
      fp.touchStrafe = clamp(strafe, -1, 1);
    },
    setTouchCrouch(crouch: boolean) {
      fp.touchCrouch = !!crouch;
    },
    jump() {
      tryJump();
    },
    setMuted(muted: boolean) {
      audio.setEnabled(!muted);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(hoverRaf);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onFpKeyDown);
      window.removeEventListener("keyup", onFpKeyUp);
      window.removeEventListener("blur", onFpBlur);
      audio.dispose();
      launchRig.dispose();
      hotspots.dispose();
      controls.dispose();
      post.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            if (!mat) continue;
            for (const key of Object.keys(mat)) {
              const val = (mat as unknown as Record<string, unknown>)[key];
              if (val && (val as THREE.Texture).isTexture) (val as THREE.Texture).dispose();
            }
            mat.dispose();
          }
        }
      });
      envTexture?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      container.innerHTML = "";
    },
  };

  // Local QA hook: lets capture scripts probe framing without changing the API.
  (window as unknown as Record<string, unknown>).__workshopDebug = {
    scene,
    camera,
    controls,
    renderer,
    post,
    hotspots,
    get zone() {
      return currentZone;
    },
    get firstPerson() {
      return fp.active;
    },
    get launchMode() {
      return launchMode;
    },
    get launchCount() {
      return launchRig.getCount();
    },
    get headPitch() {
      return Math.round(-headPitchCurrent * 180 / Math.PI);
    },
    get yaw() {
      let d = Math.round(yawCurrent * 180 / Math.PI) % 360;
      if (d > 180) d -= 360;
      if (d <= -180) d += 360;
      return d;
    },
    adjustHeadPitch(degrees: number) {
      adjustHeadPitch((degrees * Math.PI) / 180);
    },
    adjustYaw(degrees: number) {
      adjustYaw((degrees * Math.PI) / 180);
    },
    triggerControl(control: string) {
      handleLaunchControl(control, { silent: true });
    },
    triggerLaunch(mode?: LaunchMode) {
      triggerLaunch(mode);
    },
    setLaunchMode(mode: LaunchMode) {
      setLaunchMode(mode);
    },
    get size() {
      return { width, height };
    },
    get quality() {
      return { lowPower, pixelRatio };
    },
    project(x: number, y: number, z: number) {
      const v = new THREE.Vector3(x, y, z).project(camera);
      return { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height, z: v.z };
    },
    pause() {
      debugPaused = true;
    },
    resume() {
      debugPaused = false;
      last = performance.now();
    },
    setCamera(pos: [number, number, number], target: [number, number, number], fov: number) {
      if (fp.active) {
        fp.active = false;
        fp.keys.clear();
        camera.rotation.order = "XYZ";
        controls.enabled = true;
        options.onFirstPersonChange?.(false);
      }
      tween = null;
      controls.enabled = true;
      camera.position.set(...pos);
      controls.target.set(...target);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
      controls.update();
    },
    enterFirstPerson,
    exitFirstPerson,
    setFirstPersonView,
  };

  return handle;
}
