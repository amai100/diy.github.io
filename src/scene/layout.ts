/**
 * World layout for the workshop diorama. Units = metres.
 * x: left(-) → right(+), y: up, z: back(-) → front(+).
 * Two cutaway walls: left wall at x≈-5.6 and back wall at z≈-3.8.
 */

export const ROOM = {
  left: -5.6,
  right: 5.6,
  back: -3.8,
  front: 3.8,
  wallTop: 4.2,
  floorY: 0,
  wallThickness: 0.28,
  plinthHeight: 0.34,
  plinthMargin: 0.32,
} as const;

export const DESK = {
  x0: -4.75,
  x1: 1.2,
  z0: -3.55,
  z1: -2.5,
  topY: 1.36,
  topThickness: 0.09,
} as const;

/** Pegboard on the left wall, facing +x. */
export const PEGBOARD = {
  x: -5.44,
  z0: -3.45,
  z1: -0.5,
  y0: 1.72,
  y1: 3.48,
} as const;

/** Tall shelving unit on the left wall, front half. */
export const TALL_SHELF = {
  x0: -5.38,
  x1: -4.46,
  z0: 0.05,
  z1: 2.75,
  y0: 0,
  y1: 2.95,
} as const;

/** Rolling test bench in the right foreground. */
export const RIGHT_BENCH = {
  x0: 3.15,
  x1: 5.28,
  z0: 0.12,
  z1: 1.78,
  topY: 0.96,
} as const;

/** 3D printer station under the window. */
export const PRINTER_STATION = {
  x0: 2.72,
  x1: 4.1,
  z0: -3.62,
  z1: -2.72,
  topY: 0.78,
} as const;

export const WINDOW = {
  x0: 2.9,
  x1: 5.05,
  y0: 1.78,
  y1: 3.5,
  z: -3.78,
} as const;

/** World-space anchors for hotspots, camera presets and interactions. */
export const ANCHORS = {
  workbenchHotspot: [-2.55, 2.12, -2.72] as [number, number, number],
  monitorHotspot: [0.08, 2.24, -3.16] as [number, number, number],
  launcherHotspot: [4.28, 1.62, 0.82] as [number, number, number],
  resourcesHotspot: [-5.18, 2.72, -2.02] as [number, number, number],
  contactHotspot: [-4.86, 2.34, 1.72] as [number, number, number],
  deskCenter: [-1.7, 1.65, -2.85] as [number, number, number],
  launcher: [4.28, 1.25, 0.82] as [number, number, number],
  robotArmSpot: [4.98, 0.97, 1.38] as [number, number, number],
} as const;

export type AnchorKey = keyof typeof ANCHORS;
