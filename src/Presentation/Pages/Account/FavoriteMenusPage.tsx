import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { ArrowDownOutlined as ArrowDownIcon, ArrowUpOutlined as ArrowUpIcon, CloseOutlined as CloseIcon, ReloadOutlined as RefreshIcon, SaveOutlined as SaveIcon, StarFilled as StarFilledIcon } from "@ant-design/icons";
import { useAuthentication } from "@/Application/Authentication/Index";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { useMenus } from "@/Application/Navigation/Index";
import { flattenMenus, type MenuNode } from "@/Domain/Navigation/Index";
import { profileService, type FavoriteMenuUpdateRow } from "@/Infrastructure/Profile/ProfileService";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { CheckBox } from "@/Presentation/ModelComponents/CheckBox/CheckBox";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { showOperationResult } from "@/Presentation/ModelComponents/OperationDialog/OperationResultPresenter";
import { TextBox } from "@/Presentation/ModelComponents/TextBox/TextBox";
import "./AccountPage.css";

const MaximumFavorites = 5;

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
            <div className="account-page__favorite-panel">
                <div className="account-page__panel-header">
                    <div className="account-page__panel-title">
                        <div>
                            <h3>{"Available menus"}</h3>
                            <p className="account-page__hint">{`Tick up to ${MaximumFavorites} screens you open most often.`}</p>
                        </div>
                        <span className="account-page__panel-count">{`${allowed.length} screens`}</span>
                    </div>
                    <TextBox hideLabel label="Search menus" value={search} onChange={setSearch} />
                    {limitReached ? (
                        <Message severity="warning">
                            {overLimit
                                ? `Only ${MaximumFavorites} favorites are allowed. Remove ${selected.length - MaximumFavorites} to save your changes.`
                                : `Maximum limit reached (${MaximumFavorites}/${MaximumFavorites}). Remove a favorite to select another.`}
                        </Message>
                    ) : null}
                </div>
                <div className="account-page__favorite-list" aria-label="Available menus">
                    {visible.map((menu) => {
                        const path = ancestorPathByCode.get(menu.code);
                        const isSelected = selectedCodes.has(menu.code);
                        const blocked = limitReached && !isSelected;
                        const optionClassName = [
                            "account-page__favorite-option",
                            isSelected ? "account-page__favorite-option--selected" : "",
                            blocked ? "account-page__favorite-option--disabled" : "",
                        ].filter(Boolean).join(" ");
                        const checkboxId = `${inputId}-${menu.code}`;
                        return (
                            <div
                                className={optionClassName}
                                key={menu.code}
                            >
                                <div className="account-page__favorite-checkbox">
                                    <CheckBox
                                        ariaLabel={menu.name}
                                        checked={isSelected}
                                        disabled={pending || blocked}
                                        id={checkboxId}
                                        onChange={(checked): void => toggle(menu.code, checked)}
                                    />
                                </div>
                                <label className="account-page__favorite-meta" htmlFor={checkboxId}>
                                    <span className="account-page__favorite-name">{menu.name}</span>
                                    {path ? <span className="account-page__favorite-path">{path}</span> : null}
                                </label>
                                <label className="account-page__favorite-star" htmlFor={checkboxId} aria-hidden="true"><StarFilledIcon /></label>
                            </div>
                        );
                    })}
                    {visible.length === 0 ? <p className="account-page__empty-note">{"No matching authorized menus. Try another search word."}</p> : null}
                </div>
            </div>
            <div className="account-page__favorite-panel account-page__favorite-panel--chosen">
                <div className="account-page__panel-header">
                    <div className="account-page__panel-title">
                        <div>
                            <h3>{`Selected Favorites (${selected.length}/${MaximumFavorites})`}</h3>
                            <p className="account-page__hint">{"Use the arrows to set the order shown on Home."}</p>
                        </div>
                    </div>
                    <div className="account-page__chosen-header-bar">
                        <span className="account-page__chosen-header-text">{"Order on Home (Top to Bottom)"}</span>
                        <span className="account-page__chosen-header-badge">{limitReached ? "Limit reached" : `Maximum ${MaximumFavorites}`}</span>
                    </div>
                </div>
                <div className="account-page__chosen-list" aria-label="Selected favorites">
                    {selected.map((code, index) => (
                        <div className="account-page__chosen-option" key={code}>
                            <div className="account-page__chosen-meta-wrap">
                                <span className="account-page__chosen-index">{index + 1}</span>
                                <div className="account-page__chosen-meta">
                                    <span className="account-page__chosen-name">{byCode.get(code)?.name ?? code}</span>
                                    {ancestorPathByCode.get(code) ? <span className="account-page__chosen-path">{ancestorPathByCode.get(code)}</span> : null}
                                </div>
                            </div>
                            <span className="account-page__chosen-actions">
                                <Button size="small" variant="text" className="account-page__icon-action" icon={<ArrowUpIcon />} title="Move up" ariaLabel={`Move ${byCode.get(code)?.name ?? code} up`} disabled={pending || index === 0} onClick={(): void => move(index, -1)} />
                                <Button size="small" variant="text" className="account-page__icon-action" icon={<ArrowDownIcon />} title="Move down" ariaLabel={`Move ${byCode.get(code)?.name ?? code} down`} disabled={pending || index === selected.length - 1} onClick={(): void => move(index, 1)} />
                                <Button size="small" variant="text" className="account-page__icon-action account-page__icon-action--danger" icon={<CloseIcon />} title="Remove" ariaLabel={`Remove ${byCode.get(code)?.name ?? code}`} disabled={pending} onClick={(): void => toggle(code, false)} />
                            </span>
                        </div>
                    ))}
                    {selected.length === 0 ? (
                        <div className="account-page__favorite-empty">
                            <span aria-hidden="true"><StarFilledIcon /></span>
                            <strong>{"No favorites yet"}</strong>
                            <p className="account-page__hint">{"You have not selected any favorites."}</p>
                        </div>
                    ) : null}
                </div>
                <div className="account-page__actions">
                    {changed ? <span className="account-page__unsaved">{"Unsaved changes"}</span> : null}
                    <Button
                        variant="outlined"
                        icon={<RefreshIcon />}
                        disabled={pending || !changed}
                        onClick={(): void => setSelected(original)}
                    >
                        {"Reset"}
                    </Button>
                    <Button
                        variant="filled"
                        icon={<SaveIcon aria-hidden="true" />}
                        disabled={!changed || overLimit}
                        isLoading={pending}
                        onClick={(): void => onSave(selected.map((code, index) => ({
                            Login_Favorite_Menu_Code: code,
                            Login_Favorite_Sort_Order: index + 1,
                        })))}
                    >
                        {"Update"}
                    </Button>
                </div>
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
        <section className="account-page account-page--favorites">
            <div className="account-card account-card--favorites account-page__surface">
                <div className="account-card__header account-card__header--favorites">
                    <span className="account-card__header-tile" aria-hidden="true"><StarFilledIcon /></span>
                    <div className="account-card__header-copy">
                        <h2 className="account-card__header-title">{"Favorite Menus"}</h2>
                        <p className="account-card__header-desc">{"Pick the screens you use most. They appear as shortcuts on your Home dashboard."}</p>
                    </div>
                </div>
                <div className="account-card__body">
                    {loading ? <p role="status" className="account-card__status">{"Loading favorites and authorized menus..."}</p> : null}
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
            </div>
        </section>
    );
}
