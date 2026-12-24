import { beforeEach, describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("@/Infrastructure/Api/Index", () => ({ apiClient: mocked }));
import { dataGridService } from "@/Infrastructure/DataGrid/DataGridService";

function initialize(code: string, fields: readonly string[], overrides: Record<string, unknown> = {}): void
{
    mocked.post.mockResolvedValueOnce({ data: { tables: { sp_DataGrid_Initialize: [ {
        DataGrid_QString: code,
        DataGrid_Settings_JSON: JSON.stringify({ DataGrid_QString: code, DataGrid_Page_Heading: "Roles", DataGrid_Edit_Route: "Administration/Security/Roles" }),
        DataGrid_DropDowns_JSON: JSON.stringify([ { DataGrid_DropDown_Value: 0, DataGrid_DropDown_Text: "All" } ]),
        DataGrid_Selected_DropDown_Value: 0,
        DataGrid_Selected_Button_Click: 0,
        DataGrid_Frozen_Cols: 2,
        DataGrid_Columns_JSON: JSON.stringify(fields.map((Field, index) => ({ Ordinal: index + 1, Field }))),
        ...overrides,
    } ] } } });
}

function execute(code: string, rows: readonly Record<string, unknown>[], overrides: Record<string, unknown> = {}): void
{
    mocked.post.mockResolvedValueOnce({ data: { tables: { sp_DataGrid_Execute: [ {
        DataGrid_QString: code,
        DataGrid_Rows_JSON: JSON.stringify(rows),
        DataGrid_Row_Count: rows.length,
        ...overrides,
    } ] } } });
}

beforeEach(() => { mocked.post.mockReset(); });

describe("Two SQL-backed DataGrid endpoints", () =>
{
    it.each([
        [ "010901-02", "010901-02", "ED_Edit" ],
        [ "010901-03", "010901-03", "DL_Delete" ],
        [ "010901-04", "010901-04", "LA_GL Name" ],
        [ "710301-02", "710301-02", "ED_Edit" ],
        [ "710301-03", "710301-03", "DL_Delete" ],
        [ "710301-04", "710301-04", "LA_Role Name" ],
        [ "710325-01", "710325-01", "RP_Edit" ],
        [ "custom-grid", "custom-grid", "LA_Name" ],
    ])("loads %s with Initialize followed by Execute", async (action, code, firstField) =>
    {
        const secondField = firstField === "LA_Role Name" ? "LA_Description" : "LA_Role Name";
        initialize(code, [ firstField, secondField, "CA_Active" ]);
        execute(code, [ { [firstField]: 1, [secondField]: "Admin", CA_Active: true } ]);
        const data = await dataGridService.load(action);
        expect(data.configuration).toMatchObject({ code, heading: "Roles", frozenColumns: 2, columns: [ firstField, secondField, "CA_Active" ] });
        expect(data.rows).toHaveLength(1);
        expect(mocked.post).toHaveBeenNthCalledWith(1, "/api/System/DataGrid/Initialize", {
            ActionQString: action, DropDown_Value: -1, Button_Click: -1,
        }, { signal: undefined });
        expect(mocked.post).toHaveBeenNthCalledWith(2, "/api/System/DataGrid/Execute", {
            ActionQString: action, DropDown_Value: 0, Button_Click: 0,
        }, { signal: undefined });
        expect(JSON.stringify(mocked.post.mock.calls)).not.toMatch(/Session_|DataGrid_Button_Click_SQL/u);
    });

    it.each([
        [ "710301-02", "710301-12" ],
        [ "710301-03", "710301-13" ],
        [ "710301-04", "710301-14" ],
        [ "710325-01", "710325-12" ],
    ])("rejects a rewritten ID for %s", async (action, rewritten) =>
    {
        initialize(rewritten, [ "LA_Name" ]);
        await expect(dataGridService.initialize(action)).rejects.toThrow("configuration was not returned");
        expect(mocked.post).toHaveBeenCalledTimes(1);
    });

    it.each([ "", "   ", "too-long-grid-id" ])("blocks invalid ID %s before HTTP", async (id) =>
    {
        await expect(dataGridService.initialize(id)).rejects.toThrow("Invalid");
        expect(mocked.post).not.toHaveBeenCalled();
    });

    it("keeps declared columns when Execute returns zero rows", async () =>
    {
        initialize("010101-02", [ "ED_Edit", "LA_UOM Name" ], { DataGrid_Frozen_Cols: 1 });
        execute("010101-02", []);
        const data = await dataGridService.load("010101-02");
        expect(data.rows).toEqual([]);
        expect(data.configuration.columns).toEqual([ "ED_Edit", "LA_UOM Name" ]);
        expect(data.configuration.frozenColumns).toBe(1);
    });

    it("refreshes records using Execute alone", async () =>
    {
        initialize("710301-02", [ "LA_Name" ]);
        const config = await dataGridService.initialize("710301-02");
        execute("710301-02", [ { LA_Name: "Before" } ]);
        expect(await dataGridService.execute("710301-02", config)).toHaveLength(1);
        execute("710301-02", [ { LA_Name: "After" } ]);
        expect(await dataGridService.execute("710301-02", config)).toEqual([ { LA_Name: "After" } ]);
        expect(mocked.post.mock.calls.map((call) => call[0])).toEqual([
            "/api/System/DataGrid/Initialize", "/api/System/DataGrid/Execute", "/api/System/DataGrid/Execute",
        ]);
    });

    it("forwards cancellation to both HTTP requests", async () =>
    {
        const signal = new AbortController().signal;
        initialize("710301-02", [ "ED_Edit" ]);
        execute("710301-02", []);
        await dataGridService.load("710301-02", signal);
        expect(mocked.post.mock.calls[0]?.[2]).toMatchObject({ signal });
        expect(mocked.post.mock.calls[1]?.[2]).toMatchObject({ signal });
    });

    it("fails closed on invalid Initialize metadata", async () =>
    {
        mocked.post.mockResolvedValueOnce({ data: { tables: {} } });
        await expect(dataGridService.initialize("710301-02")).rejects.toThrow("initialization result");
        initialize("710301-03", [ "DL_Delete" ]);
        await expect(dataGridService.initialize("710301-02")).rejects.toThrow("configuration was not returned");
        initialize("710301-02", [ "ED_Edit" ], { DataGrid_Settings_JSON: "{" });
        await expect(dataGridService.initialize("710301-02")).rejects.toThrow("invalid DataGrid_Settings_JSON");
        initialize("710301-02", [ "ED_Edit" ], { DataGrid_DropDowns_JSON: "not JSON" });
        await expect(dataGridService.initialize("710301-02")).rejects.toThrow("invalid DataGrid_DropDowns_JSON");
        initialize("710301-02", [ "ED_Edit" ], { DataGrid_Selected_Button_Click: -9 });
        await expect(dataGridService.initialize("710301-02")).rejects.toThrow("invalid button selection");
    });

    it("rejects inconsistent Execute response", async () =>
    {
        initialize("710301-02", [ "ED_Edit" ]);
        const config = await dataGridService.initialize("710301-02");
        execute("710301-02", [], { DataGrid_Rows_JSON: "[null]" });
        await expect(dataGridService.execute("710301-02", config)).rejects.toThrow("invalid Grid row");
        execute("710301-02", [], { DataGrid_Row_Count: 12 });
        await expect(dataGridService.execute("710301-02", config)).rejects.toThrow("inconsistent DataGrid row count");
        execute("710301-03", []);
        await expect(dataGridService.execute("710301-02", config)).rejects.toThrow("requested DataGrid rows");
        await expect(dataGridService.execute("710301-03", config)).rejects.toThrow("selection does not match");
    });

    it("sorts Initialize column metadata by SQL ordinal", async () =>
    {
        initialize("710301-02", [ "LA_Name", "DT_Created on" ],
            { DataGrid_Columns_JSON: '[{"Ordinal":2,"Field":"DT_Created on"},{"Ordinal":1,"Field":"LA_Name"}]' });
        const result = await dataGridService.initialize("710301-02");
        expect(result.configuration.columns).toEqual([ "LA_Name", "DT_Created on" ]);
    });
});
