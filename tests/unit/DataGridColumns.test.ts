import { describe, expect, it } from "vitest";
import { dataGridColumns, isDataGridCodeForAction, parseDataGridColumn, resolveDataGridCode } from "@/Domain/DataGrid/DataGridColumns";
import { displayValue } from "@/Presentation/ModelComponents/DataGrid/DataGridCsv";

describe("Generic SQL alias driven DataGrid", () =>
{
    it("keeps configured IDs exactly and rejects rewritten results", () =>
    {
        expect(resolveDataGridCode("010901-02")).toBe("010901-02");
        expect(resolveDataGridCode("010901-03")).toBe("010901-03");
        expect(resolveDataGridCode("010901-04")).toBe("010901-04");
        expect(resolveDataGridCode("710301-02")).toBe("710301-02");
        expect(resolveDataGridCode("710325-01")).toBe("710325-01");
        expect(resolveDataGridCode("710301-12")).toBe("710301-12");
        expect(isDataGridCodeForAction("010901-04", "010901-04")).toBe(true);
        expect(resolveDataGridCode("custom-grid")).toBe("custom-grid");
        expect(resolveDataGridCode("710301-00")).toBe("710301-00");
        expect(isDataGridCodeForAction("710301-02", "710301-12")).toBe(false);
        expect(isDataGridCodeForAction("710301-03", "710301-13")).toBe(false);
        expect(isDataGridCodeForAction("710301-04", "710301-14")).toBe(false);
        expect(isDataGridCodeForAction("710325-01", "710325-12")).toBe(false);
        expect(isDataGridCodeForAction("010901-04", "010901-13")).toBe(false);
        expect(isDataGridCodeForAction("010901-04", "010903-14")).toBe(false);
        expect(() => resolveDataGridCode("")).toThrow("Invalid");
        expect(() => resolveDataGridCode("   ")).toThrow("Invalid");
        expect(() => resolveDataGridCode("too-long-grid-id")).toThrow("Invalid");
    });

    it("parses action, date, number, colored, hidden and aggregate aliases", () =>
    {
        expect(parseDataGridColumn("ED_Edit")).toMatchObject({ command: "edit", heading: "Edit", kind: "action" });
        expect(parseDataGridColumn("DL_Delete")).toMatchObject({ command: "delete", heading: "Delete" });
        expect(parseDataGridColumn("RP_Edit")).toMatchObject({ command: "reset-password" });
        expect(parseDataGridColumn("LA_Role Name")).toMatchObject({ heading: "Role Name", kind: "text" });
        expect(parseDataGridColumn("CA_Active")).toMatchObject({ kind: "boolean", align: "Center" });
        expect(parseDataGridColumn("DT_Created on")).toMatchObject({ kind: "date", heading: "Created on" });
        expect(parseDataGridColumn("N2_Amount")).toMatchObject({ kind: "number", decimals: 2 });
        expect(parseDataGridColumn("R2C1_Amount")).toMatchObject({ prefix: "R2C1", kind: "number", decimals: 2 });
        expect(parseDataGridColumn("T3_Total")).toMatchObject({ kind: "number", decimals: 3, total: true });
        expect(parseDataGridColumn("HC_ColorCAC1")).toMatchObject({ kind: "hidden" });
        expect(parseDataGridColumn("IV_Pic")).toMatchObject({ kind: "image" });
        expect(parseDataGridColumn("Role_Name")).toMatchObject({ kind: "text", heading: "Role Name" });
    });

    it("supports schema metadata even when a query returns no records", () =>
    {
        expect(dataGridColumns([], [ "ED_Edit", "LA_Role Name" ]).map((c) => c.heading)).toEqual([ "Edit", "Role Name" ]);
        expect(dataGridColumns([ { "ED_Edit": 1, "LA_Role Name": "Admin" } ]).map((c) => c.field)).toEqual([ "ED_Edit", "LA_Role Name" ]);
    });

    it.each([
        [ "DD_Recorded", "2026-12-03T21:07:09.1234567+05:30", "03-Dec-2026 21:07:09" ],
        [ "DT_Recorded", "2026-12-03T01:02:03Z", "03-Dec-2026 01:02:03" ],
        [ "DE_Recorded", "2026-12-03 15:02:03", "03-Dec-2026 15:02:03" ],
        [ "DD_Recorded", "2026-12-03", "03-Dec-2026 00:00:00" ],
        [ "DD_Recorded", null, "—" ],
        [ "DD_Recorded", "unknown", "unknown" ],
    ])("formats %s value %s", (alias, value, expected) =>
    {
        expect(displayValue(value, parseDataGridColumn(alias))).toBe(expected);
    });
});
