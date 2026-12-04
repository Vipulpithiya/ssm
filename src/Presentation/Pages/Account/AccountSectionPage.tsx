import { ThemeToggle } from "@/Presentation/ModelComponents/ThemeToggle/ThemeToggle";
import "./AccountPage.css";

export interface AccountSectionPageProps
{
    readonly title: string;
    readonly preferences?: boolean;
}

/** Lightweight destinations for account menu sections awaiting their own workflows. */
export function AccountSectionPage({ title, preferences = false }: AccountSectionPageProps): React.JSX.Element
{
    return (
        <section className="account-page">
            <div className="account-page__surface">
                <h2 className="account-page__section-title">{title}</h2>
                {preferences ? (
                    <div className="account-page__setting">
                        <span>{"Appearance"}</span>
                        <ThemeToggle />
                    </div>
                ) : (
                    <p className="account-page__notice">{"This section is not available yet."}</p>
                )}
            </div>
        </section>
    );
}
