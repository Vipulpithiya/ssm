import { CloseOutlined as CloseIcon, IdcardOutlined as DetailsIcon, SafetyCertificateOutlined as PermissionsIcon, SearchOutlined as SearchIcon } from "@ant-design/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useMemo, useState, type ReactNode } from "react";
import { flattenMenus, type MenuNode } from "@/Domain/Navigation/Index";
import { catalogPermissionRows, permissionKey, selectedPermissionRows, unrepresentedPermissions, updateSelection, type RolePermissionRow } from "@/Domain/Roles/RolePermissions";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { roleService, type RoleDetails, type RolePermissionSave } from "@/Infrastructure/Roles/RoleService";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { CheckBox } from "@/Presentation/ModelComponents/CheckBox/CheckBox";
import { FormFooter } from "@/Presentation/ModelComponents/FormFooter/FormFooter";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { showOperationResult } from "@/Presentation/ModelComponents/OperationDialog/OperationResultPresenter";
import { TextBox } from "@/Presentation/ModelComponents/TextBox/TextBox";
import { useFormStatus } from "@/Presentation/Pages/Shared/UseFormStatus";
import { useRecordDraft } from "@/Presentation/Pages/Shared/UseRecordDraft";
import { RolePermissionTree } from "./RolePermissionTree";

const RoleNameMinLength = 3;
const RoleNameMaxLength = 25;
const RoleDescriptionMaxLength = 60;

function filterMenuTree(menus: readonly MenuNode[], input: string): readonly MenuNode[]
{
    const term = input.trim().toLocaleLowerCase();
    if (!term) return menus;
    const filter = (nodes: readonly MenuNode[]): MenuNode[] => nodes.flatMap((node) =>
    {
        if (node.name.toLocaleLowerCase().includes(term) || node.actions.some((a) => a.name.toLocaleLowerCase().includes(term))) return [ node ];
        const children = filter(node.children);
        return children.length ? [ { ...node, children } ] : [];
    });
    return filter(menus);
}

interface Props
{
    readonly branch: number;
    readonly role: RoleDetails;
    readonly permissions: readonly RolePermissionRow[];
    readonly menus: readonly MenuNode[];
    readonly readOnly?: boolean;
}

/** A bordered card with the same icon and title header as the account pages. */
function RolePanel({ title, icon, tone, extra, children }: {
    readonly title: string;
    readonly icon: ReactNode;
    readonly tone: "details" | "access";
    readonly extra?: ReactNode;
    readonly children: ReactNode;
}): React.JSX.Element
{
    return <div className={`roles-editor__panel roles-editor__panel--${tone}`}>
        <div className="roles-editor__panel-header">
            <span className="roles-editor__panel-icon" aria-hidden="true">{icon}</span>
            <h3>{title}</h3>
            {extra}
        </div>
        {children}
    </div>;
}

function RoleSelectionSummary({ count, selectedCount }: { readonly count: number; readonly selectedCount: number }): React.JSX.Element
{
    return <div className="roles-editor__stat">
        <span className="roles-editor__summary">{selectedCount} of {count} actions selected</span>
        <span className="roles-editor__progress" aria-hidden="true">
            <span style={{ width: `${count > 0 ? Math.round((selectedCount / count) * 100) : 0}%` }} />
        </span>
    </div>;
}

function RoleEditorControls({ search, busy, onSearch, onExpandAll, onCollapseAll }: {
    readonly search: string;
    readonly busy: boolean;
    readonly onSearch: (search: string) => void;
    readonly onExpandAll: () => void;
    readonly onCollapseAll: () => void;
}): React.JSX.Element
{
    return <div className="roles-editor__toolbar">
        <div className="roles-editor__search-container">
            <label className="roles-editor__search">
                <SearchIcon />
                <input type="search" aria-label="Search menus and actions"
                    placeholder="Search menus or actions..." value={search} onChange={(event) => onSearch(event.target.value)} />
                {search ? <button type="button" className="roles-editor__search-clear" onClick={() => onSearch("")} aria-label="Clear search">
                    <CloseIcon />
                </button> : null}
            </label>
        </div>
        <div className="roles-editor__toolbar-actions">
            <Button size="small" variant="outlined" disabled={busy} onClick={onExpandAll}>Expand all</Button>
            <Button size="small" variant="outlined" disabled={busy} onClick={onCollapseAll}>Collapse all</Button>
        </div>
    </div>;
}

