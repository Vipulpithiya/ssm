import axios, { type AxiosError, type AxiosResponse } from "axios";
import type { AuthenticationSession, BrandSettings, LoginCredentials, LoginPageSettings, LoginResult } from "@/Domain/Authentication/Index";
import { apiClient, deferredTokenApiClient, type ApiLoadingMode } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import { AuthenticationEndpoints } from "./AuthenticationEndpoints";
import { AuthenticationError } from "./AuthenticationError";
import { authenticationTokenStorage } from "./AuthenticationTokenStorage";
import type { ApiValidationFailureWire, AuthenticationResponse, AuthenticationSuccessResponse, BranchSwitchApiResponse, BranchSwitchResponse, BranchSwitchSuccessResponse, BrandSettingsResponse, LoginCheckWire, LoginPageSettingsResponse, LoginResponse, SessionResponse } from "./AuthenticationWireContracts";

const LoginTokenHeader = "x-renewed-token";
const InvalidCredentialsMessage = "Invalid login.";

function requiredText(value: string | null | undefined, fallback: string): string
{
    const normalized = value?.trim();
    return normalized ? normalized : fallback;
}

function nullableText(value: string | null | undefined): string | null
{
    const normalized = value?.trim();
    return normalized ? normalized : null;
}

function getLoginCheck(response: LoginResponse | undefined): LoginCheckWire | null
{
    const row = response?.tables?.Login_Check?.[0];
    const output = response?.outputParameters;
    if (row === undefined && output === undefined)
    {
        return null;
    }

    return {
        ReturnVal: row?.ReturnVal ?? output?.ReturnVal ?? output?.ResultVal,
        ReturnType: row?.ReturnType ?? output?.ReturnType ?? output?.ResultType,
        ReturnMessage: row?.ReturnMessage ?? output?.ReturnMessage ?? output?.ResultMessage,
    };
}

function isObject(value: unknown): value is Record<string, unknown>
{
    return typeof value === "object" && value !== null;
}

function isAuthenticationSuccessResponse(value: unknown): value is AuthenticationSuccessResponse
{
    if (!isObject(value) || value["success"] !== true || typeof value["token"] !== "string" || !isObject(value["data"]))
    {
        return false;
    }

    const data = value["data"];
    return isObject(data["tables"]) && isObject(data["outputParameters"]);
}

function isTokenSuccessResponse(value: unknown): value is { readonly success: true; readonly token: string; readonly data: unknown }
{
    return isObject(value) && value["success"] === true && typeof value["token"] === "string" && "data" in value;
}

function isBranchSwitchSuccessResponse(value: unknown): value is BranchSwitchSuccessResponse
{
    if (!isTokenSuccessResponse(value) || !isObject(value.data))
    {
        return false;
    }

    return isObject(value.data["tables"]) && isObject(value.data["outputParameters"]);
}

function unwrapLoginResponse(value: AuthenticationResponse): LoginResponse
{
    return isAuthenticationSuccessResponse(value) ? value.data : value;
}

function getValidationFailure(value: unknown): ApiValidationFailureWire | null
{
    if (!isObject(value) || value["success"] !== false)
    {
        return null;
    }

    return value as ApiValidationFailureWire;
}

function getValidationFailureMessage(value: ApiValidationFailureWire): string
{
    const messages = (Array.isArray(value.errors) ? value.errors : [])
        .map((error) => typeof error?.message === "string" ? error.message.trim() : undefined)
        .filter((message): message is string => Boolean(message));

    if (messages.length > 0)
    {
        return messages.join(" ");
    }

    return requiredText(typeof value.message === "string" ? value.message : null, "Validation failed.");
}

function getSafeLoginMessage(value: string | null | undefined): string
{
    const message = typeof value === "string" ? value.trim() : "";
    if (!message)
    {
        return "Sign in could not be completed.";
    }

    const internalError = /\b(column|table|procedure|constraint|insert fails|sql|database)\b/iu.test(message);
    return internalError ? "Sign in could not be completed. Please try again or contact support." : message;
}

