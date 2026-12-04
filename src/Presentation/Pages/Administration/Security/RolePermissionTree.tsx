import { DownOutlined as ChevronDownIcon, RightOutlined as ChevronRightIcon } from "@ant-design/icons";
import { useMemo } from "react";
import type { MenuAction, MenuNode } from "@/Domain/Navigation/Index";
import { catalogPermissionRows, permissionKey } from "@/Domain/Roles/RolePermissions";
import { CheckBox } from "@/Presentation/ModelComponents/CheckBox/CheckBox";
import { DatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";

interface RolePermissionTreeProps
{
    readonly menus: readonly MenuNode[];
    readonly selected: ReadonlySet<string>;
    readonly expanded: ReadonlySet<string>;
    readonly searching: boolean;
    readonly disabled: boolean;
    readonly onExpand: (code: string) => void;
    readonly onSelect: (keys: readonly string[], checked: boolean) => void;
}

/** Standard CRUD actions get their own matrix column; anything else is shown as a labelled chip. */
const StandardColumns = [ "new", "edit", "delete", "view" ] as const;
type StandardColumn = typeof StandardColumns[number];
const ColumnTitles: Readonly<Record<StandardColumn, string>> = { new: "New", edit: "Edit", delete: "Delete", view: "View" };

function standardColumnOf(action: MenuAction): StandardColumn | null
{
    const name = action.name.trim().toLocaleLowerCase();
    return (StandardColumns as readonly string[]).includes(name) ? name as StandardColumn : null;
}

function splitActions(node: MenuNode): { readonly standard: ReadonlyMap<StandardColumn, MenuAction>; readonly other: readonly MenuAction[] }
{
    const standard = new Map<StandardColumn, MenuAction>();
    const other: MenuAction[] = [];
    for (const action of node.actions)
    {
        const column = standardColumnOf(action);
        if (column && !standard.has(column)) standard.set(column, action);
        else other.push(action);
    }
    return { standard, other };
}

function accessLevel(selectedCount: number, total: number): "full" | "partial" | "none"
{
    if (total > 0 && selectedCount === total) return "full";
    return selectedCount > 0 ? "partial" : "none";
}

const AccessText = { full: "Full access", partial: "Partial", none: "No access" } as const;

type MatrixRow =
    | { readonly kind: "group"; readonly node: MenuNode; readonly depth: number; readonly open: boolean; readonly keys: readonly string[] }
    | { readonly kind: "screen"; readonly node: MenuNode; readonly depth: number };

/** Flattens the visible tree into matrix rows (module bands followed by their screens). */
function buildRows(menus: readonly MenuNode[], expanded: ReadonlySet<string>, searching: boolean, depth = 0): MatrixRow[]
{
    return menus.flatMap((node): MatrixRow[] =>
    {
        if (node.children.length === 0) return [ { kind: "screen", node, depth } ];
        const open = searching || expanded.has(node.code);
        const rows: MatrixRow[] = [ { kind: "group", node, depth, open, keys: keysOf(node) } ];
        if (open)
        {
            // A module that also owns actions shows them on its own row above its screens.
            if (node.actions.length > 0) rows.push({ kind: "screen", node, depth: depth + 1 });
            rows.push(...buildRows(node.children, expanded, searching, depth + 1));
        }
        return rows;
    });
}

function keysOf(node: MenuNode): readonly string[]
{
    return catalogPermissionRows([ node ]).map((row) => permissionKey(row.Role_Menu_Action_Menu_Code, row.Role_Menu_Action_Action_Code));
}

function GroupRow({ row, selected, disabled, columnCount, onExpand, onSelect }: {
    readonly row: Extract<MatrixRow, { kind: "group" }>;
    readonly selected: ReadonlySet<string>;
    readonly disabled: boolean;
    readonly columnCount: number;
    readonly onExpand: (code: string) => void;
    readonly onSelect: (keys: readonly string[], checked: boolean) => void;
}): React.JSX.Element
{
    const { node, depth, open, keys } = row;
    const count = keys.filter((key) => selected.has(key)).length;
    const level = accessLevel(count, keys.length);
    const screens = node.children.length;

    return <tr className="role-matrix__group-row"><td colSpan={columnCount}>
        <div className={`role-matrix__group role-matrix__group--depth-${Math.min(depth, 2)}`}
            style={{ "--rm-depth": depth } as React.CSSProperties}>
            <div className="role-matrix__group-title">
                <button type="button" className="role-matrix__toggle" aria-label={`${open ? "Collapse" : "Expand"} ${node.name}`}
                    aria-expanded={open} onClick={() => onExpand(node.code)}>{open ? <ChevronDownIcon /> : <ChevronRightIcon />}</button>
                {node.icon ? <span className="role-matrix__group-icon" aria-hidden="true"><DatabaseIcon name={node.icon} /></span> : null}
                {keys.length > 0 ? <CheckBox label={node.name} disabled={disabled}
                    checked={count === keys.length} indeterminate={count > 0 && count < keys.length}
                    onChange={(checked) => onSelect(keys, checked)} />
                    : <span className="role-matrix__group-name">{node.name}</span>}
                <span className="role-matrix__group-meta">{`${screens} screen${screens === 1 ? "" : "s"}`}</span>
            </div>
            <div className="role-matrix__group-status">
                <span className={`role-matrix__pill role-matrix__pill--${level}`} title={`${count} of ${keys.length} actions allowed`}>
                    {AccessText[level]} <b>{count}/{keys.length}</b>
                </span>
            </div>
        </div>
    </td></tr>;
}

function ScreenRow({ row, selected, disabled, columns, onSelect }: {
    readonly row: Extract<MatrixRow, { kind: "screen" }>;
    readonly selected: ReadonlySet<string>;
    readonly disabled: boolean;
    readonly columns: readonly StandardColumn[];
    readonly onSelect: (keys: readonly string[], checked: boolean) => void;
}): React.JSX.Element
{
    const { node, depth } = row;
    const keys = node.actions.map((action) => permissionKey(node.code, action.code));
    const count = keys.filter((key) => selected.has(key)).length;
    const level = accessLevel(count, keys.length);
    const { standard, other } = splitActions(node);
    const toggle = (action: MenuAction, checked: boolean): void => onSelect([ permissionKey(node.code, action.code) ], checked);

    return <tr className={`role-matrix__row role-matrix__row--${level}`}
        style={{ "--rm-depth": depth} as React.CSSProperties}>
        <td className="role-matrix__screen">
            {node.icon ? <span className="role-matrix__screen-icon" aria-hidden="true"><DatabaseIcon name={node.icon} /></span>
                : <span className="role-matrix__screen-dot" aria-hidden="true" />}
            {keys.length > 0 ? <CheckBox label={node.name} disabled={disabled}
                checked={count === keys.length} indeterminate={count > 0 && count < keys.length}
                onChange={(checked) => onSelect(keys, checked)} />
                : <span className="role-matrix__screen-name">{node.name}</span>}
        </td>
        <td className="role-matrix__access">
            <span className={`role-matrix__count role-matrix__count--${level}`} title={`${count} of ${keys.length} actions allowed`}>
                {count}/{keys.length}
            </span>
        </td>
        {columns.map((column) =>
        {
            const action = standard.get(column);
            const checked = action ? selected.has(permissionKey(node.code, action.code)) : false;
            return <td key={column} data-label={ColumnTitles[column]}
                className={`role-matrix__cell role-matrix__cell--${column}${action ? "" : " role-matrix__cell--empty"}${checked ? " role-matrix__cell--checked" : ""}`}>
                {action ? <CheckBox ariaLabel={`${action.name} – ${node.name}`} disabled={disabled} checked={checked}
                    onChange={(value) => toggle(action, value)} />
                    : <span className="role-matrix__na" title="Not available for this screen">—</span>}
            </td>;
        })}
        <td className="role-matrix__other">
            {other.map((action) =>
            {
                const checked = selected.has(permissionKey(node.code, action.code));
                return <div key={action.code} className={`role-matrix__chip${checked ? " role-matrix__chip--checked" : ""}`}>
                    <CheckBox label={action.name} disabled={disabled} checked={checked} onChange={(value) => toggle(action, value)} />
                    {action.icon ? <span className="role-matrix__chip-icon" aria-hidden="true"><DatabaseIcon name={action.icon} /></span> : null}
                </div>;
            })}
        </td>
    </tr>;
}

/** ERP permission matrix: module bands, one row per screen, one column per standard action. */
export function RolePermissionTree({ menus, selected, expanded, searching, disabled, onExpand, onSelect }: RolePermissionTreeProps): React.JSX.Element
{
    const rows = useMemo(() => buildRows(menus, expanded, searching), [ menus, expanded, searching ]);
    // Only show the CRUD columns that at least one visible screen actually has.
    const columns = useMemo(() =>
    {
        const used = new Set<StandardColumn>();
        const visit = (nodes: readonly MenuNode[]): void => nodes.forEach((node) =>
        {
            splitActions(node).standard.forEach((_action, column) => used.add(column));
            visit(node.children);
        });
        visit(menus);
        return StandardColumns.filter((column) => used.has(column));
    }, [ menus ]);

    // Screen | Access | one narrow column per CRUD action | Other actions
    const template = [ "minmax(220px, 1.5fr)", "96px", ...columns.map(() => "78px"), "minmax(170px, 1fr)" ].join(" ");

    return <table aria-label="Screen permissions" className="role-matrix"
        style={{ "--rm-template": template } as React.CSSProperties}>
        <thead><tr className="role-matrix__head">
            <th scope="col">Screen</th>
            <th scope="col" className="role-matrix__head-center">Access</th>
            {columns.map((column) => <th scope="col" key={column}
                className={`role-matrix__head-center role-matrix__head--${column}`}>{ColumnTitles[column]}</th>)}
            <th scope="col" className="role-matrix__head-other">Other actions</th>
        </tr></thead>
        <tbody>
            {rows.map((row) => row.kind === "group"
                ? <GroupRow key={`g-${row.node.code}`} row={row} selected={selected} disabled={disabled}
                    columnCount={columns.length + 3} onExpand={onExpand} onSelect={onSelect} />
                : <ScreenRow key={`s-${row.node.code}`} row={row} selected={selected} disabled={disabled}
                    columns={columns} onSelect={onSelect} />)}
        </tbody>
    </table>;
}
