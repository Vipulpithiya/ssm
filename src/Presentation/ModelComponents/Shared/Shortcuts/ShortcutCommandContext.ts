import { createContext } from "react";
import type { ShortcutCommand } from "./ShortcutDefinitions.ts";

/** Stores commands that do not need a visible button, such as Home navigation. */
export const ShortcutCommandContext = createContext<Map<ShortcutCommand, () => void> | null>(null);
