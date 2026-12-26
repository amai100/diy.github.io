import { createWorkshop as buildWorkshop } from "./workshop";
import type { LaunchMode, PanelInset, WorkshopHandle, WorkshopOptions } from "./types";

export type { LaunchMode, PanelInset, WorkshopHandle, WorkshopOptions, ZoneId } from "./types";

export async function createWorkshop(options: WorkshopOptions): Promise<WorkshopHandle> {
  try {
    return await buildWorkshop(options);
  } catch (error) {
    options.onError?.(error);
    throw error;
  }
}
