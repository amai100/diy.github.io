import * as THREE from "three";
import type { ZoneId } from "./types";

export interface CameraPreset {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

const raw: Record<ZoneId, { pos: [number, number, number]; target: [number, number, number]; fov: number }> = {
  overview: { pos: [14.21, 9.18, 18.89], target: [-3.6, 1.9, 0.3], fov: 31 },
  workbench: { pos: [0.62, 2.9, 0.85], target: [-2.2, 1.74, -2.86], fov: 35 },
  archive: { pos: [1.02, 2.22, -0.28], target: [0.02, 2.06, -3.27], fov: 31 },
  launcher: { pos: [6.9, 2.45, 5.5], target: [4.0, 1.1, 1.15], fov: 34 },
  resources: { pos: [-2.42, 2.68, 1.42], target: [-5.28, 2.46, -1.86], fov: 35 },
  contact: { pos: [-2.15, 2.45, 4.2], target: [-4.94, 2.02, 1.72], fov: 34 },
};

export function getPreset(zone: ZoneId, aspect: number): CameraPreset {
  // Portrait overview: a focused crop of the heart of the room (workbench,
  // monitor, launcher), so the main hotspots are on-screen above the hero copy.
  if (zone === "overview" && aspect < 0.9) {
    return {
      position: new THREE.Vector3(17.73, 8.34, 17.65),
      target: new THREE.Vector3(1.0, 1.5, 0.2),
      fov: 36,
    };
  }
  const r = raw[zone];
  const pos = new THREE.Vector3(...r.pos);
  const target = new THREE.Vector3(...r.target);
  let fov = r.fov;
  // Wide, short windows otherwise leave the diorama small and low with a lot
  // of empty space above/right. On landscape screens widen the framing
  // progressively: zoom in a little, pan the room right and lift it up.
  if (zone === "overview") {
    const wide = THREE.MathUtils.clamp((aspect - 1.45) / 0.7, 0, 1);
    if (wide > 0) {
      target.x = THREE.MathUtils.lerp(target.x, -4.65, wide);
      target.y = THREE.MathUtils.lerp(target.y, 0.65, wide);
      fov = THREE.MathUtils.lerp(fov, 26.3, wide);
    }
  }
  // Portrait panels: step back so the zone still reads above the bottom sheet.
  if (aspect < 0.9) {
    const k = 1.58;
    const offset = pos.clone().sub(target).multiplyScalar(k);
    pos.copy(target).add(offset);
  } else if (aspect < 1.25) {
    const k = zone === "overview" ? 1.16 : 1.22;
    const offset = pos.clone().sub(target).multiplyScalar(k);
    pos.copy(target).add(offset);
  }
  return { position: pos, target, fov };
}

export function clampCameraForOrbit(controls: { target: THREE.Vector3 }): void {
  controls.target.x = THREE.MathUtils.clamp(controls.target.x, -6.5, 6);
  controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.2, 4.2);
  controls.target.z = THREE.MathUtils.clamp(controls.target.z, -4.2, 4.5);
}
