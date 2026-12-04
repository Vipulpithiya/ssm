import { emailText, mobileText, requiredText } from "@/Domain/Validation/CommonRules";
/** Result Set 0 (`User_Master_Details`) of GET /api/Administration/Security/Users/Details (710305). */
export interface UserDetails
{
    readonly Login_ID: number;
    readonly Login_Display_Name: string;
    readonly Login_User_Name: string;
    readonly Login_Email: string;
    readonly Login_Mobile_No: string;
    readonly Login_Profile_Pic: string | null;
    readonly Login_EMP_Code: string | null;
    readonly Login_Branch_Code: number;
    readonly Login_Is_Active: boolean;
    readonly Login_Branch_Is_Admin: boolean;
}

/** Both result sets of Users/Details, mapped to clean application names. */
export interface UserDetailsResult
{
    readonly details: UserDetails | null;
    /** Result Set 1 (`User_Branch_Role_Mapping`) role codes for the current branch. */
    readonly roleCodes: readonly number[];
}

/** One TVP row of `Login_Branch_Role_Mapping_Type1`. */
export interface UserRoleMappingRow
{
    readonly Login_Branch_Role_Role_Code: number;
}

/** Request body of POST /api/Administration/Security/Users/Save (710307). */
export interface UserSavePayload
{
    readonly Login_ID: number;
    readonly Login_Display_Name: string;
    readonly Login_User_Name: string;
    readonly Login_Email: string;
    readonly Login_Mobile_No: string;
    readonly Login_Profile_Pic: string;
    readonly Login_EMP_Code: string;
    readonly Login_Is_Active: boolean;
    readonly Login_Branch_Is_Admin: boolean;
    readonly Login_Branch_Role_Mapping: readonly UserRoleMappingRow[];
    readonly SuppressResultSet: boolean;
}

/** Row of GET /api/Dropdown/Security/Role/Active (730101): Col1 = Role_Code, Col2 = role name, Col3 = description. */
export interface RoleOption
{
    readonly roleCode: number;
    readonly roleName: string;
    readonly roleDescription: string;
}

export interface UserFormValues
{
    readonly loginId: number;
    readonly displayName: string;
    readonly userName: string;
    readonly email: string;
    readonly mobileNo: string;
    readonly empCode: string;
    readonly profilePic: string;
    readonly isActive: boolean;
    readonly isBranchAdmin: boolean;
    readonly selectedRoleCodes: readonly number[];
}

export interface UserValidationErrors
{
    readonly displayName?: string;
    readonly userName?: string;
    readonly email?: string;
    readonly mobileNo?: string;
    readonly empCode?: string;
    readonly roles?: string;
}

export const USER_FIELD_LIMITS = {
    displayName: 60,
    userName: 20,
    userNameMin: 3,
    email: 254,
    mobileNo: 16,
    empCode: 8,
    profilePic: 512,
} as const;

export const INITIAL_USER_FORM_VALUES: UserFormValues = {
    loginId: 0,
    displayName: "",
    userName: "",
    email: "",
    mobileNo: "",
    empCode: "",
    profilePic: "",
    isActive: true,
    isBranchAdmin: false,
    selectedRoleCodes: [],
};

const USER_NAME_PATTERN = /^[A-Za-z0-9._-]+$/u;

