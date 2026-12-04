/**
 * Validation rules shared by every form. Each returns the error message, or `undefined` when the
 * value is valid, so screen models can compose them: `errors.email = requiredText(...) ?? email(...)`.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const MOBILE_PATTERN = /^[0-9+ -]+$/u;

export const MOBILE_MIN_DIGITS = 10;
export const MOBILE_MAX_DIGITS = 16;

/** "<Label> is required." when the trimmed value is empty. */
export function requiredText(value: string, label: string): string | undefined
{
    return value.trim() ? undefined : `${label} is required.`;
}

/** "<Label> cannot exceed N characters." */
export function maxLengthText(value: string, label: string, max: number): string | undefined
{
    return value.trim().length > max ? `${label} cannot exceed ${max} characters.` : undefined;
}

/** "Enter a valid email address." for a non-empty value that is not an email. */
export function emailText(value: string): string | undefined
{
    const trimmed = value.trim();
    return trimmed && !EMAIL_PATTERN.test(trimmed) ? "Enter a valid email address." : undefined;
}

/** Accepts stored phone formats and checks the digit count and API field length. */
export function mobileText(value: string, label = "Mobile Number", min = MOBILE_MIN_DIGITS, max = MOBILE_MAX_DIGITS): string | undefined
{
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const digits = trimmed.replace(/\D/gu, "").length;
    if (!MOBILE_PATTERN.test(trimmed) || digits < min || trimmed.length > max)
    {
        return `${label} must contain ${min} to ${max} digits.`;
    }
    return undefined;
}