function RoleIdentityFields({ nameId, descriptionId, name, description, active, nameError, descriptionError, busy, onName, onDescription, onActive }: {
    readonly nameId: string;
    readonly descriptionId: string;
    readonly name: string;
    readonly description: string;
    readonly active: boolean;
    readonly nameError?: string;
    readonly descriptionError?: string;
    readonly busy: boolean;
    readonly onName: (value: string) => void;
    readonly onDescription: (value: string) => void;
    readonly onActive: (checked: boolean) => void;
}): React.JSX.Element
{
    return <RolePanel title="Role details" icon={<DetailsIcon />} tone="details">
        <div className="roles-editor__fields-grid">
            <div className="roles-editor__field">
                <TextBox id={nameId} label="Role name" name="Role_Name" required maxLength={RoleNameMaxLength} value={name} disabled={busy}
                    showCount showRequiredMark allowClear={{ label: "Clear role name", tabIndex: 0 }}
                    error={nameError} onChange={onName} />
            </div>
            <div className="roles-editor__field">
                <TextBox id={descriptionId} label="Role description" name="Role_Description" maxLength={RoleDescriptionMaxLength} value={description} disabled={busy}
                    showCount allowClear={{ label: "Clear role description", tabIndex: 0 }}
                    error={descriptionError} onChange={onDescription} />
            </div>
            <div className="roles-editor__field roles-editor__checkbox-field">
                <CheckBox label={active ? "Active" : "Inactive"} checked={active} disabled={busy} onChange={onActive} />
            </div>
        </div>
    </RolePanel>;
}

function RoleEditorMessages({ created, missingCount, actionCount }: {
    readonly created: boolean;
    readonly missingCount: number;
    readonly actionCount: number;
}): React.JSX.Element
{
    return <div className="roles-editor__messages">
        {created ? <Message severity="success">The role was created. Choose it from the role list to edit it, or start another new role.</Message> : null}
        {missingCount > 0 ? <Message severity="warning">{`${missingCount} assigned action(s) are absent from your available menu data. Saving is blocked to protect those permissions.`}</Message> : null}
        {actionCount === 0 ? <Message severity="warning">No menu actions are available for this branch.</Message> : null}
    </div>;
}

function RoleActionsMatrix({ visible, selected, expanded, searching, disabled, onExpand, onSelect }: {
    readonly visible: readonly MenuNode[];
    readonly selected: ReadonlySet<string>;
    readonly expanded: ReadonlySet<string>;
    readonly searching: boolean;
    readonly disabled: boolean;
    readonly onExpand: (code: string) => void;
    readonly onSelect: (keys: readonly string[], checked: boolean) => void;
}): React.JSX.Element
{
    return <div className="roles-editor__tree-panel" role="region" aria-label="Permissions list" tabIndex={0}>
        {visible.length > 0 ? <RolePermissionTree menus={visible} selected={selected} expanded={expanded}
            searching={searching} disabled={disabled} onExpand={onExpand} onSelect={onSelect} />
            : <div className="roles-editor__empty">
                <p>No screen or action matches your search. Clear the search to see everything.</p>
            </div>}
    </div>;
}

function useRoleSave(branch: number, roleCode: number, payload: RolePermissionSave, onSaved: () => void)
{
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => roleService.savePermissions(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (result, _variables, sessionRevision) =>
        {
            if (sessionRevision !== authenticationTokenStorage.getSessionRevision()) return;
            onSaved();
            await showOperationResult(result);
            if (sessionRevision !== authenticationTokenStorage.getSessionRevision()) return;
            if (roleCode !== 0) await queryClient.invalidateQueries({ queryKey: [ "role-permissions", sessionRevision, branch, roleCode ] });
        },
        onError: async (error, _variables, sessionRevision) =>
        {
            if (sessionRevision === authenticationTokenStorage.getSessionRevision()) await showOperationResult(errorOperationResult(error));
        },
    });
}

interface RoleDraft
{
    readonly name: string;
    readonly description: string;
    readonly active: boolean;
    readonly selected: ReadonlySet<string>;
}

function hasRoleChanges(baseline: RoleDraft, draft: RoleDraft): boolean
{
    return baseline.name !== draft.name || baseline.description !== draft.description || baseline.active !== draft.active
        || baseline.selected.size !== draft.selected.size || [...draft.selected].some((key) => !baseline.selected.has(key));
}

function validateRoleDraft({ name, description }: RoleDraft): { nameError?: string; descriptionError?: string }
{
    const length = name.trim().length;
    let nameError: string | undefined;
    if (length === 0) nameError = "Role name is required.";
    else if (length < RoleNameMinLength) nameError = "Role name must be at least " + RoleNameMinLength + " characters.";
    else if (name.length > RoleNameMaxLength) nameError = "Role name must be " + RoleNameMaxLength + " characters or fewer.";

    const descriptionError = description.length <= RoleDescriptionMaxLength ? undefined
        : "Role description must be " + RoleDescriptionMaxLength + " characters or fewer.";
    return { nameError, descriptionError };
}

