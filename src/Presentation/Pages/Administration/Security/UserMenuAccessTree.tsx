import { useState } from "react";
import { Message } from "@/Presentation/ModelComponents/AppControls";
import { MenuGlyph } from "@/Presentation/ModelComponents/MenuGlyph/MenuGlyph";
import { useRoleMenuTree } from "@/Application/Security/UseUser";
import { countRoleMenuScreens, type RoleMenuAction, type RoleMenuNode } from "@/Domain/Security/RoleMenuMatrix";

/** Visual tone only; the action itself (code/name) always comes from the API. */
function actionTone(action: RoleMenuAction): string
{
    const name = action.name.toLowerCase();
    if (/^(new|add|create)\b/u.test(name)) return "create";
    if (/^(edit|update|modify)\b/u.test(name)) return "edit";
    if (/^(delete|remove)\b/u.test(name)) return "delete";
    if (/^(view|list|read|print|export)\b/u.test(name)) return "view";
    return "special";
}

function countActions(nodes: readonly RoleMenuNode[]): number
{
    return nodes.reduce((total, node) => total + node.actions.length + countActions(node.children), 0);
}

function groupCodes(nodes: readonly RoleMenuNode[]): string[]
{
    return nodes.flatMap((node) => (node.children.length > 0 ? [ node.code, ...groupCodes(node.children) ] : []));
}

interface TreeItemProps
{
    readonly node: RoleMenuNode;
    readonly depth: number;
    readonly collapsed: ReadonlySet<string>;
    readonly onToggle: (code: string) => void;
}

function TreeItem({ node, depth, collapsed, onToggle }: TreeItemProps): React.JSX.Element
{
    const hasChildren = node.children.length > 0;
    const isOpen = hasChildren && !collapsed.has(node.code);
    const kind = hasChildren ? (depth === 0 ? "module" : "group") : "screen";

    return (
        <li className={`user-menu-tree__item user-menu-tree__item--${kind}`} role="treeitem"
            aria-expanded={hasChildren ? isOpen : undefined} aria-level={depth + 1} aria-selected={false}>
            <div className="user-menu-tree__row">
                {hasChildren
                    ? (
                        <button type="button" className="user-menu-tree__toggle" aria-label={`${isOpen ? "Collapse" : "Expand"} ${node.name}`} onClick={() => onToggle(node.code)}>
                            <svg viewBox="0 0 24 24" aria-hidden="true" className={isOpen ? "user-menu-tree__chevron--open" : undefined}><path d="m9 6 6 6-6 6" /></svg>
                        </button>
                    )
                    : <span className="user-menu-tree__bullet" aria-hidden="true" />}
                {node.icon ? <MenuGlyph name={node.icon} /> : null}
                <span className="user-menu-tree__name" title={node.name}>{node.name}</span>
                {node.actions.length > 0
                    ? (
                        <span className="user-menu-tree__actions">
                            {node.actions.map((action) => (
                                <span className={`user-menu-tree__chip user-menu-tree__chip--${actionTone(action)}`} key={action.code} title={action.description ?? action.name}>
                                    {action.name}
                                </span>
                            ))}
                        </span>
                    )
                    : null}
            </div>
            {isOpen
                ? (
                    <ul className="user-menu-tree__group" role="group">
                        {node.children.map((child) => <TreeItem key={child.code} node={child} depth={depth + 1} collapsed={collapsed} onToggle={onToggle} />)}
                    </ul>
                )
                : null}
        </li>
    );
}

/** Tree of the menus and actions the currently ticked roles grant (710306), shown beside the role list. */
export function UserMenuAccessTree({ roleCodes }: { readonly roleCodes: readonly number[] }): React.JSX.Element
{
    const query = useRoleMenuTree(roleCodes);
    const [ collapsed, setCollapsed ] = useState<ReadonlySet<string>>(() => new Set());
    const hasRoles = roleCodes.length > 0;
    const tree = hasRoles ? query.data : undefined;
    const hasTree = tree !== undefined && tree.length > 0;
    const screenCount = tree ? countRoleMenuScreens(tree) : 0;
    const actionCount = tree ? countActions(tree) : 0;

    const toggle = (code: string): void => setCollapsed((current) =>
    {
        const next = new Set(current);
        if (!next.delete(code)) next.add(code);
        return next;
    });

    const renderContent = (): React.JSX.Element =>
    {
        if (!hasRoles) return <p className="user-menu-access__empty">Tick one or more roles to preview the menus and actions they allow.</p>;
        if (query.isError) return <div className="user-menu-access__body"><Message severity="error">{query.error.message}</Message></div>;
        if (!tree) return <p className="user-menu-access__empty" role="status">Loading menus...</p>;
        if (tree.length === 0) return <p className="user-menu-access__empty">The selected roles grant no menus.</p>;
        return (
            <ul className={`user-menu-tree${query.isFetching ? " user-menu-tree--refreshing" : ""}`} role="tree" aria-label="Menu access" aria-busy={query.isFetching} tabIndex={0}>
                {tree.map((node) => <TreeItem key={node.code} node={node} depth={0} collapsed={collapsed} onToggle={toggle} />)}
            </ul>
        );
    };

    return (
        <section className="user-menu-access" aria-label="Menu access preview">
            <header className="user-menu-access__head">
                <div className="user-menu-access__title-block">
                    <h4 className="user-menu-access__title">Menu Access</h4>
                    {hasTree
                        ? (
                            <p className="user-menu-access__subtitle">
                                {`${screenCount} screen${screenCount === 1 ? "" : "s"} · ${actionCount} action${actionCount === 1 ? "" : "s"}`}
                            </p>
                        )
                        : null}
                </div>
                <div className="user-menu-access__head-end">
                    {hasTree
                        ? (
                            <div className="user-menu-access__tools">
                                <button type="button" className="user-menu-access__tool" onClick={() => setCollapsed(new Set())}>Expand all</button>
                                <button type="button" className="user-menu-access__tool" onClick={() => setCollapsed(new Set(groupCodes(tree)))}>Collapse all</button>
                            </div>
                        )
                        : null}
                </div>
            </header>
            {renderContent()}
        </section>
    );
}
