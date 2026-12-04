import { createContext } from "react";

/** Complete filtered eligibility supplied by the cached dataset processor. */
export const DataGridSelectionScope = createContext<ReadonlySet<string> | null>(null);
