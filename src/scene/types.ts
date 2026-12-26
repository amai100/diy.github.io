import type { ZoneId } from "../data/types";

export type { ZoneId };

/** The three launcher modes shown on the console: 上旋 / 下旋 / 直球. */
export type LaunchMode = "topspin" | "backspin" | "flat";

export interface WorkshopOptions {
  /** Full-viewport element that the 3D canvas + hotspot labels are mounted into. */
  container: HTMLElement;
  /** Fired after fonts + first frame are painted. */
  onReady?: () => void;
  /** Fired when the visitor clicks an object/hotspot inside the 3D room. */
  onZoneChange?: (zone: ZoneId) => void;
  /** Fired when the launch interaction is triggered from the room itself. */
  onLaunchCount?: (count: number) => void;
  /** Fired when the launcher mode changes (console buttons, keys or UI). */
  onLaunchModeChange?: (mode: LaunchMode) => void;
  /** Fired when the manual head pitch changes (degrees; + = muzzle up). */
  onHeadPitchChange?: (degrees: number) => void;
  /** Fired when the manual turntable yaw changes (degrees; + = right). */
  onYawChange?: (degrees: number) => void;
  /** Fired when the visitor enters / leaves the first-person walk-in mode. */
  onFirstPersonChange?: (active: boolean) => void;
  onError?: (error: unknown) => void;
}

export interface PanelInset {
  open: boolean;
  right?: number;
  bottom?: number;
}

export interface WorkshopHandle {
  /**
   * Move the camera to a zone. `notify` defaults to false so the UI can call this
   * without causing a loop; hotspot clicks go through `onZoneChange` instead.
   */
  focusZone: (zone: ZoneId, options?: { notify?: boolean; immediate?: boolean }) => void;
  /** Tell the scene how much of the viewport is covered by a UI panel. */
  setPanelInset: (inset: PanelInset) => void;
  /** Launch one ping-pong ball (optionally choosing the mode first). */
  triggerLaunch: (mode?: LaunchMode) => void;
  /** Choose the current launch mode (topspin / backspin / flat). */
  setLaunchMode: (mode: LaunchMode) => void;
  /** Walk into the room as a person (WASD + drag to look). */
  enterFirstPerson: () => void;
  /** Leave first-person mode and glide back to the overview diorama. */
  exitFirstPerson: () => void;
  /** Touch controls: movement axes in [-1, 1] (forward, right) from the joystick. */
  setTouchMove: (forward: number, strafe: number) => void;
  /** Touch controls: hold/toggle crouch. */
  setTouchCrouch: (crouch: boolean) => void;
  /** Touch controls: jump (ignored when airborne / crouched / under low cover). */
  jump: () => void;
  /** Optional mute toggle for the small procedural room-tone layer. */
  setMuted?: (muted: boolean) => void;
  dispose: () => void;
}
