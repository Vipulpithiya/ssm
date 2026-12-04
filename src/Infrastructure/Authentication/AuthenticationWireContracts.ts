interface DynamicApiEnvelope<TTables, TOutput = Record<string, unknown>>
{
    readonly tables: TTables;
    readonly outputParameters: TOutput;
}

export interface ApiValidationErrorWire
{
    readonly field?: string | null;
    readonly displayName?: string | null;
    readonly rule?: string | null;
    readonly expectedValue?: unknown;
    readonly actualValue?: unknown;
    readonly message?: string | null;
}

export interface ApiValidationFailureWire
{
    readonly success?: boolean;
    readonly message?: string | null;
    readonly errors?: readonly ApiValidationErrorWire[];
}

export interface LoginPageSettingsWire
{
    readonly Login_Page_Welcome_Text?: string | null;
    readonly Login_Page_Narration?: string | null;
    readonly Login_Page_Left_Image?: string | null;
    readonly Login_Page_Right_Image?: string | null;
}

export type LoginPageSettingsResponse = DynamicApiEnvelope<{
    readonly Login_Page_Settings?: readonly LoginPageSettingsWire[];
}>;

export interface BrandSettingsWire
{
    readonly Brand_Powered_By_Text?: string | null;
    readonly Brand_Powered_By_Logo?: string | null;
    readonly Brand_Footer_Left_Text?: string | null;
    readonly Brand_Footer_Right_Text?: string | null;
    readonly Brand_Footer_Logo?: string | null;
    readonly Brand_Promotional_Text?: string | null;
    readonly Brand_Mobile_No?: string | null;
    readonly Branch_Email?: string | null;
    readonly Brand_Website?: string | null;
}

export type BrandSettingsResponse = DynamicApiEnvelope<{
    readonly Brand_Settings?: readonly BrandSettingsWire[];
}>;

export interface LoginCheckWire
{
    readonly ReturnVal?: number | null;
    readonly ReturnType?: string | null;
    readonly ReturnMessage?: string | null;
    readonly Session_Login_ID?: number | null;
    readonly Session_Branch_Code?: number | null;
    readonly Session_Tenant_Code?: number | null;
}

export type LoginResponse = DynamicApiEnvelope<{
    readonly Login_Check?: readonly LoginCheckWire[];
}, LoginCheckWire & {
    readonly ResultVal?: number | null;
    readonly ResultType?: string | null;
    readonly ResultMessage?: string | null;
}>;

export interface AuthenticationSuccessResponse
{
    readonly success: true;
    readonly token: string;
    readonly tokenType?: string | null;
    readonly expiresInMinutes?: number | null;
    readonly data: LoginResponse;
}

export type AuthenticationResponse = LoginResponse | AuthenticationSuccessResponse;

export interface BranchSwitchWire
{
    readonly ReturnVal?: number | null;
    readonly ReturnType?: string | null;
    readonly ReturnMessage?: string | null;
    readonly ResultVal?: number | null;
    readonly ResultType?: string | null;
    readonly ResultMessage?: string | null;
    readonly Session_Branch_Code?: number | null;
    readonly Session_Tenant_Code?: number | null;
}

export type BranchSwitchResponse = DynamicApiEnvelope<{
    readonly Login_Branch_Switch?: readonly BranchSwitchWire[];
}, BranchSwitchWire>;

export interface BranchSwitchSuccessResponse
{
    readonly success: true;
    readonly token: string;
    readonly tokenType?: string | null;
    readonly expiresInMinutes?: number | null;
    readonly data: BranchSwitchResponse;
}

export type BranchSwitchApiResponse = BranchSwitchResponse | BranchSwitchSuccessResponse;

export interface SessionDetailsWire
{
    readonly Login_Display_Name?: string | null;
    readonly Login_Profile_Pic?: string | null;
    readonly Login_EMP_Code?: string | null;
    readonly Login_Branch_Code?: number | null;
    readonly Login_Password_Changed_At?: string | null;
}

export interface SessionBranchWire
{
    readonly Branch_Code?: number | null;
    readonly Branch_Name?: string | null;
    readonly Tenant_Code?: number | null;
    readonly Tenant_Name?: string | null;
}

export type SessionResponse = DynamicApiEnvelope<{
    readonly Login_Session_Details?: readonly SessionDetailsWire[];
    readonly Login_Branch_List?: readonly SessionBranchWire[];
}>;