function useRoleDraft({ branch, role, permissions, menus, readOnly = false }: Props, blocked: boolean)
{
    const isNew = role.Role_Code === 0;
    const baseline = useMemo<RoleDraft>(() => ({
        name: role.Role_Name,
        description: role.Role_Description ?? "",
        active: role.Role_Is_Active,
        selected: new Set(permissions.map((permission) => permissionKey(permission.Role_Menu_Action_Menu_Code, permission.Role_Menu_Action_Action_Code))),
    }), [ role, permissions ]);
    const [ draft, setDraft ] = useRecordDraft(baseline, baseline);
    const [ attempted, setAttempted ] = useRecordDraft(baseline, false);
    const [ created, setCreated ] = useState(false);
    const current = useMemo(() => selectedPermissionRows(menus, draft.selected), [ menus, draft.selected ]);
    const changed = hasRoleChanges(baseline, draft);
    const { status, markSaved, clearSaved } = useFormStatus(role.Role_Code, draft, changed);
    const mutation = useRoleSave(branch, role.Role_Code, {
        Role_Code: role.Role_Code, Role_Name: draft.name, Role_Description: draft.description,
        Role_Is_Active: draft.active, Role_Menu_Action_Mapping: current,
    }, () => {
        markSaved();
        if (isNew) setCreated(true);
    });
    const busy = mutation.isPending || created || readOnly;
    const canSave = !blocked && !busy && (isNew || changed);
    const canReset = changed || created || attempted;
    const errors = validateRoleDraft(draft);

    const reset = (): void =>
    {
        setDraft(baseline);
        setAttempted(false);
        setCreated(false);
        if (isNew) clearSaved();
        mutation.reset();
    };
    function save(nameId: string, descriptionId: string): void
    {
        if (!canSave) return;
        setAttempted(true);
        const invalidField = errors.nameError ? nameId : errors.descriptionError ? descriptionId : null;
        if (invalidField !== null)
        {
            document.getElementById(invalidField)?.focus();
            return;
        }
        mutation.mutate();
    }

    return {
        isNew, created, draft, status, attempted, errors, busy, canSave, canReset, saving: mutation.isPending,
        selectedCount: current.length, reset, save,
        update: (patch: Partial<RoleDraft>): void => setDraft((previous) => ({ ...previous, ...patch })),
        select: (keys: readonly string[], checked: boolean): void =>
            setDraft((previous) => ({ ...previous, selected: updateSelection(previous.selected, keys, checked) })),
    };
}

/** New and existing roles use the same Role/Save contract and action matrix. */
export function RolePermissionsEditor(props: Props): React.JSX.Element
{
    const { menus, permissions, readOnly = false } = props;
    const fieldId = useId();
    const nameId = fieldId + "-name";
    const descriptionId = fieldId + "-description";
    const [ search, setSearch ] = useState("");
    const menuCodes = useMemo(() => flattenMenus(menus).map((node) => node.code), [ menus ]);
    const [ expanded, setExpanded ] = useState<ReadonlySet<string>>(() => new Set(menuCodes));
    const actionCount = useMemo(() => catalogPermissionRows(menus).length, [ menus ]);
    const missingCount = useMemo(() => unrepresentedPermissions(menus, permissions).length, [ menus, permissions ]);
    const visible = useMemo(() => filterMenuTree(menus, search), [ menus, search ]);
    const blocked = actionCount === 0 || missingCount > 0;
    const editor = useRoleDraft(props, blocked);
    const { draft } = editor;

    const toggleExpanded = (code: string): void => setExpanded((previous) => {
        const next = new Set(previous);
        if (!next.delete(code)) next.add(code);
        return next;
    });

    return <section className="roles-editor__permissions" aria-label="Role action permissions">
        <RoleEditorMessages created={editor.created} missingCount={missingCount} actionCount={actionCount} />
        <div className="roles-editor__layout">
            <RoleIdentityFields nameId={nameId} descriptionId={descriptionId} name={draft.name} description={draft.description}
                active={draft.active} nameError={editor.attempted ? editor.errors.nameError : undefined}
                descriptionError={editor.attempted ? editor.errors.descriptionError : undefined}
                busy={editor.busy} onName={(name) => editor.update({ name })}
                onDescription={(description) => editor.update({ description })} onActive={(active) => editor.update({ active })} />
            <RolePanel title="Permissions" icon={<PermissionsIcon />} tone="access"
                extra={<RoleSelectionSummary count={actionCount} selectedCount={editor.selectedCount} />}>
                <RoleEditorControls search={search} busy={editor.busy}
                    onSearch={setSearch} onExpandAll={() => setExpanded(new Set(menuCodes))}
                    onCollapseAll={() => setExpanded(new Set())} />
                <RoleActionsMatrix visible={visible} selected={draft.selected} expanded={expanded} searching={Boolean(search.trim())}
                    disabled={blocked || editor.busy} onExpand={toggleExpanded} onSelect={editor.select} />
            </RolePanel>
        </div>
        {!readOnly && <FormFooter status={editor.status} saveLabel={editor.isNew ? "Save" : "Update"}
            resetLabel={editor.created ? "Create another" : "Reset"} saveDisabled={!editor.canSave} resetDisabled={editor.saving || !editor.canReset}
            onSave={() => editor.save(nameId, descriptionId)} onReset={editor.reset} />}
    </section>;
}
