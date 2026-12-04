import type { DataGridConfiguration } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";

/** Provider-wide presentation choices; column layouts and search text remain grid-local. */
export type PlatformGridSettings = Pick<DataGridConfiguration, "density" | "searchMode" | "stripedRows">;

/** Default presentation shared by grids beneath one platform UI provider. */
export const DefaultPlatformGridSettings: PlatformGridSettings = Object.freeze({ density: "standard", searchMode: "global", stripedRows: false });