function getLoginFailureMessage(message: string | null | undefined): string
{
    const safeMessage = getSafeLoginMessage(message);
    const credential = /\b(user\s*name|user|password|credentials)\b/iu.test(safeMessage);
    const rejected = /\b(invalid|incorrect|wrong|mismatch|not valid|not correct|not match|not found|does not exist)\b/iu.test(safeMessage);

    return credential && rejected ? InvalidCredentialsMessage : safeMessage;
}

function getLoginErrorResponse(error: AxiosError): LoginResponse | undefined
{
    const data = error.response?.data;
    if (!isObject(data))
    {
        return undefined;
    }

    const tables = isObject(data["tables"]) ? data["tables"] : {};
    const loginCheck = Array.isArray(tables["Login_Check"])
        ? tables["Login_Check"] as readonly LoginCheckWire[]
        : undefined;
    const outputParameters = isObject(data["outputParameters"])
        ? data["outputParameters"] as LoginResponse["outputParameters"]
        : {};

    return {
        outputParameters,
        tables: loginCheck === undefined ? {} : { Login_Check: loginCheck },
    };
}

function getReturnedToken(response: AxiosResponse): string | null
{
    if (isTokenSuccessResponse(response.data))
    {
        const token = response.data.token.trim();
        return token.length > 0 ? token : null;
    }

    const value = response.headers[LoginTokenHeader];
    if (typeof value === "string" && value.trim().length > 0)
    {
        return value.trim().replace(/^Bearer(?:\s+|$)/iu, "") || null;
    }

    return null;
}

function unwrapBranchSwitchResponse(value: BranchSwitchApiResponse): BranchSwitchResponse
{
    return isBranchSwitchSuccessResponse(value) ? value.data : value;
}

function mapSessionResponse(response: SessionResponse): AuthenticationSession
{
    const details = response.tables.Login_Session_Details?.[0];
    if (!details?.Login_Display_Name)
    {
        throw new AuthenticationError("The authenticated session returned by UTCLSDMAPI is incomplete.");
    }

    // Session/Initialize returns only Branch_Code and Branch_Name; tenant columns are optional.
    const branches = (response.tables.Login_Branch_List ?? []).flatMap((branch) =>
    {
        if (branch.Branch_Code === null || branch.Branch_Code === undefined || !branch.Branch_Name)
        {
            return [];
        }

        return [ {
            branchCode: branch.Branch_Code,
            branchName: branch.Branch_Name,
            tenantCode: branch.Tenant_Code ?? null,
            tenantName: nullableText(branch.Tenant_Name),
        } ];
    });

    // Login_Branch_Code is nullable; fall back to the first available branch.
    const branchCode = details.Login_Branch_Code ?? branches[0]?.branchCode;
    if (branchCode === undefined)
    {
        throw new AuthenticationError("The authenticated session returned by UTCLSDMAPI is incomplete.");
    }

    return {
        branchCode,
        branches,
        displayName: details.Login_Display_Name,
        employeeCode: nullableText(details.Login_EMP_Code),
        passwordChangedAt: nullableText(details.Login_Password_Changed_At),
        profilePicture: nullableText(details.Login_Profile_Pic),
    };
}

/** Implements UTCLSDMAPI authentication and public Login content mapping. */
class AuthenticationService
{
    public async getLoginPageSettingsAsync(signal?: AbortSignal): Promise<LoginPageSettings>
    {
        const response = await apiClient.get<LoginPageSettingsResponse>(AuthenticationEndpoints.loginPageSettings, { signal, loadingMode: "local" });
        const settings = response.data.tables.Login_Page_Settings?.[0];

        return {
            leftImage: nullableText(settings?.Login_Page_Left_Image),
        };
    }

    public async getBrandSettingsAsync(signal?: AbortSignal, loadingMode?: ApiLoadingMode): Promise<BrandSettings>
    {
        const response = await apiClient.get<BrandSettingsResponse>(AuthenticationEndpoints.brandSettings, { signal, loadingMode });
        const settings = response.data.tables.Brand_Settings?.[0];

        return {
            contactText: nullableText(settings?.Brand_Mobile_No),
            emailText: nullableText(settings?.Branch_Email),
            footerLeftText: settings?.Brand_Footer_Left_Text ?? "",
            footerLogo: nullableText(settings?.Brand_Footer_Logo),
            footerRightText: settings?.Brand_Footer_Right_Text ?? "",
            poweredByLogo: nullableText(settings?.Brand_Powered_By_Logo),
            poweredByText: settings?.Brand_Powered_By_Text ?? "",
            promotionalText: settings?.Brand_Promotional_Text ?? null,
            websiteText: nullableText(settings?.Brand_Website),
        };
    }

