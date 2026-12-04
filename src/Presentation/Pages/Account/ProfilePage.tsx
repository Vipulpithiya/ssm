import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mobileText, requiredText } from "@/Domain/Validation/CommonRules";
import { getSessionQueryKey } from "@/Application/Authentication/AuthenticationQueryKeys";
import { ReloadOutlined as RefreshIcon, SaveOutlined as SaveIcon, UserOutlined as UserIcon } from "@ant-design/icons";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useAuthentication } from "@/Application/Authentication/Index";
import type { AuthenticationSession } from "@/Domain/Authentication/Index";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { fileService } from "@/Infrastructure/File/FileService";
import { profileService, type ProfileDetails } from "@/Infrastructure/Profile/ProfileService";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { showOperationResult } from "@/Presentation/ModelComponents/OperationDialog/OperationResultPresenter";
import { TextBox } from "@/Presentation/ModelComponents/TextBox/TextBox";
import { ProfilePhotoPicker } from "./ProfilePhotoPicker";
import "./AccountPage.css";

const EmptyGuid = "00000000-0000-0000-0000-000000000000";

interface ProfileSavePayload
{
    readonly Login_User_Name: string;
    readonly Login_Display_Name: string;
    readonly Login_Email: string;
    readonly Login_Mobile_No: string;
    readonly pendingFile: File | null;
    readonly isRemoved: boolean;
    readonly existingFileMeta: {
        readonly File_ID: string;
        readonly File_Name: string;
        readonly File_Extension: string;
        readonly File_Content_Type: string;
        readonly File_Size: number;
        readonly File_Path: string;
    };
}

interface ProfileEditorProps
{
    readonly details: ProfileDetails;
    readonly pending: boolean;
    readonly onSave: (values: ProfileSavePayload) => void;
}

function validateProfile(name: string, email: string, mobile: string): { readonly name?: string; readonly email?: string; readonly mobile?: string }
{
    const errors: { name?: string; email?: string; mobile?: string } = {};
    if (!name.trim()) errors.name = "Display name is required.";
    else if (name.trim().length > 60) errors.name = "Maximum 60 characters.";
    if (!email.trim()) errors.email = "Email is required.";
    else if (email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim()))
        errors.email = "Enter a valid email address (max 254 characters).";
    const mobileError = requiredText(mobile, "Mobile number") ?? mobileText(mobile, "Mobile number");
    if (mobileError) errors.mobile = mobileError;
    return errors;
}

function savedPhotoSource(details: ProfileDetails): string
{
    const picture = details.Login_Profile_Pic?.trim();
    return details.File_Path?.trim() || (picture && picture !== EmptyGuid ? picture : "");
}

function savedFileMetadata(details: ProfileDetails): ProfileSavePayload["existingFileMeta"]
{
    const guid = details.Login_Profile_Pic?.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/iu)?.[0];
    return {
        File_ID: guid || EmptyGuid,
        File_Name: details.File_Name || "-",
        File_Extension: details.File_Extension || "-",
        File_Content_Type: details.File_Content_Type || "-",
        File_Size: typeof details.File_Size === "number" ? Math.round(details.File_Size) : 0,
        File_Path: details.File_Path || "-",
    };
}

function ProfileSummary({ details, children }: {
    readonly details: ProfileDetails;
    readonly children: React.ReactNode;
}): React.JSX.Element
{
    return <aside className="account-profile-summary">
        <div className="account-profile-summary__cover" aria-hidden="true" />
        <div className="account-profile-card__avatar-section">
            {children}
        </div>
        <div className="account-profile-summary__identity">
            <h3>{details.Login_Display_Name || details.Login_User_Name}</h3>
            <span>{`@${details.Login_User_Name}`}</span>
        </div>
        <dl className="account-profile-summary__list">
            <div>
                <dt>{"Employee Code"}</dt>
                <dd>{details.Login_EMP_Code || "—"}</dd>
            </div>
            <div>
                <dt>{"Email"}</dt>
                <dd title={details.Login_Email}>{details.Login_Email || "—"}</dd>
            </div>
            <div>
                <dt>{"Mobile"}</dt>
                <dd>{details.Login_Mobile_No || "—"}</dd>
            </div>
        </dl>
    </aside>;
}

