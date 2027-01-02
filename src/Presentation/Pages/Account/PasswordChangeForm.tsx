import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LockOutlined as LockIcon, UnorderedListOutlined as RequirementsIcon } from "@ant-design/icons";
import { useState, type FormEvent, type ReactNode } from "react";
import { authenticationService, authenticationTokenStorage } from "@/Infrastructure/Authentication/Index";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { showOperationResult } from "@/Presentation/ModelComponents/OperationDialog/OperationResultPresenter";
import { PasswordBox } from "@/Presentation/ModelComponents/PasswordBox/PasswordBox";
import "./AccountPage.css";

export interface PasswordChangeFormProps
{
    readonly firstLogin?: boolean;
    readonly onSuccess?: () => void;
    readonly onCancel?: () => void;
}

const PasswordRules = [
    { label: "8–64 characters", valid: (value: string): boolean => value.length >= 8 && value.length <= 64 },
    { label: "At least one uppercase letter (A–Z)", valid: (value: string): boolean => /[A-Z]/u.test(value) },
    { label: "At least one lowercase letter (a–z)", valid: (value: string): boolean => /[a-z]/u.test(value) },
    { label: "At least one number (0–9)", valid: (value: string): boolean => /[0-9]/u.test(value) },
    { label: "At least one special character (! @ # $ % …)", valid: (value: string): boolean => /[^A-Za-z0-9\s]/u.test(value) },
] as const;

type PasswordField = "current" | "next" | "confirmation";
type PasswordErrors = Partial<Record<PasswordField, string>>;

function validatePasswords(current: string, next: string, confirmation: string): PasswordErrors
{
    const errors: PasswordErrors = {};
    if (!current)
    {
        errors.current = "Enter your current password.";
    }
    else if (current.length > 64)
    {
        errors.current = "Current password cannot exceed 64 characters.";
    }

    if (!next)
    {
        errors.next = "Enter a new password.";
    }
    else if (!PasswordRules.every((rule) => rule.valid(next)))
    {
        errors.next = "Your new password does not meet all the requirements.";
    }
    else if (current === next)
    {
        errors.next = "Choose a new password different from your current password.";
    }

    if (!confirmation)
    {
        errors.confirmation = "Confirm your new password.";
    }
    else if (next !== confirmation)
    {
        errors.confirmation = "The new passwords do not match.";
    }
    return errors;
}

function MetIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12ZM12 1C5.92487 1 1 5.92487 1 12C1 18.0751 5.92487 23 12 23C18.0751 23 23 18.0751 23 12C23 5.92487 18.0751 1 12 1ZM10.5 16.4142L17.9142 9L16.5 7.58578L10.5 13.5858L7.50003 10.5858L6.08582 12L10.5 16.4142Z"
            />
        </svg>
    );
}

function UnmetIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12ZM12 1C5.92487 1 1 5.92487 1 12C1 18.0751 5.92487 23 12 23C18.0751 23 23 18.0751 23 12C23 5.92487 18.0751 1 12 1ZM12 17C14.7614 17 17 14.7614 17 12C17 9.23858 14.7614 7 12 7C9.23858 7 7 9.23858 7 12C7 14.7614 9.23858 17 12 17Z"
            />
        </svg>
    );
}

/** Visual strength: how many of the rules the new password already meets. */
function PasswordStrength({ password }: { readonly password: string }): React.JSX.Element
{
    const met = PasswordRules.filter((rule) => rule.valid(password)).length;
    const level = !password ? "empty" : met <= 2 ? "weak" : met <= 4 ? "fair" : "strong";
    const text = { empty: "Not entered", weak: "Weak", fair: "Almost there", strong: "Strong" }[level];
    return (
        <div className={`account-page__strength account-page__strength--${level}`}>
            <div className="account-page__strength-bars" aria-hidden="true">
                {PasswordRules.map((rule, index) => <span key={rule.label} className={index < met ? "is-on" : ""} />)}
            </div>
            <span className="account-page__strength-text">{`Strength: ${text}`}</span>
        </div>
    );
}

interface PasswordRequirementsProps
{
    readonly password: string;
    readonly confirmation: string;
    /** Off when the surrounding card already carries the title. */
    readonly showHeading: boolean;
}

function PasswordRequirements({ password, confirmation, showHeading }: PasswordRequirementsProps): React.JSX.Element
{
    const match = Boolean(password) && password === confirmation;
    return (
        <div className="account-page__requirements">
            {showHeading ? <div className="account-page__requirements-heading">
                <LockIcon />
                <strong>Password Requirements</strong>
            </div> : null}
            <PasswordStrength password={password} />
            <ul>
                {PasswordRules.map((rule) => {
                    const valid = rule.valid(password);
                    return (
                        <li key={rule.label} className={valid ? "account-page__rule--met" : ""}>
                            {valid ? <MetIcon /> : <UnmetIcon />}{" "}
                            <span>{rule.label}</span>
                        </li>
                    );
                })}
                <li className={match ? "account-page__rule--met" : ""}>
                    {match ? <MetIcon /> : <UnmetIcon />}{" "}
                    <span>New Password and Confirm Password must match.</span>
                </li>
            </ul>
        </div>
    );
}

