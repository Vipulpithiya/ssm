import { ArrowRightOutlined, LockOutlined, UserOutlined } from "@ant-design/icons";
import { Button, theme } from "antd";
import Input from "antd/es/input/Input";
import Password from "antd/es/input/Password";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { AuthenticationContextValue } from "@/Application/Authentication/AuthenticationContext";
import { useAuthentication } from "@/Application/Authentication/UseAuthentication";
import { useLogin } from "@/Application/Authentication/UseLogin";
import { useLoginPageContent } from "@/Application/Authentication/UseLoginPageContent";
import { usePrewarmLoginContext } from "@/Application/Authentication/UsePrewarmLoginContext";
import { useRememberedLogin } from "@/Application/Authentication/UseRememberedLogin";
import type { BrandSettings, LoginCredentials } from "@/Domain/Authentication/Index";
import type { LoginFeedback } from "@/Presentation/App/LoginMessage";
import { AuthenticationShell } from "@/Presentation/ModelComponents/Controls/AuthenticationShell/AuthenticationShell";
import { Spinner } from "@/Presentation/ModelComponents/Controls/Spinner/Spinner";
import { ThemeToggle } from "@/Presentation/ModelComponents/ThemeToggle/ThemeToggle";
import { ForgotPasswordPath, openPublicPage, useForgotPasswordLocation } from "@/Presentation/Routes/LoginLocation";
import { AntDesignProvider } from "@/Presentation/Theme/AntDesignProvider";
import { toImageDataUrl } from "@/Presentation/Utils/ImageDataUrl";
import { LoginVersionText } from "./LoginVersion";

const ForgotPasswordForm = lazy(() => import("./ForgotPasswordForm"));
const LoginFooter = lazy(() => import("./LoginFooter"));
const LoginHandoff = lazy(() => import("./LoginHandoff"));
const LoginMessage = lazy(() => import("@/Presentation/App/LoginMessage"));
const ApplicationName = "UTCLSDM";

export type LoginTarget = "/" | "/first-login-change-password";

interface LoginPageProps
{
    readonly onFeedback: (feedback: LoginFeedback) => void;
    readonly onContinue: (target: LoginTarget) => void;
}

function validateLogin({ user, password }: LoginCredentials): Partial<LoginCredentials>
{
    const userLength = user.trim().length;
    return {
        user: userLength < 2 ? "Enter at least 2 characters." : userLength > 256 ? "User name cannot exceed 256 characters." : undefined,
        password: password.length < 8 ? "Password must contain at least 8 characters." : password.length > 64 ? "Password cannot exceed 64 characters." : undefined,
    };
}

function loginLoadFeedback(sessionFailed: boolean, message: string | undefined, brandingFailed: boolean): LoginFeedback | null
{
    if (sessionFailed) return { kind: "error", message: message ?? "Your previous session could not be restored." };
    return brandingFailed ? { kind: "warning", message: "Login branding could not be loaded. You can still sign in." } : null;
}

function LoginBrandFooter({ loading, brand }: {
    readonly loading: boolean;
    readonly brand?: BrandSettings;
}): React.JSX.Element | string
{
    if (loading) return <Spinner description="Loading branding…" inline size="small" />;
    if (brand === undefined) return ApplicationName;
    return <Suspense fallback={ApplicationName}><LoginFooter brand={brand} /></Suspense>;
}

function LoginDestination({ authentication, onContinue }: {
    readonly authentication: AuthenticationContextValue;
    readonly onContinue: LoginPageProps["onContinue"];
}): React.JSX.Element | null
{
    const passwordChangeRequired = authentication.passwordChangeRequired;
    useEffect(() =>
    {
        if (passwordChangeRequired) onContinue("/first-login-change-password");
    }, [ passwordChangeRequired, onContinue ]);
    const enterHome = useCallback(() => onContinue("/"), [ onContinue ]);

    if (passwordChangeRequired || authentication.status !== "authenticated") return null;
    return <Suspense fallback={null}><LoginHandoff branchCode={authentication.session?.branchCode ?? 0} onReady={enterHome} /></Suspense>;
}

