import type { BrandSettings } from "@/Domain/Authentication/Index";
import { DeveloperCredit } from "@/Presentation/ModelComponents/DeveloperCredit/DeveloperCredit";
import { toCompanyName, toWebsiteLink, withoutWebsite } from "@/Presentation/Utils/BrandText";
import "./ApplicationFooter.css";

const DefaultCopyright = `© ${new Date().getFullYear()} All Rights Reserved.`;

export interface ApplicationFooterProps
{
    readonly brand?: BrandSettings;
}

/** Common application footer: developer credit (left), website link (center), copyright (right). */
export function ApplicationFooter({ brand }: ApplicationFooterProps): React.JSX.Element
{
    const rightText = brand?.footerRightText || DefaultCopyright;
    const website = toWebsiteLink(brand?.websiteText);
    // Brand_Footer_Left_Text is displayed as stored, except that the website is removed when the same
    // site is already shown as the centered link. The sentence below is only the fallback when it is empty.
    const leftText = withoutWebsite(brand?.footerLeftText ?? "", website);
    const creditText = leftText.trim().length > 0
        ? leftText
        : `Designed and Developed By ${toCompanyName(brand?.poweredByText)}`;

    return (
        <footer className="application-footer">
            <DeveloperCredit brand={brand} className="application-footer__credit" compact text={creditText} />
            <span className="application-footer__website">
                {website !== null ? (
                    <a href={website.href} rel="noopener noreferrer" target="_blank">{website.label}</a>
                ) : null}
            </span>
            <span className="application-footer__copyright">{rightText}</span>
        </footer>
    );
}
