import { createContext } from "react";
import type { PlatformGridSettingsStore } from "./PlatformGridSettingsStore.ts";
export { DefaultPlatformGridSettings } from "./PlatformGridSettings.ts";

/** Lightweight internal settings boundary; standalone grids retain isolated preferences. */
export const PlatformGridSettingsContext = createContext<PlatformGridSettingsStore | null>(null);
