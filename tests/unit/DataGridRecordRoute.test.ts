import { describe, expect, it } from "vitest";
import { dataGridRecordContext, dataGridRecordTarget, matchesDataGridRecordTarget } from "@/Application/Navigation/DataGridRecordRoute";

describe("database grid editor routes", () =>
{
    it("uses the database's route and encodes its record key without inventing parameters", () =>
    {
        expect(dataGridRecordTarget("Admin/Role/RoleMaster?QString1=Key&QString2=2001", "27 &x=5"))
            .toBe("/Admin/Role/RoleMaster?QString1=27+%26x%3D5&QString2=2001");
        expect(dataGridRecordTarget("Masters/Finance/BankCash?QString1=Key&QString2=2001", "6"))
            .toBe("/Masters/Finance/BankCash?QString1=6&QString2=2001");
    });

    it.each([null, "", "https://example.com/?key=Key", "//example.com/?key=Key", "javascript:Key",
        "DataGrid?QString=710301-02", "Admin/Role/RoleMaster", "Admin/Role/RoleMaster?QString1=0"])
    ("rejects missing, unsafe or non-template routes: %s", route =>
    {
        expect(dataGridRecordTarget(route, "27")).toBeNull();
    });

    it("requires the exact database parameters for a record route", () =>
    {
        const target = "/Admin/Role/RoleMaster?QString1=27&QString2=5";
        expect(matchesDataGridRecordTarget(target, "/admin/role/rolemaster", "?QString2=5&QString1=27")).toBe(true);
        expect(matchesDataGridRecordTarget(target, "/Admin/Role/RoleMaster", "?QString1=28&QString2=5")).toBe(false);
        expect(matchesDataGridRecordTarget(target, "/Other/Page", "?QString1=27&QString2=5")).toBe(false);
        expect(matchesDataGridRecordTarget(target, "/Admin/Role/RoleMaster", "?QString1=27&QString2=5&extra=1")).toBe(false);
    });

    it("rejects invalid history context and empty record keys", () =>
    {
        for (const state of [null, {}, {gridRecord: {}}, {gridRecord: {menuCode: "710301", actionCode: "02", key: " "}}])
            expect(dataGridRecordContext(state)).toBeNull();
        expect(dataGridRecordContext({gridRecord: {menuCode: "710301", actionCode: "02", key: "27"}}))
            .toEqual({menuCode: "710301", actionCode: "02", key: "27"});
        expect(dataGridRecordTarget("Role?QString1=Key", " ")).toBeNull();
    });
});
