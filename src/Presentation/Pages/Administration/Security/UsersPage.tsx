import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
    CheckBox,
    ImagePicker,
    Message,
    PageLoader,
    TextBox,
    showOperationResult,
} from "@/Presentation/ModelComponents/AppControls";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { renderDatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";
import { FormFooter } from "@/Presentation/ModelComponents/FormFooter/FormFooter";
import { SectionHeading } from "@/Presentation/ModelComponents/SectionHeading/SectionHeading";
import { ScreenHeading } from "@/Presentation/ModelComponents/ScreenHeading/ScreenHeading";
import { ScreenPage } from "@/Presentation/Pages/Shared/ScreenPage";
import { singularMenuName } from "@/Presentation/Pages/Shared/ScreenHeadingText";
import { useRecordDraft } from "@/Presentation/Pages/Shared/UseRecordDraft";
import { useFormStatus } from "@/Presentation/Pages/Shared/UseFormStatus";
import { encodeProfilePicture, getProfilePictureUrl } from "@/Presentation/Utils/ProfileImage";
import type { MenuScreenProps } from "@/Presentation/Pages/Shared/MenuScreenProps";
import { resolveMenuActionRoute } from "@/Application/Navigation/Index";
import { useActiveRoles, useUserDetails, useUserSave } from "@/Application/Security/UseUser";
import { useSecuritySessionScope } from "@/Application/Security/SecuritySessionScope";
import type { MenuAction } from "@/Domain/Navigation/Index";
import {
    INITIAL_USER_FORM_VALUES,
    USER_FIELD_LIMITS,
    buildUserSavePayload,
    hasUserValidationErrors,
    isUserFormChanged,
    userFormValuesFromDetails,
    validateUser,
    type RoleOption,
    type UserFormValues,
    type UserValidationErrors,
} from "@/Domain/Security/UserModel";
import { UserMenuAccessTree } from "./UserMenuAccessTree";
import "./UsersPage.css";

const FIRST_FIELD_ID = "user-display-name-input";

const userFields = [
    {
        key: "displayName", id: FIRST_FIELD_ID, name: "Login_Display_Name", label: "Display Name", required: true,
        autoComplete: undefined,
    },
    {
        key: "userName", id: "user-name-input", name: "Login_User_Name", label: "User Name", required: true,
        autoComplete: "off",
    },
    {
        key: "empCode", id: "user-emp-code-input", name: "Login_EMP_Code", label: "Employee Code", required: false,
        autoComplete: undefined,
    },
    {
        key: "email", id: "user-email-input", name: "Login_Email", label: "Email Address", required: true,
        autoComplete: "off",
    },
    {
        key: "mobileNo", id: "user-mobile-input", name: "Login_Mobile_No", label: "Mobile Number", required: true,
        autoComplete: "off",
    },
] as const;

function focusFirstField(): void
{
    document.getElementById(FIRST_FIELD_ID)?.focus();
}

interface RoleAssignmentProps
{
    readonly roles: readonly RoleOption[];
    readonly selectedRoleCodes: readonly number[];
    readonly isBranchAdmin: boolean;
    readonly disabled: boolean;
    readonly error?: string;
    readonly onToggle: (roleCode: number, checked: boolean) => void;
}

function RoleAssignment({ roles, selectedRoleCodes, isBranchAdmin, disabled, error, onToggle }: RoleAssignmentProps): React.JSX.Element
{
    const knownCodes = new Set(roles.map((role) => role.roleCode));
    // Assigned roles that are no longer active stay visible so they are never dropped silently on Update.
    const unlisted = selectedRoleCodes.filter((code) => !knownCodes.has(code));
    const selected = new Set(selectedRoleCodes);
    // Branch Admin implies full access: roles are shown but cannot be ticked.
    const locked = disabled || isBranchAdmin;

    return (
        <div className={`user-master__roles${isBranchAdmin ? " user-master__roles--locked" : ""}`}>
            {isBranchAdmin
                ? <Message severity="info">Branch Admin: this user has full administrative privileges for this branch.</Message>
                : null}
            <div className={`user-master__role-list${error ? " user-master__role-list--error" : ""}`} role="group" aria-label="Branch roles" tabIndex={0}>
                {roles.length === 0 && unlisted.length === 0
                    ? <p className="user-master__muted">No active roles are available for this branch.</p>
                    : null}
                {roles.map((role) =>
                {
                    const isSelected = selected.has(role.roleCode);
                    return (
                        <div className={`user-master__role${isSelected ? " user-master__role--selected" : ""}`} key={role.roleCode} data-role-code={role.roleCode}>
                            <div className="user-master__role-header">
                                <CheckBox
                                    label={role.roleName}
                                    name={`Role_${role.roleCode}`}
                                    checked={isSelected}
                                    disabled={locked}
                                    info={role.roleDescription || undefined}
                                    onChange={(checked) => onToggle(role.roleCode, checked)}
                                />
                            </div>
                        </div>
                    );
                })}
                {unlisted.map((code) => (
                    <div className="user-master__role" key={`unlisted-${code}`}>
                        <div className="user-master__role-header">
                            <CheckBox
                                label={`Role ${code} (not active)`}
                                name={`Role_${code}`}
                                checked
                                disabled={locked}
                                onChange={(checked) => onToggle(code, checked)}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** "2 of 5 roles selected" — inactive roles still assigned to the user count toward the total. */
function RoleSummary({ roles, selectedRoleCodes }: { readonly roles: readonly RoleOption[]; readonly selectedRoleCodes: readonly number[] }): React.JSX.Element
{
    const knownCodes = new Set(roles.map((role) => role.roleCode));
    const unlistedCount = selectedRoleCodes.filter((code) => !knownCodes.has(code)).length;
    return (
        <div className="user-master__role-summary">
            <span className="user-master__role-count">{`${selectedRoleCodes.length} of ${roles.length + unlistedCount} roles selected`}</span>
        </div>
    );
}

/**
 * User Master screen (`710303`). `QString1=0` creates a user; a positive Login_ID edits that user
 * and the user's role mapping for the active branch.
 */
export function UsersPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const sessionScope = useSecuritySessionScope();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key ?? searchParams.get("QString1") ?? searchParams.get("QString") ?? searchParams.get("qString1");
    const loginId = rawKey !== null && /^\d+$/u.test(rawKey) ? Number(rawKey) : Number.NaN;
    const action = Number.isInteger(loginId) && loginId <= 2147483647 ? menu.actions.find((candidate) =>
    {
        const route = resolveMenuActionRoute(candidate.route);
        // The record route host already checks that this grid allows editing the requested record.
        if (record) return loginId > 0 && candidate.code === record.actionCode && route.kind === "data-grid";
        if (loginId === 0) return route.kind === "page" && route.mode === "new";
        return route.kind !== "unsupported" && candidate.name.trim().toLocaleLowerCase() === "edit";
    }) : undefined;
    if (!action)
    {
        return <ScreenPage menu={menu}><Message severity="warning">You do not have permission to open this User action.</Message></ScreenPage>;
    }

    return <UserEditor key={`${sessionScope}:${loginId}`} menu={menu} loginId={loginId} action={action} />;
}

function UserEditor({ menu, loginId, action }: {
    readonly menu: MenuScreenProps["menu"];
    readonly loginId: number;
    readonly action: MenuAction;
}): React.JSX.Element
{
    const isNew = loginId === 0;

    const detailsQuery = useUserDetails(loginId);
    const rolesQuery = useActiveRoles(loginId);
    const saveMutation = useUserSave();

    const loaded = detailsQuery.data?.details;
    const loadedRoleCodes = detailsQuery.data?.roleCodes;
    const baseline = useMemo<UserFormValues>(
        () => (isNew || !loaded ? INITIAL_USER_FORM_VALUES : userFormValuesFromDetails(loaded, loadedRoleCodes ?? [])),
        [ isNew, loaded, loadedRoleCodes ],
    );

    const [ formValues, setFormValues ] = useRecordDraft(baseline, baseline);
    const [ formErrors, setFormErrors ] = useRecordDraft<UserValidationErrors>(baseline, {});
    const submittedBaseline = useRef<UserFormValues | null>(null);

    const [ photo, setPhoto ] = useRecordDraft<File | null>(baseline, null);
    const [ preview, setPreview ] = useState<{ readonly file: File; readonly src: string | null } | null>(null);

    useEffect(() =>
    {
        if (!photo) return;
        let current = true;
        // IIS allows data: images. Ignore a completed read after reselection or reset.
        void encodeProfilePicture(photo).then(
            (src) => { if (current) setPreview({ file: photo, src }); },
            () => { if (current) setPreview({ file: photo, src: null }); },
        );
        return () => { current = false; };
    }, [ photo ]);

    const isChanged = isUserFormChanged(formValues, baseline) || photo !== null;
    const draft = useMemo(() => ({ formValues, photo }), [ formValues, photo ]);
    const { status, markSaved, clearSaved } = useFormStatus(loginId, draft, isChanged);
    const storedPhotoSrc = getProfilePictureUrl(formValues.profilePic);
    const localPreview = photo && preview?.file === photo ? preview : null;
    const photoSrc = photo ? localPreview?.src ?? null : storedPhotoSrc;
    const isSaving = saveMutation.isPending;

    const update = (patch: Partial<UserFormValues>): void =>
    {
        const next = { ...formValues, ...patch };
        setFormValues(next);
        if (submittedBaseline.current === baseline) setFormErrors(validateUser(next));
    };

    const toggleRole = (roleCode: number, checked: boolean): void =>
    {
        const codes = formValues.selectedRoleCodes.filter((code) => code !== roleCode);
        update({ selectedRoleCodes: checked ? [ ...codes, roleCode ] : codes });
    };

    const removePhoto = (): void =>
    {
        setPhoto(null);
        update({ profilePic: "" });
    };

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setPhoto(null);
        setFormValues(baseline);
        setFormErrors({});
        if (submittedBaseline.current === baseline) submittedBaseline.current = null;
        focusFirstField();
    };

    const handleSubmit = async (event: React.FormEvent): Promise<void> =>
    {
        event.preventDefault();
        if (isSaving || rolesQuery.isPending || (!isNew && !isChanged)) return;

        submittedBaseline.current = baseline;
        const validation = validateUser(formValues);
        setFormErrors(validation);
        if (hasUserValidationErrors(validation))
        {
            const field = userFields.find(({ key }) => validation[key] !== undefined);
            if (field) document.getElementById(field.id)?.focus();
            else document.querySelector<HTMLElement>('.user-master__role-list')?.focus();
            return;
        }

        const sessionScope = authenticationTokenStorage.getSessionRevision();
        try
        {
            const result = await saveMutation.mutateAsync({ payload: buildUserSavePayload({ ...formValues, loginId }), photo });
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            markSaved();
            await showOperationResult(result);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;

            // New: clear the form for the next user. Edit: stay on the same user; the details query is
            // refreshed by the mutation, so the form shows the saved values and a later Save updates it again.
            if (isNew) reset();
        }
        catch (error)
        {
            // Failed saves keep everything the user entered.
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            await showOperationResult(errorOperationResult(error));
        }
    };

    const renderBody = (): React.JSX.Element =>
    {
        if (!isNew && detailsQuery.isPending) return <PageLoader label="Loading user details" />;
        if (!isNew && detailsQuery.isError) return <Message severity="error">{detailsQuery.error.message}</Message>;

        return <form className="user-master" aria-label="User form" noValidate onSubmit={(event) => { void handleSubmit(event); }}>
            <div className="user-master__content">
                <section className="user-master__details" aria-label="User details">
                    <SectionHeading title="User details" />
                    <ImagePicker
                        label="Profile Picture"
                        src={photoSrc}
                        placeholder={formValues.displayName}
                        disabled={isSaving}
                        error={localPreview?.src === null ? "The selected picture could not be previewed." : undefined}
                        onSelect={setPhoto}
                        onRemove={photo || storedPhotoSrc ? removePhoto : undefined}
                    />
                    <div className="user-master__grid">
                        {userFields.map(({ key, id, name, label, required, autoComplete }) =>
                            <TextBox key={key} id={id} name={name} label={label} autoComplete={autoComplete}
                                autoFocus={key === "displayName" && isNew} maxLength={USER_FIELD_LIMITS[key]}
                                required={required} showRequiredMark={required} showCount
                                allowClear={{ label: "Clear " + label.toLowerCase(), tabIndex: 0 }}
                                value={formValues[key]} error={formErrors[key]} disabled={isSaving}
                                onChange={(value) => update({ [key]: value })} />
                        )}
                        <div className="user-master__checks">
                            <CheckBox
                                label="Is Branch Admin"
                                name="Login_Branch_Is_Admin"
                                checked={formValues.isBranchAdmin}
                                disabled={isSaving}
                                info="Grants administrative access for this branch."
                                onChange={(checked) => update(checked ? { isBranchAdmin: true, selectedRoleCodes: [] } : { isBranchAdmin: false })}
                            />
                            <CheckBox
                                label={formValues.isActive ? "Active" : "Inactive"}
                                name="Login_Is_Active"
                                checked={isNew || formValues.isActive}
                                disabled={isNew || isSaving}
                                info={isNew ? "New users always start active." : "Clear to deactivate this user."}
                                onChange={(checked) => update({ isActive: checked })}
                            />
                        </div>
                    </div>
                </section>

                <div className="user-master__access">
                    <SectionHeading title="Access" />
                    <div className="user-master__role-layout">
                        <section className="user-master__role-box" aria-label="Branch role assignment">
                            <header className="user-master__role-box-head">
                                <SectionHeading title="Branch Role Assignment"
                                    info="Tick the roles this user gets in the active branch. Menu Access shows the menus and actions they allow."
                                    error={formErrors.roles} />
                                {rolesQuery.data ? <RoleSummary roles={rolesQuery.data} selectedRoleCodes={formValues.selectedRoleCodes} /> : null}
                            </header>
                            <div className="user-master__role-column">
                                {rolesQuery.isPending ? <PageLoader label="Loading roles" />
                                    : rolesQuery.isError ? <Message severity="error">{rolesQuery.error.message}</Message>
                                        : <RoleAssignment roles={rolesQuery.data} selectedRoleCodes={formValues.selectedRoleCodes}
                                            isBranchAdmin={formValues.isBranchAdmin} disabled={isSaving}
                                            error={formErrors.roles} onToggle={toggleRole} />}
                            </div>
                        </section>
                        <UserMenuAccessTree roleCodes={formValues.selectedRoleCodes} />
                    </div>
                </div>
            </div>
            <FormFooter status={status} saveLabel={isNew ? "Save" : "Update"}
                saveDisabled={isSaving || rolesQuery.isPending || (!isNew && !isChanged)}
                resetDisabled={isSaving || (!isChanged && !hasUserValidationErrors(formErrors))} onReset={reset} />
        </form>;
    };

    const title = [ action.name.trim(), singularMenuName(menu.name) ].filter(Boolean).join(" ");
    const heading = <ScreenHeading title={title} icon={renderDatabaseIcon(menu.icon, action.icon)} />;

    return <ScreenPage menu={menu} className="screen-page--user-form" activeActionCode={action.code} heading={heading}>
        {renderBody()}
    </ScreenPage>;
}
