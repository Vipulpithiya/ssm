/** Successful authentication result returned after UTCLSDMAPI creates a Bearer token. */
export interface LoginResult
{
    readonly message: string;
    readonly passwordResetRequired: boolean;
}
