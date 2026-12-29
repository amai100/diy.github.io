import * as THREE from "three";
import type { ZoneId, ZoneMeta } from "../data/types";
import { ANCHORS } from "./layout";
import { tr } from "../i18n";

interface HotspotDef {
  zone: ZoneId;
  anchor: keyof typeof ANCHORS;
  radius: number;
}

const DEFS: HotspotDef[] = [
  { zone: "workbench", anchor: "workbenchHotspot", radius: 0.46 },
  { zone: "archive", anchor: "monitorHotspot", radius: 0.4 },
  { zone: "launcher", anchor: "launcherHotspot", radius: 0.52 },
  { zone: "resources", anchor: "resourcesHotspot", radius: 0.5 },
  { zone: "contact", anchor: "contactHotspot", radius: 0.38 },
];

export interface HotspotController {
  layer: HTMLDivElement;
  hitMeshes: THREE.Mesh[];
  zoneByMesh: Map<THREE.Object3D, ZoneId>;
  update: (camera: THREE.PerspectiveCamera, width: number, height: number) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

export function createHotspots(
  container: HTMLElement,
  zones: ZoneMeta[],
  onSelect: (zone: ZoneId) => void
): HotspotController {
  const layer = document.createElement("div");
  layer.className = "hotspot-layer";
  layer.setAttribute("aria-label", tr("工房里的地点", "Places in the workshop"));
  container.appendChild(layer);

  const meta = new Map(zones.map((z) => [z.id, z]));
  const buttons = new Map<ZoneId, HTMLButtonElement>();
  const anchors = new Map<ZoneId, THREE.Vector3>();

  for (const def of DEFS) {
    const z = meta.get(def.zone);
    if (!z) continue;
    const pos = new THREE.Vector3(...ANCHORS[def.anchor]);
    anchors.set(def.zone, pos);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hotspot";
    btn.dataset.zone = def.zone;
    btn.setAttribute("aria-label", tr(`前往${z.label}：${z.description}`, `Open ${z.label}: ${z.description}`));
    btn.innerHTML = `<span class="hotspot__dot" aria-hidden="true"></span><span class="hotspot__tag"><span class="hotspot__num">${z.index}</span><span>${z.label}</span></span>`;
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onSelect(def.zone);
    });
    layer.appendChild(btn);
    buttons.set(def.zone, btn);
  }

  // Invisible, click-friendly spheres near the anchors. Raycasting against the
  // real props works too; these just make the "click around the room" feeling forgiving.
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
    colorWrite: false,
  });
  const hitMeshes: THREE.Mesh[] = [];
  const zoneByMesh = new Map<THREE.Object3D, ZoneId>();
  for (const def of DEFS) {
    const pos = anchors.get(def.zone);
    if (!pos) continue;
    const m = new THREE.Mesh(new THREE.SphereGeometry(def.radius, 12, 8), hitMat);
    m.position.copy(pos);
    m.name = `hotspot-hit-${def.zone}`;
    m.userData.zone = def.zone;
    m.renderOrder = -1;
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = false;
    zoneByMesh.set(m, def.zone);
    hitMeshes.push(m);
  }

  const tmp = new THREE.Vector3();
  let visible = true;
  // Avoid a style write for every label on every frame when the camera is still.
  const last = new Map<ZoneId, { x: number; y: number; off: boolean }>();

  return {
    layer,
    hitMeshes,
    zoneByMesh,
    update(camera, width, height) {
      if (!visible) return;
      for (const [zone, btn] of buttons) {
        const p = anchors.get(zone);
        if (!p) continue;
        tmp.copy(p).project(camera);
        const rawX = (tmp.x * 0.5 + 0.5) * width;
        const rawY = (-tmp.y * 0.5 + 0.5) * height;
        // Keep the pill fully on-screen; the dot can sit a few px off its anchor
        // when a hotspot is near the edge (e.g. 04 on a narrow phone).
        const marginX = width < 600 ? 56 : 34;
        const marginY = width < 600 ? 68 : 28;
        const x = Math.min(width - marginX, Math.max(marginX, rawX));
        const y = Math.min(height - marginY, Math.max(marginY, rawY));
        const off = tmp.z > 1 || tmp.z < -1 || rawX < -30 || rawX > width + 30 || rawY < -10 || rawY > height + 10;
        const prev = last.get(zone) ?? { x: Number.NaN, y: Number.NaN, off: false };
        if (off) {
          if (!prev.off) {
            btn.style.opacity = "0";
            btn.style.pointerEvents = "none";
            prev.off = true;
          }
        } else if (prev.off || !Number.isFinite(prev.x) || !Number.isFinite(prev.y) || Math.abs(prev.x - x) > 0.2 || Math.abs(prev.y - y) > 0.2) {
          btn.style.opacity = "";
          btn.style.pointerEvents = "";
          btn.style.left = `${x.toFixed(1)}px`;
          btn.style.top = `${y.toFixed(1)}px`;
          prev.x = x;
          prev.y = y;
          prev.off = false;
        }
        last.set(zone, prev);
      }
    },
    setVisible(v) {
      visible = v;
      layer.style.display = v ? "" : "none";
    },
    dispose() {
      layer.remove();
      for (const m of hitMeshes) {
        m.geometry.dispose();
        m.parent?.remove(m);
      }
      hitMat.dispose();
    },
  };
}
