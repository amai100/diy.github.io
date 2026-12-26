import * as THREE from "three";
import { PALETTE } from "./palette";
import { canvasTexture } from "./kit";
import type { LaunchMode } from "./types";

export interface LaunchRig {
  trigger: (mode?: LaunchMode) => number;
  setMode: (mode: LaunchMode) => void;
  getMode: () => LaunchMode;
  update: (dt: number) => void;
  getCount: () => number;
  dispose: () => void;
  markTarget: THREE.Group;
}

interface Ball {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  bounces: number;
  resting: boolean;
  fade: number;
  /** Short wind-up: the ball sits in the muzzle while the wheels spin up. */
  delay: number;
  /** Symmetric spin curve: +up (topspin), −down (backspin), 0 (flat). */
  spinAccel: number;
  straightT: number;
  spin: number;
}

interface ModeSpec {
  /** Horizontal launch speed out of the muzzle (m/s). */
  speed: number;
  /** Initial straight / horizontal phase before the spin curve starts (s). */
  straightT: number;
  /** Vertical acceleration after the straight phase (m/s²): + up, − down. */
  spinAccel: number;
  /** Relative speed of the top / bottom friction wheels. */
  top: number;
  bottom: number;
  /** Extra spin applied to the ball (rad/s) for readable seam rotation. */
  spin: number;
}

// Order shown on the console and cycled by Q / E: 上旋 → 直球 → 下旋.
export const LAUNCH_MODES: LaunchMode[] = ["topspin", "flat", "backspin"];
const MODE_SPECS: Record<LaunchMode, ModeSpec> = {
  // Every mode leaves the muzzle HORIZONTALLY (vy = 0), runs straight for a
  // short beat, then the spin curve takes over: 上旋 rises, 下旋 dips, 直球
  // stays flat. The up/down bends are mirror images around the flat line
  // (stylised Magnus-style curve per the user's labels).
  topspin: { speed: 3.4, straightT: 0.18, spinAccel: 6.5, top: 1.5, bottom: 0.62, spin: 8.5 },
  flat: { speed: 3.4, straightT: 0.18, spinAccel: 0, top: 1.0, bottom: 1.0, spin: 5.5 },
  backspin: { speed: 3.4, straightT: 0.18, spinAccel: -6.5, top: 0.62, bottom: 1.5, spin: -8.0 },
};

/**
 * The ping-pong launcher interaction: wheels spin and a ball is served
 * HORIZONTALLY out of the round muzzle. For the first ~0.18 s every mode flies
 * straight; then the spin curve kicks in — 上旋 bends up, 下旋 bends down
 * (symmetric), 直球 stays level until it leaves the open front of the set.
 * No physics engine needed.
 */