    public async loginAsync(credentials: LoginCredentials): Promise<LoginResult>
    {
        let response: AxiosResponse<AuthenticationResponse>;
        try
        {
            const { getBrowserLoginContextAsync } = await import("./BrowserLoginContext");
            const browser = await getBrowserLoginContextAsync();
            response = await deferredTokenApiClient.post<AuthenticationResponse>(AuthenticationEndpoints.login, {
                Login_Accuracy: browser.accuracy,
                Login_Device: browser.device,
                Login_IP: browser.ipAddress,
                Login_Latitude: browser.latitude,
                Login_Longitude: browser.longitude,
                ...(browser.location === null ? {} : { Login_Location: browser.location }),
                Login_Password: credentials.password,
                Login_User: credentials.user.trim(),
            }, { loadingMode: "local" });
        }
        catch (error: unknown)
        {
            if (axios.isAxiosError(error))
            {
                if (error.response?.status === 401)
                {
                    throw new AuthenticationError(InvalidCredentialsMessage);
                }
                if (error.response?.status === 429)
                {
                    throw new AuthenticationError("Too many sign-in attempts. Try again later.");
                }
                const validationFailure = getValidationFailure(error.response?.data);
                if (validationFailure !== null)
                {
                    throw new AuthenticationError(getLoginFailureMessage(getValidationFailureMessage(validationFailure)));
                }

                const loginCheck = getLoginCheck(getLoginErrorResponse(error));
                if (loginCheck?.ReturnMessage)
                {
                    throw new AuthenticationError(getLoginFailureMessage(loginCheck.ReturnMessage));
                }
                if (error.response)
                {
                    throw new AuthenticationError("Sign in could not be completed. Please try again or contact support.");
                }
            }

            throw new AuthenticationError("Sign in could not be completed. Check your connection and try again.");
        }

        const validationFailure = getValidationFailure(response.data);
        if (validationFailure !== null)
        {
            throw new AuthenticationError(getLoginFailureMessage(getValidationFailureMessage(validationFailure)));
        }
        const loginCheck = getLoginCheck(unwrapLoginResponse(response.data));
        if (typeof loginCheck?.ReturnVal !== "number" || loginCheck.ReturnVal < 1)
        {
            throw new AuthenticationError(getLoginFailureMessage(loginCheck?.ReturnMessage));
        }
        const token = getReturnedToken(response);
        if (token === null)
        {
            throw new AuthenticationError("Sign in could not be completed. Please try again or contact support.");
        }

        authenticationTokenStorage.setToken(token);
        authenticationTokenStorage.setFirstLoginRequired(loginCheck.ReturnVal === 2);

        return {
            message: getSafeLoginMessage(requiredText(loginCheck.ReturnMessage, "Login successful.")),
            passwordResetRequired: loginCheck.ReturnVal === 2,
        };
    }

    public async getSessionAsync(signal?: AbortSignal, loadingMode?: ApiLoadingMode): Promise<AuthenticationSession>
    {
        const response = await apiClient.get<SessionResponse>(AuthenticationEndpoints.session, { signal, loadingMode });
        return mapSessionResponse(response.data);
    }

