export interface MenuWire
{
    readonly Menu_Code?: string | null;
    readonly Menu_Name?: string | null;
    readonly Menu_Description?: string | null;
    readonly Menu_Parent_Code?: string | null;
    readonly Menu_Icon?: string | null;
    readonly Menu_Sort_Order?: string | null;
    readonly Menu_Is_Last_Level?: boolean | null;
}

export interface MenuActionWire
{
    readonly Menu_Code?: string | null;
    readonly Action_Code?: string | null;
    readonly Action_Name?: string | null;
    readonly Action_Icon?: string | null;
    readonly Menu_Action_Route?: string | null;
}

export interface MenuResponse
{
    readonly tables: {
        readonly Login_Branch_Menus?: readonly MenuWire[];
        readonly Login_Branch_Menus_Actions?: readonly MenuActionWire[];
    };
    readonly outputParameters: Record<string, unknown>;
}