export function createLaunchRig(opts: {
  scene: THREE.Scene;
  launcher: THREE.Object3D | null;
  onCount?: (count: number) => void;
  onLaunch?: () => void;
}): LaunchRig {
  const { scene, launcher } = opts;
  const ballRadius = 0.032;
  const countCap = 7;
  const balls: Ball[] = [];
  let count = 0;
  let currentMode: LaunchMode = "flat";
  let wheelMode: LaunchMode = "flat";

  // Catch zone centre on the floor (matches the tape square + rightBench's
  // "接球区 · CATCH" label and the barrel's horizontal aiming direction).
  const CATCH_X = 3.82;
  const CATCH_Z = 2.30;
  const LAUNCH_DELAY = 0.14;
  let puffTime = 10;
  const lastMuzzle = new THREE.Vector3(4.145, 1.36, 1.289);

  const ballGeo = new THREE.SphereGeometry(ballRadius, 24, 18);
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ea,
    roughness: 0.3,
    metalness: 0.02,
    emissive: new THREE.Color(0xfff0d2),
    emissiveIntensity: 0.28,
  });
  const seamMat = new THREE.MeshStandardMaterial({ color: 0xd8612a, roughness: 0.6 });

  const muzzle = scene.getObjectByName("launcher-muzzle");
  // Two horizontal motors pinch the ball from above and below (see rightBench):
  // the top wheel spins one way, the bottom wheel the other, both driving +Z.
  const wheelTop = scene.getObjectByName("launcher-wheel-top") ?? scene.getObjectByName("launcher-wheel-left");
  const wheelBottom = scene.getObjectByName("launcher-wheel-bottom") ?? scene.getObjectByName("launcher-wheel-right");
  const wheelBaseTop = wheelTop?.rotation.x ?? 0;
  const wheelBaseBottom = wheelBottom?.rotation.x ?? 0;
  let wheelAngle = 0;
  let wheelTime = 0;

  // A little tape cross on the floor marks where the ball tends to land.
  const markTarget = new THREE.Group();
  markTarget.name = "launch-target-mark";
  markTarget.position.set(CATCH_X, 0.031, CATCH_Z);
  const tapeMat = new THREE.MeshBasicMaterial({
    map: canvasTexture(128, 32, (ctx, w, h) => {
      ctx.fillStyle = "rgba(238,225,198,0.72)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(120,90,50,0.18)";
      for (let x = 0; x < w; x += 7) ctx.fillRect(x, 0, 2, h);
    }),
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  for (const rot of [0.55, -0.55]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.075), tapeMat);
    strip.rotation.set(-Math.PI / 2, 0, rot);
    strip.position.y = 0.002;
    strip.receiveShadow = true;
    markTarget.add(strip);
  }
  scene.add(markTarget);

  // A small warm air-puff at the muzzle: reads as the ball actually leaving the
  // round opening (and covers the spawn frame).
  const puffTex = canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,236,200,0.95)");
    g.addColorStop(0.35, "rgba(255,205,140,0.45)");
    g.addColorStop(1, "rgba(255,180,100,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const puffMat = new THREE.SpriteMaterial({
    map: puffTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const puff = new THREE.Sprite(puffMat);
  puff.name = "launch-muzzle-puff";
  puff.scale.setScalar(0.16);
  puff.position.copy(lastMuzzle);
  scene.add(puff);

  const seedRnd = () => Math.random();

  function spawnBall(mode: LaunchMode) {
    const spec = MODE_SPECS[mode];
    // 1) Start exactly at the centre of the round muzzle, a hair past the rim.
    const muzzlePos = new THREE.Vector3(4.145, 1.36, 1.289);
    if (muzzle) muzzle.getWorldPosition(muzzlePos);

    // 2) The ball follows the barrel's ACTUAL world direction (so the manual
    //    yaw/pitch controls really aim it). With the turret level and centred
    //    that direction is the horizontal LAUNCH_DIR aimed at the catch mark;
    //    all modes then start level and the spin curve bends up/down after the
    //    straight phase.
    const barrelDir = new THREE.Vector3(-0.306, 0, 0.952);
    if (muzzle) {
      muzzle.updateWorldMatrix(true, false);
      muzzle.getWorldDirection(barrelDir);
      if (barrelDir.lengthSq() < 0.01) barrelDir.set(-0.306, 0, 0.952);
      barrelDir.normalize();
    }
    lastMuzzle.copy(muzzlePos);
    puff.position.copy(muzzlePos).addScaledVector(barrelDir, 0.03);
    const start = muzzlePos.clone().addScaledVector(barrelDir, 0.025);

    const speed = spec.speed * (0.985 + seedRnd() * 0.03);
    const vel = barrelDir.clone().multiplyScalar(speed);

    const mesh = new THREE.Mesh(ballGeo, ballMat);
    mesh.name = "launch-ball";
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(start);
    mesh.rotation.set(seedRnd() * 3, seedRnd() * 3, 0);
    // tiny orange seam to make spin readable
    const seam = new THREE.Mesh(new THREE.TorusGeometry(ballRadius * 0.985, ballRadius * 0.055, 6, 28), seamMat);
    seam.rotation.x = Math.PI / 2;
    seam.castShadow = false;
    mesh.add(seam);
    scene.add(mesh);

    balls.push({
      mesh,
      vel,
      age: 0,
      bounces: 0,
      resting: false,
      fade: 1,
      delay: LAUNCH_DELAY,
      spinAccel: spec.spinAccel,
      straightT: spec.straightT,
      spin: spec.spin,
    });
    while (balls.length > countCap) {
      const old = balls.shift();
      if (old) {
        scene.remove(old.mesh);
        old.mesh.geometry = old.mesh.geometry; // shared geometry
      }
    }
  }

  function trigger(mode?: LaunchMode): number {
    if (mode && mode !== currentMode) {
      currentMode = mode;
      wheelMode = mode;
    }
    count += 1;
    wheelMode = currentMode;
    wheelTime = 0;
    puffTime = 0;
    spawnBall(currentMode);
    opts.onCount?.(count);
    opts.onLaunch?.();
    return count;
  }

  function update(dt: number) {
    // wheels spin for a beat, easing out
    wheelTime += dt;
    if (wheelTime < 1.8) {
      const k = Math.max(0, 1 - wheelTime / 1.8);
      const speed = 22 * (0.35 + k * 0.65);
      wheelAngle += speed * dt;
      const ws = MODE_SPECS[wheelMode];
      if (wheelTop) wheelTop.rotation.x = wheelBaseTop - wheelAngle * ws.top;
      if (wheelBottom) wheelBottom.rotation.x = wheelBaseBottom + wheelAngle * ws.bottom;
    }

    // muzzle air-puff
    puffTime += dt;
    if (puffTime < 0.3) {
      const k = puffTime / 0.3;
      puffMat.opacity = (1 - k) * 0.75;
      puff.scale.setScalar(0.16 + k * 0.62);
    } else if (puffMat.opacity !== 0) {
      puffMat.opacity = 0;
    }

    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.age += dt;
      if (b.delay > 0) {
        b.delay -= dt;
        // spin in place a touch while the friction wheels wind up
        b.mesh.rotation.x += dt * 9;
        continue;
      }
      if (!b.resting) {
        // Straight horizontal run first, then the symmetric spin curve.
        const flightT = b.age - LAUNCH_DELAY;
        if (flightT > b.straightT) b.vel.y += b.spinAccel * dt;
        b.mesh.position.addScaledVector(b.vel, dt);
        b.mesh.rotation.x += (b.vel.z * 5.5 + b.spin) * dt;
        b.mesh.rotation.z -= b.vel.x * dt * 5.5;
        const floor = ballRadius + 0.028;
        if (b.mesh.position.y <= floor) {
          b.mesh.position.y = floor;
          b.bounces += 1;
          // A dead-ish ping-pong ball on a wooden floor: short bounces, quick
          // roll-off, so it stays near the catch zone instead of rolling away.
          if (b.bounces <= 2 && Math.abs(b.vel.y) > 0.55) {
            b.vel.y = Math.abs(b.vel.y) * 0.3;
            b.vel.x *= 0.5;
            b.vel.z *= 0.5;
          } else {
            b.vel.set(0, 0, 0);
            b.resting = true;
          }
        }
        // Let the ball leave through the open front/sides of the diorama
        // instead of bouncing off invisible walls; drop it once it is outside.
        if (
          b.mesh.position.z > 4.08 ||
          b.mesh.position.x < -5.8 ||
          b.mesh.position.x > 5.8 ||
          b.mesh.position.y > 4.8
        ) {
          scene.remove(b.mesh);
          balls.splice(i, 1);
          continue;
        }
      }
      // fade old balls out gently
      if (b.age > 6.5) {
        b.fade -= dt * 0.6;
        b.mesh.scale.setScalar(Math.max(0.01, b.fade));
        if (b.fade <= 0.02) {
          scene.remove(b.mesh);
          balls.splice(i, 1);
        }
      }
    }
  }

  return {
    trigger,
    setMode(mode: LaunchMode) {
      currentMode = mode;
      wheelMode = mode;
      wheelTime = 0;
    },
    getMode: () => currentMode,
    update,
    getCount: () => count,
    markTarget,
    dispose() {
      for (const b of balls) scene.remove(b.mesh);
      balls.length = 0;
      scene.remove(markTarget);
      scene.remove(puff);
      puffTex.dispose();
      puffMat.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      seamMat.dispose();
      tapeMat.map?.dispose();
      tapeMat.dispose();
    },
  };
}
