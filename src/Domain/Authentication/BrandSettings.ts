/** Public brand/footer content returned by UTCLSDMAPI. */
export interface BrandSettings
{
    readonly poweredByText: string;
    readonly poweredByLogo: string | null;
    readonly footerLeftText: string;
    readonly footerRightText: string;
    readonly footerLogo: string | null;
    readonly promotionalText?: string | null;
    /** Support phone line(s) shown in the Login footer. */
    readonly contactText?: string | null;
    readonly emailText?: string | null;
    readonly websiteText?: string | null;
}