function ProfileEditor({ details, pending, onSave }: ProfileEditorProps): React.JSX.Element
{
    const [ name, setName ] = useState(details.Login_Display_Name);
    const [ email, setEmail ] = useState(details.Login_Email);
    const [ mobile, setMobile ] = useState(details.Login_Mobile_No);
    const [ pendingFile, setPendingFile ] = useState<File | null>(null);
    const [ localPreview, setLocalPreview ] = useState<string | null>(null);
    const [ isRemoved, setIsRemoved ] = useState(false);
    const pictureReset = useRef<(() => void) | null>(null);
    const [ attempted, setAttempted ] = useState(false);
    const registerPhotoReset = useCallback((reset: () => void) => { pictureReset.current = reset; }, []);

    const initialPhoto = savedPhotoSource(details);
    const hasPhoto = Boolean(initialPhoto);
    const changed = name !== details.Login_Display_Name
        || email !== details.Login_Email
        || mobile !== details.Login_Mobile_No
        || pendingFile !== null
        || (isRemoved && hasPhoto);

    const errors = validateProfile(name, email, mobile);

    useEffect(() =>
    {
        if (localPreview === null) return;
        return () => URL.revokeObjectURL(localPreview);
    }, [ localPreview ]);

    const handleFileSelect = (file: File, previewUrl: string): void =>
    {
        setPendingFile(file);
        setLocalPreview(previewUrl);
        setIsRemoved(false);
    };

    const clearLocalPhoto = (removed: boolean): void =>
    {
        pictureReset.current?.();
        setPendingFile(null);
        setLocalPreview(null);
        setIsRemoved(removed);
    };

    const handleReset = (): void =>
    {
        clearLocalPhoto(false);
        setName(details.Login_Display_Name);
        setEmail(details.Login_Email);
        setMobile(details.Login_Mobile_No);
        setAttempted(false);
    };

    const submit = (event: FormEvent<HTMLFormElement>): void =>
    {
        event.preventDefault();
        setAttempted(true);
        if (pending || !changed || Object.keys(errors).length > 0)
        {
            return;
        }
        onSave({
            Login_User_Name: details.Login_User_Name,
            Login_Display_Name: name.trim(),
            Login_Email: email.trim(),
            Login_Mobile_No: mobile.trim(),
            pendingFile,
            isRemoved,
            existingFileMeta: savedFileMetadata(details),
        });
    };

    const currentPhotoValue = isRemoved ? "" : initialPhoto;

    return (
        <form className="account-profile-card__form" noValidate onSubmit={submit}>
            <div className="account-profile-layout">
                <ProfileSummary details={details}>
                    <ProfilePhotoPicker
                        value={currentPhotoValue}
                        displayName={details.Login_Display_Name}
                        disabled={pending}
                        localPreview={localPreview}
                        onFileSelect={handleFileSelect}
                        onRemove={() => clearLocalPhoto(true)}
                        registerReset={registerPhotoReset}
                    />
                </ProfileSummary>

                {/* Edit card */}
                <section className="account-profile-card account-page__surface">
                    <div className="account-profile-card__header">
                        <UserIcon className="account-profile-card__header-icon" />
                        <h2 className="account-profile-card__header-title">{"Profile Details"}</h2>
                        {changed ? <span className="account-profile-card__badge">{"Unsaved changes"}</span> : null}
                    </div>
                    <div className="account-profile-card__body">
                        <div className="account-profile-card__fields-section">
                            <div className="account-profile-card__field account-profile-card__field--wide">
                                <TextBox
                                    label="Login User Name *"
                                    value={details.Login_User_Name}
                                    readOnly
                                />
                            </div>
                            <div className="account-profile-card__field account-profile-card__field--wide">
                                <TextBox
                                    label="Display Name *"
                                    required
                                    maxLength={60}
                                    value={name}
                                    error={attempted ? errors.name : undefined}
                                    onChange={setName}
                                />
                            </div>
                            <div className="account-profile-card__field">
                                <TextBox
                                    label="Email Address *"
                                    autoComplete="email"
                                    required
                                    maxLength={254}
                                    value={email}
                                    error={attempted ? errors.email : undefined}
                                    onChange={setEmail}
                                />
                            </div>
                            <div className="account-profile-card__field">
                                <TextBox
                                    label="Mobile Number *"
                                    autoComplete="tel"
                                    required
                                    maxLength={16}
                                    value={mobile}
                                    error={attempted ? errors.mobile : undefined}
                                    onChange={setMobile}
                                />
                            </div>
                            <div className="account-profile-card__field">
                                <TextBox
                                    label="Employee Code"
                                    value={details.Login_EMP_Code ?? ""}
                                    readOnly
                                    disabled
                                />
                            </div>
                        </div>
                    </div>
                    <div className="account-profile-card__actions">
                        <Button
                            variant="outlined"
                            icon={<RefreshIcon />}
                            disabled={pending || !changed}
                            onClick={handleReset}
                        >
                            {"Reset"}
                        </Button>
                        <Button
                            type="submit"
                            variant="filled"
                            icon={<SaveIcon />}
                            disabled={!changed}
                            isLoading={pending}
                        >
                            {"Update Profile"}
                        </Button>
                    </div>
                </section>
            </div>
        </form>
    );
}

