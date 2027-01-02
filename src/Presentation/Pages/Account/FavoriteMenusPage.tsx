import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useId, useMemo, useState, type ReactNode } from "react";
import { AppstoreOutlined as MenuIcon, ArrowDownOutlined as ArrowDownIcon, ArrowUpOutlined as ArrowUpIcon, CloseOutlined as CloseIcon, StarFilled as StarFilledIcon } from "@ant-design/icons";
import { useAuthentication } from "@/Application/Authentication/Index";
import { useHomeColors } from "@/Application/Home/Index";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { useMenus } from "@/Application/Navigation/Index";
import { flattenMenus, type MenuNode } from "@/Domain/Navigation/Index";
import { profileService, type FavoriteMenuUpdateRow } from "@/Infrastructure/Profile/ProfileService";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { CheckBox } from "@/Presentation/ModelComponents/CheckBox/CheckBox";
import { renderDatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";
import { FormFooter } from "@/Presentation/ModelComponents/FormFooter/FormFooter";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { showOperationResult } from "@/Presentation/ModelComponents/OperationDialog/OperationResultPresenter";
import { TextBox } from "@/Presentation/ModelComponents/TextBox/TextBox";
import { TitledPageCard } from "@/Presentation/Pages/Shared/TitledPageCard";
import "./AccountPage.css";

const MaximumFavorites = 5;

/** A Home-style row: colored icon tile, menu name and path, then the row controls. */
function FavoriteMenuRow({ name, path, icon, color, labelFor, disabled = false, actions }: {
    readonly name: string;
    readonly path?: string;
    readonly icon?: string | null;
    readonly color: { readonly background: string; readonly foreground: string };
    readonly labelFor?: string;
    readonly disabled?: boolean;
    readonly actions: ReactNode;
}): React.JSX.Element
{
    const text = <>
        <span className="account-page__favorite-name">{name}</span>
        {path ? <span className="account-page__favorite-path">{path}</span> : null}
    </>;
    return (
        <div className={`account-page__favorite-option${disabled ? " account-page__favorite-option--disabled" : ""}`}>
            <span className="account-page__favorite-tile" style={{ backgroundColor: color.background, color: color.foreground }} aria-hidden="true">
                {renderDatabaseIcon(icon) ?? <MenuIcon />}
            </span>
            {labelFor
                ? <label className="account-page__favorite-meta" htmlFor={labelFor}>{text}</label>
                : <div className="account-page__favorite-meta">{text}</div>}
            {actions}
        </div>
    );
}

interface FavoriteEditorProps
{
    readonly menus: readonly MenuNode[];
    readonly initialCodes: readonly string[];
    readonly pending: boolean;
    readonly onSave: (rows: readonly FavoriteMenuUpdateRow[]) => void;
}

function FavoriteEditor({ menus, initialCodes, pending, onSave }: FavoriteEditorProps): React.JSX.Element
{
    const flat = useMemo(() => flattenMenus(menus), [ menus ]);
    const allowed = useMemo(() => flat.filter((menu) => menu.isLastLevel), [ flat ]);
    const byCode = useMemo(() => new Map(allowed.map((menu) => [ menu.code, menu ])), [ allowed ]);
    const { getColor } = useHomeColors();
    // Keyed by position in the full menu list, so a menu keeps its color in both panels and while searching.
    const colorIndexByCode = useMemo(() => new Map(allowed.map((menu, index) => [ menu.code, index ])), [ allowed ]);
    const original = useMemo(() => initialCodes.filter((code) => byCode.has(code)), [ initialCodes, byCode ]);
    const [ selected, setSelected ] = useState<readonly string[]>(original);
    const selectedCodes = useMemo(() => new Set(selected), [ selected ]);
    const [ search, setSearch ] = useState("");
    const inputId = useId();
    const filter = useDeferredValue(search.trim().toLocaleLowerCase());

    const ancestorPathByCode = useMemo(() =>
    {
        const map = new Map<string, string>();
        function visit(items: readonly MenuNode[], parentPath: string): void
        {
            for (const menu of items)
            {
                map.set(menu.code, parentPath);
                visit(menu.children, [ parentPath, menu.name ].filter(Boolean).join(" / "));
            }
        }
        visit(menus, "");
        return map;
    }, [ menus ]);

    const visible = useMemo(() => filter === "" ? allowed : allowed.filter((menu) => {
        const fullPath = [ ancestorPathByCode.get(menu.code), menu.name ].filter(Boolean).join(" / ");
        return fullPath.toLocaleLowerCase().includes(filter);
    }), [ allowed, ancestorPathByCode, filter ]);
    const changed = selected.join("|") !== original.join("|");
    const limitReached = selected.length >= MaximumFavorites;
    // Favorites saved before the limit existed can exceed it; the user chooses which ones to remove.
    const overLimit = selected.length > MaximumFavorites;

    const toggle = (code: string, checked: boolean): void =>
    {
        setSelected((current) => checked
            ? current.includes(code) || current.length >= MaximumFavorites ? current : [ ...current, code ]
            : current.filter((value) => value !== code));
    };
    const move = (index: number, offset: number): void =>
    {
        setSelected((current) => {
            const next = [ ...current ];
            const other = index + offset;
            if (other < 0 || other >= next.length)
            {
                return current;
            }
            [ next[index], next[other] ] = [ next[other]!, next[index]! ];
            return next;
        });
    };

    return (
        <div className="account-page__favorite-layout">
            <div className="account-page__panel">
                <div className="account-page__panel-header">
                    <span className="account-page__panel-icon" aria-hidden="true"><MenuIcon /></span>
                    <h3>{"Available Menus"}</h3>
                    <span className="account-page__panel-count">{allowed.length}</span>
                </div>
                <div className="account-page__favorite-search">
                    <TextBox hideLabel label="Search menus" placeholder="Search menus" value={search} onChange={setSearch} />
                    {limitReached ? (
                        <Message severity="warning">
                            {overLimit
                                ? `Only ${MaximumFavorites} favorites are allowed. Remove ${selected.length - MaximumFavorites} to save your changes.`
                                : `Maximum limit reached (${MaximumFavorites}/${MaximumFavorites}). Remove a favorite to select another.`}
                        </Message>
                    ) : null}
                </div>
                <div className="account-page__favorite-list" role="group" aria-label="Available menus">
                    {visible.map((menu) => {
                        const isSelected = selectedCodes.has(menu.code);
                        const blocked = limitReached && !isSelected;
                        const checkboxId = `${inputId}-${menu.code}`;
                        return (
                            <FavoriteMenuRow
                                key={menu.code}
                                name={menu.name}
                                path={ancestorPathByCode.get(menu.code)}
                                icon={menu.icon}
                                color={getColor(colorIndexByCode.get(menu.code) ?? 0)}
                                labelFor={checkboxId}
                                disabled={blocked}
                                actions={<CheckBox
                                    ariaLabel={menu.name}
                                    checked={isSelected}
                                    disabled={pending || blocked}
                                    id={checkboxId}
                                    onChange={(checked): void => toggle(menu.code, checked)}
                                />}
                            />
                        );
                    })}
                    {visible.length === 0 ? <p className="account-page__empty-note">{"No matching authorized menus. Try another search word."}</p> : null}
                </div>
            </div>
            <div className="account-page__panel account-page__panel--chosen">
                <div className="account-page__panel-header">
                    <span className="account-page__panel-icon" aria-hidden="true"><StarFilledIcon /></span>
                    <h3>{"Selected Favorites"}</h3>
                    <span className="account-page__panel-count">{`${selected.length}/${MaximumFavorites}`}</span>
                    {limitReached ? <span className="account-page__panel-limit">{"Limit reached"}</span> : null}
                </div>
                <div className="account-page__favorite-list" role="group" aria-label="Selected favorites">
                    {selected.map((code, index) => {
                        const menu = byCode.get(code);
                        const name = menu?.name ?? code;
                        return (
                            <FavoriteMenuRow
                                key={code}
                                name={name}
                                path={ancestorPathByCode.get(code)}
                                icon={menu?.icon}
                                color={getColor(colorIndexByCode.get(code) ?? 0)}
                                actions={<span className="account-page__favorite-actions">
                                    <Button size="small" variant="text" className="account-page__icon-action" icon={<ArrowUpIcon />} title="Move up" ariaLabel={`Move ${name} up`} disabled={pending || index === 0} onClick={(): void => move(index, -1)} />
                                    <Button size="small" variant="text" className="account-page__icon-action" icon={<ArrowDownIcon />} title="Move down" ariaLabel={`Move ${name} down`} disabled={pending || index === selected.length - 1} onClick={(): void => move(index, 1)} />
                                    <Button size="small" variant="text" className="account-page__icon-action account-page__icon-action--danger" icon={<CloseIcon />} title="Remove" ariaLabel={`Remove ${name}`} disabled={pending} onClick={(): void => toggle(code, false)} />
                                </span>}
                            />
                        );
                    })}
                    {selected.length === 0 ? <p className="account-page__empty-note">{"No favorites yet"}</p> : null}
                </div>
                <FormFooter status={changed ? "Modified" : "Unchanged"} saveLabel="Update" saving={pending}
                    saveDisabled={pending || !changed || overLimit} resetDisabled={pending || !changed}
                    onSave={(): void => onSave(selected.map((code, index) => ({
                        Login_Favorite_Menu_Code: code,
                        Login_Favorite_Sort_Order: index + 1,
                    })))}
                    onReset={(): void => setSelected(original)} />
            </div>
        </div>
    );
}

export function FavoriteMenusPage(): React.JSX.Element
{
    const branchCode = useAuthentication().session?.branchCode ?? 0;
    const menus = useMenus();
    const client = useQueryClient();
    const favorites = useQuery({
        queryKey: [ "account", "favorites", branchCode ],
        queryFn: ({ signal }) => profileService.getFavorites(signal),
        retry: false,
        staleTime: 30_000,
    });
    const mutation = useMutation({
        mutationFn: (rows: readonly FavoriteMenuUpdateRow[]) => profileService.updateFavorites(rows),
        onSuccess: async (result) =>
        {
            await Promise.all([
                client.invalidateQueries({ queryKey: [ "account", "favorites", branchCode ] }),
                client.invalidateQueries({ queryKey: [ "home", branchCode ] }),
            ]);
            await showOperationResult(result);
        },
        onError: async (error) => { await showOperationResult(errorOperationResult(error)); },
    });
    const loading = favorites.isPending || menus.isPending;
    const failed = favorites.isError || menus.isError;
    const granted = new Set(menus.data ? flattenMenus(menus.data).filter((menu) => menu.isLastLevel).map((menu) => menu.code) : []);
    const excluded = favorites.data?.filter((item) => !granted.has(item.Login_Favorite_Menu_Code)).length ?? 0;

    return (
        <TitledPageCard title="Favorite Menus" icon={<StarFilledIcon />}>
            <div className="account-page account-page--favorites">
                {loading ? <p role="status" className="account-page__favorite-status">{"Loading favorites and authorized menus..."}</p> : null}
                {failed ? <Message severity="error">{"Could not load favorite menus. "}<Button variant="text" size="small" onClick={(): void => { void favorites.refetch(); void menus.refetch(); }}>{"Retry"}</Button></Message> : null}
                {excluded > 0 ? <Message severity="warning">{`${excluded} saved favorite(s) are not authorized in the current branch and will be excluded when you save.`}</Message> : null}
                {favorites.data && menus.data ? <FavoriteEditor
                    key={`${branchCode}-${favorites.dataUpdatedAt}`}
                    menus={menus.data}
                    initialCodes={favorites.data.map((item) => item.Login_Favorite_Menu_Code)}
                    pending={mutation.isPending}
                    onSave={(rows): void => { mutation.reset(); mutation.mutate(rows); }}
                /> : null}
            </div>
        </TitledPageCard>
    );
}
