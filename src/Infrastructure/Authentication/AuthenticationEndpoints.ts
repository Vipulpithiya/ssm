/** UTCLSDMAPI paths used by the current authentication lifecycle. */
export const AuthenticationEndpoints = {
    brandSettings: "/api/Login/Brand/Settings",
    branchSwitch: "/api/Login/Branch/Switch",
    firstLoginChangePassword: "/api/Login/Change-Password/First-Login",
    login: "/api/Login/Authentication",
    loginPageSettings: "/api/Login/Page/Settings",
    session: "/api/Login/Session/Initialize",
    changePassword: "/api/Profile/Change-Password",
} as const;