function useLoginSubmission(authentication: AuthenticationContextValue, locked: boolean, onFeedback: LoginPageProps["onFeedback"])
{
    const [ isSubmitting, setIsSubmitting ] = useState(false);
    const login = useLogin();
    const submitting = useRef(false);
    const [ submitError, setSubmitError ] = useState<LoginFeedback | null>(null);
    const busy = isSubmitting || locked;

    async function submit(credentials: LoginCredentials, onSuccess: () => void): Promise<void>
    {
        if (busy || submitting.current)
        {
            return;
        }

        submitting.current = true;
        setIsSubmitting(true);
        try
        {
            const result = await login.mutateAsync(credentials);
            if (!result.passwordResetRequired)
            {
                await authentication.initializeAsync();
            }
            onSuccess();
            onFeedback({ kind: "success", message: result.message });
        }
        catch (error: unknown)
        {
            setSubmitError({ kind: "error", message: error instanceof Error ? error.message : "Sign in could not be completed. Please try again." });
        }
        finally
        {
            submitting.current = false;
            setIsSubmitting(false);
        }
    }

    return { busy, isSubmitting, signingIn: isSubmitting || (locked && login.isSuccess), submit, submitError, showFeedback: setSubmitError };
}

function LoginScreen({ onFeedback, onContinue }: LoginPageProps): React.JSX.Element
{
    const authentication = useAuthentication();
    const forgotPassword = useForgotPasswordLocation();
    const locked = authentication.status === "loading" || authentication.status === "authenticated" || authentication.passwordChangeRequired;
    const content = useLoginPageContent(!locked);
    const submission = useLoginSubmission(authentication, locked, onFeedback);
    const leftImage = content.data?.page.leftImage ?? null;
    const logoSource = useMemo(() => toImageDataUrl(leftImage) ?? undefined, [ leftImage ]);
    const brand = content.isPlaceholderData ? undefined : content.data?.brand;
    const promotionalText = brand?.promotionalText?.trim();
    const authError = authentication.error?.message;
    const degraded = content.data?.degraded === true;
    const sessionFailed = authentication.status === "error";
    const passiveFeedback = useMemo(() => loginLoadFeedback(sessionFailed, authError, degraded), [ sessionFailed, authError, degraded ]);
    const feedback = submission.submitError ?? passiveFeedback;

    return <>
        <AuthenticationShell
            actions={<ThemeToggle compact />}
            applicationName={ApplicationName}
            description={<>
                {forgotPassword
                    ? "Enter your login identifier. If the account is eligible, password-reset instructions will be sent to its registered email address."
                    : "Use your user name, email address, or mobile number to continue."}
                {promotionalText ? <div>{promotionalText}</div> : null}
            </>}
            footer={<>
                <LoginBrandFooter loading={!submission.busy && content.isFetching} brand={brand} />
                <div>{LoginVersionText}</div>
            </>}
            headingId="login-title"
            logoSource={logoSource}
            title={forgotPassword ? "Reset your password" : "Welcome back"}
        >
            {forgotPassword
                ? <Suspense fallback={null}><ForgotPasswordForm disabled={submission.busy} onFeedback={submission.showFeedback} /></Suspense>
                : <LoginForm busy={submission.busy} onSubmit={submission.submit} />}
        </AuthenticationShell>
        {feedback !== null ? <Suspense fallback={null}><LoginMessage feedback={feedback} /></Suspense> : null}
        {submission.signingIn ? <Spinner description="Signing in…" fullscreen /> : null}
        {submission.isSubmitting ? null : <LoginDestination authentication={authentication} onContinue={onContinue} />}
    </>;
}

