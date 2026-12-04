import { describe, expect, it } from "vitest";
import { isDatabaseIconName, resolveDatabaseIconName } from "@/Presentation/ModelComponents/DatabaseIcon/IconName";
import { renderToStaticMarkup } from "react-dom/server";
import { DatabaseIcon, renderDatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";

describe("database-selectable icon identifiers", () =>
{
    it("renders an Ant Design SVG for an allowed database icon", () =>
    {
        const markup = renderToStaticMarkup(<DatabaseIcon name="HomeIcon" />);
        expect(markup).toContain("<svg");
        expect(markup).toContain('data-icon-name="HomeIcon"');
    });
    it("recognizes literal legacy EJ2 icon identifiers from existing database rows", () =>
    {
        expect(resolveDatabaseIconName("e-icons e-plus")).toBe("PlusIcon");
        expect(resolveDatabaseIconName("e-icons e-edit")).toBe("EditIcon");
        expect(resolveDatabaseIconName("e-icons e-settings")).toBe("SettingsIcon");
        expect(renderToStaticMarkup(<DatabaseIcon name="e-icons e-trash" />)).toContain("<svg");
        expect(resolveDatabaseIconName("e-icons something e-plus")).toBeNull();
    });
    it.each([ "HomeIcon", "SaveIcon", "TrashIcon", "FolderOpenIcon" ])("accepts the SVG export pattern %s", (name) =>
    {
        expect(isDatabaseIconName(name)).toBe(true);
    });
    it("leaves unsupported identifiers empty", () =>
    {
        expect(renderToStaticMarkup(<DatabaseIcon name="UnknownIcon" />)).toBe("");
    });
    it("uses the next configured icon when the preferred icon is missing or unsupported", () =>
    {
        const icon = renderDatabaseIcon(null, "UnknownIcon", "e-icons e-edit", "HomeIcon");
        expect(renderToStaticMarkup(icon)).toContain('data-icon-name="e-icons e-edit"');
        expect(renderDatabaseIcon("UnknownIcon", "", null)).toBeNull();
    });
    it.each([ "e-icons e-save", "save", "https://example.com/a.svg", "<svg onload=alert(1) />", "", "Save Icon" ])
        ("rejects non-component values: %s", (name) =>
        {
            expect(isDatabaseIconName(name)).toBe(false);
        });
});