/** Loads and updates the signed-in user's profile exclusively through UTCLSDMAPI. */
export function ProfilePage(): React.JSX.Element
{
    const branch = useAuthentication().session?.branchCode ?? 0;
    const client = useQueryClient();

    const query = useQuery({
        queryKey: [ "account", "profile", branch ],
        queryFn: ({ signal }) => profileService.getDetails(signal),
        retry: false,
        staleTime: 30_000,
    });

    const mutation = useMutation({
        mutationFn: async (payload: ProfileSavePayload) =>
        {
            const sessionRevision = authenticationTokenStorage.getSessionRevision();
            let fileMeta = payload.existingFileMeta;

            // Option B: If a new photo was chosen, upload it first to /api/File/Image/Upload
            if (payload.pendingFile)
            {
                const uploaded = await fileService.uploadImage(payload.pendingFile);
                fileMeta = {
                    File_ID: uploaded.File_ID,
                    File_Name: uploaded.File_Name,
                    File_Extension: uploaded.File_Extension,
                    File_Content_Type: uploaded.File_Content_Type,
                    File_Size: uploaded.File_Size,
                    File_Path: uploaded.File_Path,
                };
            }
            else if (payload.isRemoved)
            {
                fileMeta = {
                    File_ID: EmptyGuid,
                    File_Name: "-",
                    File_Extension: "-",
                    File_Content_Type: "-",
                    File_Size: 0,
                    File_Path: "-",
                };
            }

            if (sessionRevision !== authenticationTokenStorage.getSessionRevision()) throw new Error("The session changed. Please reopen your profile.");
            // Step 2: Save the updated profile to /api/Profile/Update with all 10 parameters
            return await profileService.updateDetails({
                Login_User_Name: payload.Login_User_Name,
                Login_Display_Name: payload.Login_Display_Name,
                Login_Email: payload.Login_Email,
                Login_Mobile_No: payload.Login_Mobile_No,
                ...fileMeta,
            });
        },
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (result, variables, sessionRevision) =>
        {
            if (sessionRevision !== authenticationTokenStorage.getSessionRevision()) return;
            client.setQueryData<AuthenticationSession | null>(getSessionQueryKey(), (current) =>
            {
                if (!current) return current;
                return {
                    ...current,
                    displayName: variables.Login_Display_Name || current.displayName,
                    profilePicture: variables.isRemoved ? null : current.profilePicture,
                };
            });
            await Promise.all([
                client.invalidateQueries({ queryKey: [ "account", "profile" ] }),
                client.invalidateQueries({ queryKey: [ "authentication", "session" ] }),
                client.invalidateQueries({ queryKey: [ "home" ] }),
            ]);
            if (sessionRevision === authenticationTokenStorage.getSessionRevision()) await showOperationResult(result);
        },
        onError: async (error, _variables, sessionRevision) =>
        {
            if (sessionRevision === authenticationTokenStorage.getSessionRevision()) await showOperationResult(errorOperationResult(error));
        },
    });

    return (
        <section className="account-page account-page--profile">
            {query.isPending || query.isError ? (
                <div className="account-profile-card account-profile-card--state account-page__surface">
                    <div className="account-profile-card__header">
                        <UserIcon className="account-profile-card__header-icon" />
                        <h2 className="account-profile-card__header-title">{"Profile Details"}</h2>
                    </div>
                    <div className="account-profile-card__body">
                        {query.isPending ? <p role="status" className="account-profile-card__status">{"Loading your profile..."}</p> : null}
                        {query.isError ? (
                            <div className="account-profile-card__error-wrap">
                                <Message severity="error">
                                    {"Could not load your profile. "}
                                    <Button variant="text" size="small" onClick={(): void => { void query.refetch(); }}>{"Retry"}</Button>
                                </Message>
                            </div>
                        ) : null}
                    </div>
                </div>
            ) : null}
            {query.data ? (
                <ProfileEditor
                    key={`${branch}-${query.dataUpdatedAt}`}
                    details={query.data}
                    pending={mutation.isPending}
                    onSave={(values): void => { mutation.reset(); mutation.mutate(values); }}
                />
            ) : null}
        </section>
    );
}