export function validateUser(values: UserFormValues): UserValidationErrors
{
    const errors: { -readonly [K in keyof UserValidationErrors]?: string } = {};

    const displayName = values.displayName.trim();
    if (!displayName) errors.displayName = "Display Name is required.";
    else if (displayName.length > USER_FIELD_LIMITS.displayName) errors.displayName = `Display Name cannot exceed ${USER_FIELD_LIMITS.displayName} characters.`;

    const userName = values.userName.trim();
    if (!userName) errors.userName = "User Name is required.";
    else if (userName.length < USER_FIELD_LIMITS.userNameMin || userName.length > USER_FIELD_LIMITS.userName)
    {
        errors.userName = `User Name must be ${USER_FIELD_LIMITS.userNameMin} to ${USER_FIELD_LIMITS.userName} characters.`;
    }
    else if (!USER_NAME_PATTERN.test(userName)) errors.userName = "User Name may contain only letters, digits, '.', '_' or '-'.";

    const email = values.email.trim();
    if (!email) errors.email = "Email Address is required.";
    else if (email.length > USER_FIELD_LIMITS.email) errors.email = `Email Address cannot exceed ${USER_FIELD_LIMITS.email} characters.`;
    else if (emailText(email)) errors.email = emailText(email);

    const mobileNo = requiredText(values.mobileNo, "Mobile Number") ?? mobileText(values.mobileNo, "Mobile Number", 10, USER_FIELD_LIMITS.mobileNo);
    if (mobileNo) errors.mobileNo = mobileNo;

    if (values.empCode.trim().length > USER_FIELD_LIMITS.empCode) errors.empCode = `Employee Code cannot exceed ${USER_FIELD_LIMITS.empCode} characters.`;

    if (!values.isBranchAdmin && values.selectedRoleCodes.length === 0) errors.roles = "Select at least one role, or mark the user as Branch Admin.";

    return errors;
}

export function hasUserValidationErrors(errors: UserValidationErrors): boolean
{
    return Object.values(errors).some(Boolean);
}

/** Builds the exact 710307 request. Optional text is sent as "" (never null); new users are always active. */
export function buildUserSavePayload(values: UserFormValues): UserSavePayload
{
    const isNew = values.loginId === 0;
    return {
        Login_ID: values.loginId,
        Login_Display_Name: values.displayName.trim(),
        Login_User_Name: values.userName.trim(),
        Login_Email: values.email.trim(),
        Login_Mobile_No: values.mobileNo.trim(),
        Login_Profile_Pic: values.profilePic.trim(),
        Login_EMP_Code: values.empCode.trim(),
        Login_Is_Active: isNew ? true : values.isActive,
        Login_Branch_Is_Admin: values.isBranchAdmin,
        // A Branch Admin has full access, so no role mapping is sent for them.
        Login_Branch_Role_Mapping: values.isBranchAdmin
            ? []
            : [ ...new Set(values.selectedRoleCodes) ].map((code) => ({ Login_Branch_Role_Role_Code: code })),
        SuppressResultSet: false,
    };
}

export function userFormValuesFromDetails(details: UserDetails, roleCodes: readonly number[]): UserFormValues
{
    return {
        loginId: details.Login_ID,
        displayName: details.Login_Display_Name ?? "",
        userName: details.Login_User_Name ?? "",
        email: details.Login_Email ?? "",
        mobileNo: details.Login_Mobile_No ?? "",
        empCode: details.Login_EMP_Code ?? "",
        profilePic: details.Login_Profile_Pic ?? "",
        isActive: Boolean(details.Login_Is_Active),
        isBranchAdmin: Boolean(details.Login_Branch_Is_Admin),
        // Roles stored for a Branch Admin are not shown as ticked; the next Update clears them.
        selectedRoleCodes: details.Login_Branch_Is_Admin ? [] : [ ...new Set(roleCodes) ],
    };
}

export function isUserFormChanged(current: UserFormValues, baseline: UserFormValues): boolean
{
    const baselineRoleCodes = new Set(baseline.selectedRoleCodes);
    const sameRoles = current.selectedRoleCodes.length === baseline.selectedRoleCodes.length
        && current.selectedRoleCodes.every((code) => baselineRoleCodes.has(code));
    return current.displayName.trim() !== baseline.displayName.trim()
        || current.userName.trim() !== baseline.userName.trim()
        || current.email.trim() !== baseline.email.trim()
        || current.mobileNo.trim() !== baseline.mobileNo.trim()
        || current.empCode.trim() !== baseline.empCode.trim()
        || current.profilePic.trim() !== baseline.profilePic.trim()
        || current.isActive !== baseline.isActive
        || current.isBranchAdmin !== baseline.isBranchAdmin
        || !sameRoles;
}