function LoginForm({ busy, onSubmit }: {
    readonly busy: boolean;
    readonly onSubmit: (credentials: LoginCredentials, onSuccess: () => void) => Promise<void>;
}): React.JSX.Element
{
    const { token } = theme.useToken();
    const vertical = { display: "flex", flexDirection: "column" } as const;
    const fieldLayout = { ...vertical, gap: token.paddingXS };
    // Fixed-height slot under each input: the message appears inside it, so nothing below moves.
    const errorSlot = { display: "flex", alignItems: "center", height: token.paddingLG, minWidth: 0, lineHeight: 1 } as const;
    const errorText = { color: token.colorError, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;
    const prewarmLoginContext = usePrewarmLoginContext();
    const [ rememberedUser, rememberUser ] = useRememberedLogin();
    const [ errors, setErrors ] = useState<Partial<LoginCredentials>>({});
    const signInButton = useRef<HTMLButtonElement>(null);

    // A disabled button cannot take focus, so wait until the form is ready.
    useEffect(() =>
    {
        if (!busy) signInButton.current?.focus();
    }, [ busy ]);

    function submitForm(event: FormEvent<HTMLFormElement>): void
    {
        event.preventDefault();
        if (busy) return;
        const fields = new FormData(event.currentTarget);
        const credentials = {
            user: String(fields.get("Login_User") ?? ""),
            password: String(fields.get("Login_Password") ?? ""),
        };
        const validation = validateLogin(credentials);
        setErrors(validation);
        if (validation.user !== undefined || validation.password !== undefined)
        {
            document.getElementById(validation.user !== undefined ? "login-user" : "login-password")?.focus();
            return;
        }
        const remember = fields.has("Remember_Me");
        void onSubmit(credentials, () => rememberUser(remember ? credentials.user.trim() : null));
    }

    return <form aria-busy={busy} aria-label="Sign in" noValidate onSubmit={submitForm}>
            <div style={vertical}>
                <div style={fieldLayout}>
                    <label htmlFor="login-user">{"User name, email, or mobile number"}</label>
                    <Input
                        allowClear
                        aria-describedby={errors.user ? "login-user-error" : undefined}
                        aria-invalid={errors.user ? true : undefined}
                        autoComplete="username"
                        defaultValue={rememberedUser}
                        disabled={busy}
                        id="login-user"
                        maxLength={256}
                        name="Login_User"
                        placeholder="Enter your login identifier"
                        prefix={<UserOutlined aria-hidden="true" />}
                        required
                        status={errors.user ? "error" : undefined}
                        onChange={(event): void =>
                        {
                            if (event.target.value.length > 0) prewarmLoginContext();
                            setErrors((current) => current.user === undefined ? current : { ...current, user: undefined });
                        }}
                    />
                </div>
                <div style={errorSlot}>
                    {errors.user ? <small id="login-user-error" role="alert" style={errorText} title={errors.user}>{errors.user}</small> : null}
                </div>
                <div style={fieldLayout}>
                    <label htmlFor="login-password">{"Password"}</label>
                    <Password
                        allowClear
                        aria-describedby={errors.password ? "login-password-error" : undefined}
                        aria-invalid={errors.password ? true : undefined}
                        autoComplete="current-password"
                        disabled={busy}
                        id="login-password"
                        maxLength={64}
                        name="Login_Password"
                        placeholder="Enter your password"
                        prefix={<LockOutlined aria-hidden="true" />}
                        required
                        status={errors.password ? "error" : undefined}
                        onChange={(): void => setErrors((current) => current.password === undefined ? current : { ...current, password: undefined })}
                    />
                </div>
                <div style={errorSlot}>
                    {errors.password ? <small id="login-password-error" role="alert" style={errorText} title={errors.password}>{errors.password}</small> : null}
                </div>
                <div style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: token.paddingXS, justifyContent: "space-between", marginBottom: token.padding }}>
                    {/* A native checkbox keeps the Login route inside its performance budget. */}
                    <label style={{ alignItems: "center", display: "inline-flex", gap: token.paddingXS }}>
                        <input defaultChecked={rememberedUser.length > 0} disabled={busy} name="Remember_Me"
                            style={{ accentColor: token.colorPrimary, height: token.controlInteractiveSize, margin: 0, width: token.controlInteractiveSize }} type="checkbox" />
                        {"Remember me on this device"}
                    </label>
                    <Button disabled={busy} htmlType="button" style={{ paddingInline: 0 }} type="link" onClick={(): void => openPublicPage(ForgotPasswordPath)}>{"Forgot password?"}</Button>
                </div>
                <Button aria-busy={busy} aria-label="Sign in" block disabled={busy} htmlType="submit" ref={signInButton}
                    icon={<ArrowRightOutlined aria-hidden="true" />} loading={busy} size="large" type="primary">
                    {"Sign in"}
                </Button>
            </div>
    </form>;
}

export function LoginPage(props: LoginPageProps): React.JSX.Element
{
    return <AntDesignProvider login><LoginScreen {...props} /></AntDesignProvider>;
}