interface PasswordInputsProps
{
    readonly values: { readonly current: string; readonly next: string; readonly confirmation: string };
    readonly errors: PasswordErrors;
    readonly onFieldChange: (field: PasswordField, value: string) => void;
    readonly onBlur: (field: PasswordField) => void;
}

function PasswordInputs({ values, errors, onFieldChange, onBlur }: PasswordInputsProps): React.JSX.Element
{
    return <>
        <PasswordBox autoComplete="current-password" label="Current password" maxLength={64} required showVisibilityToggle value={values.current} error={errors.current} onBlur={(): void => onBlur("current")} onChange={(value): void => onFieldChange("current", value)} />
        <PasswordBox autoComplete="new-password" label="New password" maxLength={64} required showVisibilityToggle value={values.next} error={errors.next} onBlur={(): void => onBlur("next")} onChange={(value): void => onFieldChange("next", value)} />
        <PasswordBox autoComplete="new-password" label="Confirm new password" maxLength={64} required showVisibilityToggle value={values.confirmation} error={errors.confirmation} onBlur={(): void => onBlur("confirmation")} onChange={(value): void => onFieldChange("confirmation", value)} />
    </>;
}

function PasswordActions({ firstLogin, pending, onCancel }: { readonly firstLogin: boolean; readonly pending: boolean; readonly onCancel?: () => void }): React.JSX.Element
{
    return <div className="account-page__form-actions">
        <Button type="submit" fullWidth={firstLogin} icon={<LockIcon />} isLoading={pending}>Change password</Button>
        {onCancel ? <Button variant="outlined" disabled={pending} onClick={onCancel}>Cancel</Button> : null}
    </div>;
}

/** The same titled card as on Favorite Menus. */
function PasswordPanel({ title, icon, className = "", children }: { readonly title: string; readonly icon: ReactNode; readonly className?: string; readonly children: ReactNode }): React.JSX.Element
{
    return (
        <div className={`account-page__panel ${className}`.trim()}>
            <div className="account-page__panel-header">
                <span className="account-page__panel-icon" aria-hidden="true">{icon}</span>
                <h3>{title}</h3>
            </div>
            {children}
        </div>
    );
}

/** Shared form for ordinary account and mandatory first-login password changes. */
export function PasswordChangeForm({ firstLogin = false, onSuccess, onCancel }: PasswordChangeFormProps): React.JSX.Element
{
    const client = useQueryClient();
    const [ current, setCurrent ] = useState("");
    const [ next, setNext ] = useState("");
    const [ confirmation, setConfirmation ] = useState("");
    const [ attempted, setAttempted ] = useState(false);
    const [ touched, setTouched ] = useState<Partial<Record<PasswordField, boolean>>>({});
    const errors = validatePasswords(current, next, confirmation);
    const mutation = useMutation({
        mutationFn: () => authenticationService.changePasswordAsync(current, next, firstLogin),
        onSuccess: async (result) =>
        {
            await showOperationResult(result);
            if (firstLogin)
            {
                authenticationTokenStorage.setFirstLoginRequired(false);
            }
            setCurrent("");
            setNext("");
            setConfirmation("");
            setAttempted(false);
            setTouched({});
            void client.invalidateQueries({ queryKey: [ "authentication", "session" ] });
            onSuccess?.();
        },
        onError: async (error) => { await showOperationResult(errorOperationResult(error)); },
    });
    const currentError = attempted || touched.current ? errors.current : undefined;
    const nextError = attempted || touched.next ? errors.next : undefined;
    const confirmationError = attempted || touched.confirmation ? errors.confirmation : undefined;

    const markTouched = (field: PasswordField): void =>
    {
        setTouched((previous) => ({ ...previous, [field]: true }));
    };
    const onFieldChange = (field: PasswordField, value: string): void =>
    {
        const update = { current: setCurrent, next: setNext, confirmation: setConfirmation }[field];
        update(value);
        mutation.reset();
    };

    const submit = (event: FormEvent<HTMLFormElement>): void =>
    {
        event.preventDefault();
        if (mutation.isPending)
        {
            return;
        }
        setAttempted(true);
        mutation.reset();
        if (Object.keys(errors).length === 0)
        {
            mutation.mutate();
        }
    };

    const fields = (
        <div className="account-page__password-fields">
            <PasswordInputs values={{ current, next, confirmation }} errors={{ current: currentError, next: nextError, confirmation: confirmationError }} onFieldChange={onFieldChange} onBlur={markTouched} />
        </div>
    );
    const requirements = <PasswordRequirements password={next} confirmation={confirmation} showHeading={firstLogin} />;
    const actions = <PasswordActions firstLogin={firstLogin} pending={mutation.isPending} onCancel={onCancel} />;

    return (
        <form className={`account-page__password-form account-page__password-form--${firstLogin ? "first" : "boxed"}`} noValidate onSubmit={submit}>
            {firstLogin
                ? <>{fields}{requirements}{actions}</>
                : <>
                    <PasswordPanel title="Set New Password" icon={<LockIcon />} className="account-page__panel--chosen">{fields}{actions}</PasswordPanel>
                    <PasswordPanel title="Password Requirements" icon={<RequirementsIcon />}>{requirements}</PasswordPanel>
                </>}
        </form>
    );
}
