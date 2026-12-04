import { GlobalOutlined, MailOutlined, PhoneOutlined } from "@ant-design/icons";
import { Flex, Typography } from "antd";
import type { BrandSettings } from "@/Domain/Authentication/Index";
import { toImageDataUrl } from "@/Presentation/Utils/ImageDataUrl";

const LinkIcons = {
    mail: MailOutlined,
    phone: PhoneOutlined,
    web: GlobalOutlined,
} as const;

/** Removes a leading "☎ Contact & Support:" style label; the footer shows its own icon instead. */
function stripLabel(text: string): string
{
    return text.replace(/^[^\p{L}\p{N}+]*[\p{L}&\s]*:\s+/u, "").trim();
}

type FooterLink = readonly [ kind: "phone" | "mail" | "web", href: string, text: string ];

/** Builds tel:/mailto:/https: footer links from API brand text; malformed values are skipped so no unsafe href is rendered. */
function getFooterLinks(phones = "", email = "", website = ""): FooterLink[]
{
    const links: FooterLink[] = stripLabel(phones).split(/\s*[|,/]\s*/u)
        .filter((phone) => /^\+?[\d\s-]{6,20}$/u.test(phone))
        .map((phone) => [ "phone", `tel:${phone.replace(/[\s-]/gu, "")}`, phone ]);
    email = stripLabel(email);
    website = stripLabel(website).replace(/^https?:\/\//iu, "");
    if (/^[^\s@]+@[\w.-]+\.\w+$/u.test(email)) links.push([ "mail", `mailto:${email}`, email ]);
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/u.test(website)) links.push([ "web", `https://${website}`, website ]);
    return links;
}

export default function LoginFooter({ brand }: { readonly brand: BrandSettings }): React.JSX.Element | null
{
    const footerLinks = getFooterLinks(brand.contactText ?? "", brand.emailText ?? "", brand.websiteText ?? "");
    // "❤️ Company Name 📱+91 ..." -> "Company Name"
    const companyName = (brand.poweredByText ?? "").replace(/^[^\p{L}]+|[^\p{L}.)]+[^\p{L}]*$/gu, "")
        .replace(/\s*\p{Extended_Pictographic}.*$/u, "");
    const footerLogo = toImageDataUrl(brand.footerLogo ?? null);
    if (footerLogo === null && !companyName && !brand.footerRightText && footerLinks.length === 0)
    {
        return null;
    }

    return (
        <Flex align="center" justify="center" gap="small" wrap>
            {footerLogo === null ? null : <img alt="" src={footerLogo} width="48" />}
            {companyName ? <Typography.Text type="secondary">{companyName}</Typography.Text> : null}
            {brand.footerRightText ? <Typography.Text type="secondary">{brand.footerRightText}</Typography.Text> : null}
            {footerLinks.map(([ kind, href, text ]) =>
            {
                const Icon = LinkIcons[kind];
                return <Typography.Link key={href} href={href} {...(kind === "web" ? { rel: "noopener noreferrer", target: "_blank" } : {})}><Icon aria-hidden="true" />{" "}{text}</Typography.Link>;
            })}
        </Flex>
    );
}