    public async changePasswordAsync(currentPassword: string, newPassword: string, firstLogin: boolean): Promise<OperationResult>
    {
        const path = firstLogin ? AuthenticationEndpoints.firstLoginChangePassword : AuthenticationEndpoints.changePassword;
        let response: AxiosResponse<{
            tables?: { Login_Change_Password?: readonly { ReturnVal?: number; ReturnType?: string; ReturnMessage?: string }[] };
            outputParameters?: { ResultVal?: number; ResultType?: string; ResultMessage?: string };
        }>;
        try
        {
            response = await apiClient.post(path, {
                Login_Current_Password: currentPassword,
                Login_New_Password: newPassword,
            });
        }
        catch (error: unknown)
        {
            if (axios.isAxiosError(error))
            {
                const payload = error.response?.data as {
                    readonly tables?: { readonly Login_Change_Password?: readonly { readonly ReturnMessage?: string; readonly ReturnType?: string }[] };
                    readonly outputParameters?: { readonly ResultMessage?: string; readonly ResultType?: string };
                } | undefined;
                const row = payload?.tables?.Login_Change_Password?.[0];
                const procedureMessage = row?.ReturnMessage ?? payload?.outputParameters?.ResultMessage;
                if (procedureMessage?.trim())
                {
                    throw new OperationResultError(operationResult(
                        getSafeLoginMessage(procedureMessage), row?.ReturnType ?? payload?.outputParameters?.ResultType, 0));
                }
                const validation = getValidationFailure(error.response?.data);
                if (validation !== null)
                {
                    throw new AuthenticationError(getSafeLoginMessage(getValidationFailureMessage(validation)));
                }
            }
            throw new AuthenticationError("Password change could not be completed. Please try again.");
        }

        const result = response.data.tables?.Login_Change_Password?.[0];
        const value = result?.ReturnVal ?? response.data.outputParameters?.ResultVal;
        const type = result?.ReturnType ?? response.data.outputParameters?.ResultType;
        const message = result?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
        if (value === undefined || value < 1)
        {
            throw new OperationResultError(operationResult(getSafeLoginMessage(message), type, 0));
        }
        // First-login gating stays active until the UI's modal is acknowledged.
        return operationResult(message, type, value);
    }

    public async switchBranchAsync(branchCode: number): Promise<AuthenticationSession>
    {
        const sessionRevision = authenticationTokenStorage.getSessionRevision();
        const response = await deferredTokenApiClient.post<BranchSwitchApiResponse>(AuthenticationEndpoints.branchSwitch, {
            Branch_Code: branchCode,
        });

        const data = unwrapBranchSwitchResponse(response.data);
        const result = data.tables.Login_Branch_Switch?.[0] ?? data.outputParameters;
        const resultValue = result.ReturnVal ?? result.ResultVal;
        const resultMessage = result.ReturnMessage ?? result.ResultMessage;
        if (resultValue === null || resultValue === undefined || resultValue < 1)
        {
            throw new AuthenticationError(getSafeLoginMessage(resultMessage));
        }

        const candidateToken = getReturnedToken(response);
        if (candidateToken === null)
        {
            throw new AuthenticationError("Branch switch succeeded but UTCLSDMAPI did not return a new authentication token.");
        }

        try
        {
            const sessionResponse = await deferredTokenApiClient.get<SessionResponse>(AuthenticationEndpoints.session, {
                headers: {
                    Authorization: `Bearer ${candidateToken}`,
                },
            });
            const session = mapSessionResponse(sessionResponse.data);
            if (session.branchCode !== branchCode)
            {
                throw new AuthenticationError(
                    `Unable to switch branches: UTCLSDMAPI returned branch ${session.branchCode} after selecting branch ${branchCode}. Your current branch was preserved. The server must return the selected branch in Session/Initialize.`,
                );
            }
            if (authenticationTokenStorage.getSessionRevision() !== sessionRevision)
            {
                throw new AuthenticationError("The session changed while switching branches. Your current session was preserved.");
            }
            authenticationTokenStorage.setToken(getReturnedToken(sessionResponse) ?? candidateToken);
            return session;
        }
        catch (error: unknown)
        {
            if (axios.isAxiosError(error))
            {
                const validationFailure = getValidationFailure(error.response?.data);
                if (validationFailure !== null)
                {
                    const message = getValidationFailureMessage(validationFailure);
                    if (/Session_Login_ID|session login id/iu.test(message))
                    {
                        throw new AuthenticationError("Unable to switch branches: the server returned an incomplete session. Your current branch remains selected. Please contact support.");
                    }
                    throw new AuthenticationError(getSafeLoginMessage(message));
                }
            }
            if (error instanceof AuthenticationError)
            {
                throw error;
            }
            throw new AuthenticationError("Unable to verify the new branch session. Your current branch remains selected. Please try again.");
        }
    }
}

export const authenticationService = new AuthenticationService();
