import type { BrandSettings } from "@/Domain/Authentication/Index";
import { toImageDataUrl } from "@/Presentation/Utils/ImageDataUrl";
import "./DeveloperCredit.css";

export interface DeveloperCreditProps
{
    readonly brand?: BrandSettings;
    readonly compact?: boolean;
    readonly powered?: boolean;
    readonly className?: string;
    /** Overrides the brand-derived credit text while keeping the brand logo. */
    readonly text?: string;
}

const developerName = "Cradle Information Technologies Private Limited";

export function DeveloperCredit({ brand, className, compact = false, powered = false, text: textOverride }: DeveloperCreditProps): React.JSX.Element
{
    const classes = [ "developer-credit", compact ? "developer-credit--compact" : null, className ].filter(Boolean).join(" ");
    const logo = toImageDataUrl((powered ? brand?.poweredByLogo : brand?.footerLogo) ?? null);
    const text = textOverride ?? (powered
        ? brand?.poweredByText ?? `Powered by ${developerName}`
        : brand?.footerLeftText ?? `Designed with ❤️ by ${developerName}`);

    return (
        <span className={classes}>
            {logo !== null ? <img src={logo} alt="" aria-hidden="true" /> : null}
            <span>{text}</span>
        </span>
    );
}
